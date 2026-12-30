"""
Score Prediction Analyzer - YENİ VERSİYON
Düşük skorlu (toplam ≤3 gol) maçları analiz eder
ÖNCELİK: Ev/deplasman sezon gol beklentisi
DESTEK: Son maçlar ve son 3 yıldaki H2H
"""
import json
import math
import argparse
from datetime import datetime, timedelta
from supabase_sync import get_supabase_client

MIN_SCORE_PREDICTION_SCORE = 75
PROBABILITY_CALIBRATION_FACTOR = 0.80
H2H_MAX_AGE_DAYS = 365 * 3


def poisson_pmf(k, lambda_):
    """Poisson probability mass function"""
    if lambda_ < 0:
        return 0
    if lambda_ == 0:
        return 1 if k == 0 else 0
    return (lambda_ ** k) * math.exp(-lambda_) / math.factorial(k)


def probability_of_0_to_3_goals(lambda_):
    """Calculate probability of 0-3 goals using Poisson distribution"""
    return sum(poisson_pmf(k, lambda_) for k in range(4))


def probability_of_4_plus_goals(lambda_):
    """Calculate probability of 4+ goals using Poisson distribution"""
    return 1 - probability_of_0_to_3_goals(lambda_)


def _normalized_team_name(value):
    return ''.join(ch for ch in str(value or '').casefold() if ch.isalnum())


def _find_team_row(table, team_name):
    target = _normalized_team_name(team_name)
    if not isinstance(table, list) or not target:
        return None
    for row in table:
        team = row.get('team', {}) if isinstance(row, dict) else {}
        names = [team.get(key, '') for key in ('name', 'display_name', 'tla_name')]
        if any(_normalized_team_name(name) == target for name in names):
            return row
    return None


def _rate(row, goals_key):
    if not isinstance(row, dict):
        return 0
    try:
        played = float(row.get('played') or 0)
        goals = float(row.get(goals_key) or 0)
        return goals / played if played > 0 else 0
    except (TypeError, ValueError):
        return 0


def _league_rate(table, goals_key):
    """League-wide goals per match for a venue-specific rankings table."""
    if not isinstance(table, list):
        return 0
    goals = played = 0
    for row in table:
        try:
            games = float(row.get('played') or 0)
            if games <= 0:
                continue
            goals += float(row.get(goals_key) or 0)
            played += games
        except (TypeError, ValueError, AttributeError):
            continue
    return goals / played if played > 0 else 0


def _shrunk_rate_ratio(team_rate, league_rate, played, prior_matches=3):
    """Shrink small-sample team rates toward the league average."""
    if team_rate <= 0 or league_rate <= 0:
        return 1.0
    reliability = max(0, played) / (max(0, played) + prior_matches)
    return 1 + reliability * (team_rate / league_rate - 1)


def _average_goal_stats(goal_stats):
    """Read Sahadan's season average scored/conceded values per match."""
    result = {}
    for section in (goal_stats or {}).get('average_goals', []):
        if section.get('name') != 'Statistics':
            continue
        for side in ('team_A', 'team_B'):
            values = {}
            for item in section.get(side, {}).get('stats', []):
                try:
                    values[item.get('name')] = float(item.get('value'))
                except (TypeError, ValueError):
                    continue
            result[side] = values
    return result


def _low_total_rate(matches, limit=3):
    valid = [m for m in (matches or [])[:limit] if isinstance(m, dict)
             and m.get('score_home') is not None and m.get('score_away') is not None]
    if not valid:
        return None, 0
    count = sum(1 for m in valid if float(m['score_home']) + float(m['score_away']) <= 3)
    return count / len(valid), len(valid)


def _parse_match_date(value):
    if not value:
        return None
    try:
        return datetime.fromisoformat(str(value).replace('Z', '+00:00')).replace(tzinfo=None)
    except ValueError:
        try:
            return datetime.strptime(str(value), '%d.%m.%Y %H:%M')
        except ValueError:
            try:
                return datetime.strptime(str(value), '%d.%m.%Y')
            except ValueError:
                return None


def _recent_h2h_matches(matches, target_date, max_age_days=H2H_MAX_AGE_DAYS):
    """Only use dated H2H meetings from the three years before the fixture."""
    target = _parse_match_date(target_date)
    if target is None:
        target = datetime.now()
    cutoff = target - timedelta(days=max_age_days)
    recent = []
    for match in matches or []:
        if not isinstance(match, dict):
            continue
        match_date = _parse_match_date(
            match.get('date') or match.get('datetime') or match.get('match_date')
        )
        if match_date and cutoff <= match_date <= target:
            recent.append(match)
    return recent


def _most_likely_scores(home_expected, away_expected, favorite_side=None, limit=7):
    """Return favorite-weighted top five, then two unweighted Poisson alternatives."""
    if home_expected <= 0 and away_expected <= 0:
        return []
    max_goals = max(7, int(max(home_expected, away_expected) + 5))
    weighted_candidates = []
    poisson_candidates = []
    for home_goals in range(max_goals + 1):
        home_probability = poisson_pmf(home_goals, home_expected)
        for away_goals in range(max_goals + 1):
            away_probability = poisson_pmf(away_goals, away_expected)
            probability = home_probability * away_probability
            distance = abs(home_goals - home_expected) + abs(away_goals - away_expected)
            score = f'{home_goals}-{away_goals}'
            favorite_win = (
                (favorite_side == 'home' and home_goals > away_goals) or
                (favorite_side == 'away' and away_goals > home_goals)
            )
            weighted_probability = probability * (3 if favorite_win else 1)
            weighted_candidates.append((weighted_probability, -distance, score))
            poisson_candidates.append((probability, -distance, score))
    weighted_candidates.sort(key=lambda item: (item[0], item[1]), reverse=True)
    poisson_candidates.sort(key=lambda item: (item[0], item[1]), reverse=True)

    main_and_first_bonus = [score for _, _, score in weighted_candidates[:5]]
    remaining_poisson = [
        score for _, _, score in poisson_candidates
        if score not in main_and_first_bonus
    ][:2]
    return (main_and_first_bonus + remaining_poisson)[:limit]


DRAW_PRESSURE_GAP = 0.30
RATE_SEASON_BLEND_GAP = 0.20


def calculate_goal_profile(prediction, season_stats=None):
    """Build a venue-aware attack profile and apply the agreed defence-gap rule.

    First select attack rates with the existing venue-aware rules. If the
    selected attacks still differ by more than the draw threshold, check the
    lower side's season attack rate and blend it in when it can support that
    side. Defence starts with the venue-aware recent/season rates; if the
    selected conceded rates are far apart, the lower rate can be lifted by
    blending it with the side's higher alternative source.
    """
    season_stats = season_stats if season_stats is not None else {
        key: prediction.get("season_" + key)
        for key in ("home_attack", "home_defense", "away_attack", "away_defense")
    }

    def number(source, key):
        value = source.get(key) if isinstance(source, dict) else None
        if value is None or isinstance(value, bool) or (isinstance(value, str) and not value.strip()):
            return None
        try:
            value = float(value)
        except (TypeError, ValueError):
            return None
        return value if math.isfinite(value) and value >= 0 else None

    form = {key: number(prediction, key) for key in
            ("home_attack", "home_defense", "away_attack", "away_defense")}
    season = {key: number(season_stats, key) for key in form}
    # In this schema, zero season averages mean the detail was not available.
    season = {key: (None if value == 0 else value) for key, value in season.items()}
    if any(value is None for value in form.values()):
        return None
    if not any(value > 0 for value in form.values()):
        return None

    # First apply the current source-selection rule.
    if abs(form["home_attack"] - form["away_attack"]) <= DRAW_PRESSURE_GAP:
        home_attack = form["home_attack"]
        away_attack = form["away_attack"]
        home_attack_source = "recent"
        away_attack_source = "recent"
    else:
        # Keep the established home fallback and away recent-spike smoothing.
        home_attack = max(form["home_attack"], season["home_attack"] or 0)
        home_attack_source = (
            "season" if season["home_attack"] is not None
            and season["home_attack"] > form["home_attack"] else "recent"
        )
        season_away_attack = season["away_attack"]
        if (season_away_attack is not None and
                form["away_attack"] > season_away_attack + RATE_SEASON_BLEND_GAP):
            away_attack = (form["away_attack"] + season_away_attack) / 2
            away_attack_source = "blend"
        else:
            away_attack = form["away_attack"]
            away_attack_source = "recent"

    # If the selected attacks still differ substantially, check whether the
    # lower side's season attack rate supports lifting its selected value.
    selected_attack_gap = home_attack - away_attack
    if selected_attack_gap > DRAW_PRESSURE_GAP:
        season_support = season["away_attack"]
        if (season_support is not None and
                season_support > away_attack + RATE_SEASON_BLEND_GAP):
            away_attack = (away_attack + season_support) / 2
            away_attack_source = "blend"
    elif selected_attack_gap < -DRAW_PRESSURE_GAP:
        season_support = season["home_attack"]
        if (season_support is not None and
                season_support > home_attack + RATE_SEASON_BLEND_GAP):
            home_attack = (home_attack + season_support) / 2
            home_attack_source = "blend"

    # Apply venue context to defence: home uses the lower conceded rate;
    # away keeps its season-away baseline when available.
    home_defence_candidates = [form["home_defense"]]
    if season["home_defense"] is not None:
        home_defence_candidates.append(season["home_defense"])
    home_conceded = min(home_defence_candidates)
    home_conceded_source = (
        "season" if season["home_defense"] is not None
        and season["home_defense"] < form["home_defense"] else "recent"
    )
    away_conceded = (season["away_defense"]
                     if season["away_defense"] is not None
                     else form["away_defense"])
    away_conceded_source = "season" if season["away_defense"] is not None else "recent"

    # If the selected conceded rates are far apart, temper the unusually low
    # rate with the higher available source, mirroring the attack support rule.
    conceded_gap = away_conceded - home_conceded
    if conceded_gap > DRAW_PRESSURE_GAP:
        home_support = (season["home_defense"] if home_conceded_source == "recent"
                        else form["home_defense"])
        if home_support is not None and home_support > home_conceded + RATE_SEASON_BLEND_GAP:
            home_conceded = (home_conceded + home_support) / 2
            home_conceded_source = "blend"
    elif conceded_gap < -DRAW_PRESSURE_GAP:
        away_support = (form["away_defense"] if away_conceded_source == "season"
                        else season["away_defense"])
        if away_support is not None and away_support > away_conceded + RATE_SEASON_BLEND_GAP:
            away_conceded = (away_conceded + away_support) / 2
            away_conceded_source = "blend"

    def adjusted_expectations():
        # Positive gap means the away side concedes more, so the defensive edge
        # transfers to the home attack. Negative gap reverses the adjustment.
        gap = away_conceded - home_conceded
        home_value = max(0.0, home_attack + gap)
        away_value = max(0.0, away_attack - gap)
        return gap, home_value, away_value, home_value - away_value

    defence_gap, adjusted_home, adjusted_away, adjusted_gap = adjusted_expectations()
    favorite = (
        "draw" if abs(adjusted_gap) <= DRAW_PRESSURE_GAP + 1e-9
        else "home" if adjusted_gap > 0 else "away"
    )

    # Keep the current defence-weighted candidate, then temper a defensive-only
    # favourite with the opposing side's attack edge. Example: if away is the
    # candidate but home attack is 0.30 higher, subtract 0.30 from home conceded
    # before the final threshold check.
    home_conceded_attack_offset = 0.0
    away_conceded_attack_offset = 0.0
    attack_gap = home_attack - away_attack
    if favorite == "away" and attack_gap >= DRAW_PRESSURE_GAP - 1e-9:
        previous_home_conceded = home_conceded
        home_conceded = max(0.0, home_conceded - attack_gap)
        home_conceded_attack_offset = previous_home_conceded - home_conceded
        home_conceded_source = "attack-offset"
    elif favorite == "home" and attack_gap <= -DRAW_PRESSURE_GAP + 1e-9:
        previous_away_conceded = away_conceded
        away_conceded = max(0.0, away_conceded + attack_gap)
        away_conceded_attack_offset = previous_away_conceded - away_conceded
        away_conceded_source = "attack-offset"

    if home_conceded_attack_offset > 0 or away_conceded_attack_offset > 0:
        defence_gap, adjusted_home, adjusted_away, adjusted_gap = adjusted_expectations()
        favorite = (
            "draw" if abs(adjusted_gap) <= DRAW_PRESSURE_GAP + 1e-9
            else "home" if adjusted_gap > 0 else "away"
        )
    return {
        "selected_home_attack": home_attack,
        "selected_away_attack": away_attack,
        "home_attack_source": home_attack_source,
        "away_attack_source": away_attack_source,
        "selected_home_conceded": home_conceded,
        "selected_away_conceded": away_conceded,
        "home_conceded_source": home_conceded_source,
        "away_conceded_source": away_conceded_source,
        "home_conceded_attack_offset": home_conceded_attack_offset,
        "away_conceded_attack_offset": away_conceded_attack_offset,
        "defence_gap": defence_gap,
        "home_expected_goal": adjusted_home,
        "away_expected_goal": adjusted_away,
        "goal_gap": adjusted_gap,
        "favorite": favorite,
    }


def goal_favorite(prediction, season_stats=None):
    """Return home, away, draw, or None when the recent data is incomplete."""
    profile = calculate_goal_profile(prediction, season_stats)
    return profile["favorite"] if profile else None


def _favorite_side_for_match(match, analysis, season_stats):
    """Favoriyi yalnızca gol atma/yeme profiliyle belirle."""
    pick = goal_favorite(analysis, season_stats)
    return pick if pick in ('home', 'away') else None


def generate_score_predictions(home_expected, away_expected, total_expected, away_team=''):
    """
    Akıllı skor tahmini - Toplam gol beklentisine göre
    
    Mantık:
    - Toplam ≤3 gol → Sınırlı kombinasyon, net tahmin yapılabilir
    - Toplam >3 gol → Çok fazla olasılık, geniş öneriler sun + risk uyarısı
    """
    home_rounded = round(home_expected)
    away_rounded = round(away_expected)
    scores = []
    
    # Ana skor beklentisi
    base_score = f"{home_rounded}-{away_rounded}"
    
    # === DÜŞÜK/ORTA SKORLU MAÇ (≤3 Gol) - NET TAHMİN YAPABİLİRİZ ===
    if total_expected <= 3.0:
        scores.append(base_score)
        
        # Favori var mı kontrol et
        goal_diff = abs(home_expected - away_expected)
        
        if goal_diff > 0.7:  # Net favori var
            if home_expected > away_expected:
                # Ev sahibi net favori
                if home_rounded >= 1 and f"{home_rounded+1}-{away_rounded}" != base_score:
                    scores.append(f"{home_rounded+1}-{away_rounded}")
                elif home_rounded == 0:
                    scores.append("1-0")
            else:
                # Deplasman net favori
                if away_rounded >= 1 and f"{home_rounded}-{away_rounded+1}" != base_score:
                    scores.append(f"{home_rounded}-{away_rounded+1} {away_team}")
                elif away_rounded == 0:
                    scores.append(f"0-1 {away_team}")
        
        elif goal_diff < 0.4:  # Çok dengeli maç
            # Her iki taraf da kazanabilir
            if f"{home_rounded+1}-{away_rounded}" != base_score:
                scores.append(f"{home_rounded+1}-{away_rounded}")
            if f"{home_rounded}-{away_rounded+1}" != base_score:
                scores.append(f"{home_rounded}-{away_rounded+1}")
            # Çok düşük skorluysa beraberlik ihtimali
            if home_rounded <= 1 and away_rounded <= 1 and "0-0" not in scores:
                scores.append("0-0")
        
        else:  # Hafif favori var (0.4 < fark < 0.7)
            if home_expected > away_expected:
                if home_rounded >= 1 and f"{home_rounded+1}-{away_rounded}" != base_score:
                    scores.append(f"{home_rounded+1}-{away_rounded}")
            else:
                if away_rounded >= 1 and f"{home_rounded}-{away_rounded+1}" != base_score:
                    scores.append(f"{home_rounded}-{away_rounded+1}")
    
    # === YÜKSEK SKORLU MAÇ (>3 Gol) - ÇOK RİSKLİ ===
    else:
        # Geniş aralık sun, birçok senaryo olabilir
        scores.append(base_score)
        
        # Birkaç alternatif ekle
        if f"{home_rounded+1}-{away_rounded}" != base_score:
            scores.append(f"{home_rounded+1}-{away_rounded}")
        if f"{home_rounded}-{away_rounded+1}" != base_score:
            scores.append(f"{home_rounded}-{away_rounded+1}")
        
        # Risk uyarısı ekle
        risk_warning = " [!] Yuksek gol beklentisi - riskli mac"
    
    # Format scores naturally
    if total_expected > 3.0:
        # Yüksek skorlu - risk uyarısıyla
        if len(scores) == 1:
            return scores[0] + risk_warning
        elif len(scores) == 2:
            return f"{scores[0]} veya {scores[1]}{risk_warning}"
        else:
            return f"{scores[0]}, {scores[1]} veya {scores[2]}{risk_warning}"
    else:
        # Normal skorlu
        if len(scores) == 1:
            return scores[0]
        elif len(scores) == 2:
            return f"{scores[0]} veya {scores[1]}"
        elif len(scores) == 3:
            return f"{scores[0]}, {scores[1]} veya {scores[2]}"
        else:
            # 3'ten fazla varsa ilk 3'ünü al
            return f"{scores[0]}, {scores[1]} veya {scores[2]}"


def generate_ai_commentary(stats):
    """
    AI Commentary Generator - Structured football analysis
    """
    home_team = stats.get('home_team', 'Ev sahibi')
    away_team = stats.get('away_team', 'Deplasman')
    home_attack = stats.get('home_attack', 0)
    home_defense = stats.get('home_defense', 0)
    away_attack = stats.get('away_attack', 0)
    away_defense = stats.get('away_defense', 0)
    home_expected = stats.get('home_expected_goal', 0)
    away_expected = stats.get('away_expected_goal', 0)
    total_expected = stats.get('total_expected_goal', 0)
    
    first_half_home_expected = stats.get('first_half_home_expected', 0)
    first_half_away_expected = stats.get('first_half_away_expected', 0)
    first_half_total_expected = stats.get('first_half_total_expected', 0)
    
    # Sezon verileri
    season_home_expected = stats.get('season_home_expected', 0)
    season_away_expected = stats.get('season_away_expected', 0)
    season_total_expected = stats.get('season_expected_total', 0)  # 🔧 FIX: Key uyumsuzluğu düzeltildi
    
    commentary_parts = []
    
    # SEZON VERİSİ ANALİZİ - Önce hesapla
    season_note = ""
    if season_total_expected > 0:
        season_diff = abs(total_expected - season_total_expected)
        
        # Eşik kontrolü: 0.5'ten büyükse ekle
        if season_diff >= 0.5:
            if total_expected < season_total_expected:
                # Her iki takım da düşük
                if season_diff < 0.8:
                    season_note = f"\n\n[!] Not: Her iki takim da son maclarda sezon ortalamasinin altinda performans gosteriyor ({total_expected:.2f} vs {season_total_expected:.2f})."
                else:
                    season_note = f"\n\n[!] Dikkat: Her iki takim da son maclarda sezon ortalamisindan ciddi sekilde dusuk performans gosteriyor ({total_expected:.2f} vs {season_total_expected:.2f}). Cekismeli, dusuk skorlu mac beklenebilir."
            else:
                # Yükseliş var
                if season_diff < 0.8:
                    season_note = f"\n\n🔥 Not: Her iki takım da son maçlarda sezon ortalamasının üstünde performans sergiliyor ({total_expected:.2f} vs {season_total_expected:.2f})."
                else:
                    season_note = f"\n\n🔥 Önemli: Her iki takım da son maçlarda sezon ortalamasından ciddi şekilde yüksek performans gösteriyor ({total_expected:.2f} vs {season_total_expected:.2f}). Gollü maç beklenebilir."
    
    # OPENING: Who is stronger? - İSTATİSTİKLERE GÖRE BELİRLE
    attack_diff = home_attack - away_attack
    defense_diff = abs(home_defense - away_defense)
    team_diff = abs(home_expected - away_expected)
    
    # Favori belirleme - YENİ EŞİKLER
    if team_diff < 0.4:
        # Dengeli maç
        commentary_parts.append(f"**Dengeli bir maç bekleniyor. İki takım da benzer güçte.**")
    elif team_diff < 0.7:
        # Hafif üstün
        if home_expected > away_expected:
            commentary_parts.append(f"**{home_team} hafif üstün görünüyor.**")
        else:
            commentary_parts.append(f"**{away_team} hafif üstün görünüyor.**")
    else:
        # Net favori
        if home_expected > away_expected:
            commentary_parts.append(f"**{home_team} hücumda net favori.**")
        else:
            commentary_parts.append(f"**{away_team} hücumda net favori.**")
    
    # PARAGRAPH 1: Home attack vs Away defense
    p1 = [f"{home_team} maç başına {home_attack:.2f} gol atıyor."]
    
    if away_defense >= 1.6:
        p1.append(
            f"{away_team}'nın maç başına {away_defense:.2f} gol yemesi, deplasman ekibinin savunmada rakiplerine fazla fırsat verdiğini gösteriyor. "
            f"Bu nedenle {home_team}'un gol bulması oldukça olası görünüyor."
        )
    elif away_defense >= 1.3:
        p1.append(
            f"Ancak {away_team}'nın maç başına {away_defense:.2f} gol yemesi, deplasman ekibinin savunmada rakiplerine yeterince fırsat verdiğini gösteriyor. "
            f"{home_team} bu açıkları değerlendirebilir."
        )
    elif away_defense >= 0.9:
        p1.append(
            f"Ancak {away_team}'nın maç başına yalnızca {away_defense:.2f} gol yemesi, deplasman ekibinin savunmada güçlü olduğunu ve rakiplerine kolay gol fırsatı vermediğini gösteriyor. "
            f"Bu nedenle {home_team}'ın gol bulması mümkün olsa da karşısında aşılması kolay olmayan bir savunma bulunuyor."
        )
    else:
        p1.append(
            f"{away_team} ise maç başına yalnızca {away_defense:.2f} gol yeyerek deplasmanda oldukça sağlam bir savunma sergiliyor. "
            f"{home_team}'un bu savunmayı aşması kolay olmayacak."
        )
    
    commentary_parts.append(' '.join(p1))
    
    # PARAGRAPH 2: Away attack vs Home defense
    p2 = []
    
    if away_expected > home_expected + 0.3:
        p2.append(f"**{away_team}'nın hücum gücü ise {home_team} savunması karşısında önemli bir avantaja sahip.**")
    elif away_expected < home_expected - 0.3:
        p2.append(f"**{away_team} ise hücumda {home_team} kadar etkili değil.**")
    else:
        p2.append(f"**{away_team}'nın hücum gücü de dikkate değer.**")
    
    if away_attack >= 1.4:
        p2.append(f"{away_team} maç başına {away_attack:.2f} gol atarak hücumda etkili bir performans sergiliyor.")
    elif away_attack >= 1.0:
        p2.append(f"{away_team} maç başına {away_attack:.2f} gol atıyor.")
    else:
        p2.append(f"{away_team} maç başına {away_attack:.2f} gol ortalamasıyla hücumda sınırlı bir performans gösteriyor.")
    
    if home_defense >= 1.6:
        p2.append(
            f"{home_team} ise maç başına {home_defense:.2f} gol yiyor. Bu yüksek gol yeme ortalaması, ev sahibi ekibin savunmada rakiplerine fazla fırsat verdiğini gösteriyor. "
            f"{away_team}'nın hücum gücü de düşünüldüğünde deplasman ekibinin gol bulması oldukça olası görünüyor."
        )
    elif home_defense >= 1.3:
        p2.append(
            f"{home_team} maç başına {home_defense:.2f} gol yiyor. Bu durum ev sahibi savunmanın rakiplerine fırsat verdiğini gösteriyor ve {away_team} için gol yolları açık olabilir."
        )
    elif home_defense >= 0.9:
        p2.append(
            f"{home_team} ise maç başına {home_defense:.2f} gol yeyerek savunmada dengeli bir görüntü çiziyor. "
            f"{away_team}'nın gol bulması mümkün ancak kolay olmayacak."
        )
    else:
        p2.append(
            f"{home_team} maç başına yalnızca {home_defense:.2f} gol yeyerek savunmada oldukça sağlam bir yapı sergiliyor. "
            f"{away_team}'nın bu savunmayı aşması oldukça zor görünüyor."
        )
    
    commentary_parts.append(' '.join(p2))
    
    # PARAGRAPH 3: Match flow
    p3 = ['**Maçın muhtemel akışı:**']
    diff = home_expected - away_expected
    
    if diff >= 0.7:
        p3.append(
            f"{home_team}'un hücumda daha etkili olduğu, {away_team}'nin ise gol bulmakta zorlanacağı bir karşılaşma beklenebilir. "
            f"{home_team}'un daha sağlam hücum avantajı düşünüldüğünde ev sahibi maçın kontrolünü ele alabilecek konumda. "
            f"Ancak {away_team}'nin karşılık bulma ihtimali de göz ardı edilmemeli."
        )
    elif diff >= 0.3:
        p3.append(
            f"{home_team} ev avantajını kullanarak gol arayacak bir maç beklenebilir. "
            f"{away_team}'nın karşılık verme şansı olsa da ev sahibinin baskısı maçın akışını belirleyebilir."
        )
    elif diff >= -0.3:
        p3.append(
            f"İki takımın da gol arayacağı dengeli bir karşılaşma öngörülüyor. "
            f"Her iki takımın hücum ve savunma dengesi birbirine yakın olduğundan kontrolün sık sık el değiştirebileceği tempolu bir maç beklenebilir."
        )
    elif diff >= -0.7:
        p3.append(
            f"{away_team}'nın hücumda daha etkili olduğu, {home_team}'un ise baskıya rağmen gol bulma konusunda zorluk çekebileceği bir senaryo öngörülüyor. "
            f"Deplasman ekibinin avantajı maçın akışını şekillendirebilir."
        )
    else:
        p3.append(
            f"{away_team}'nın hücumda daha etkili olduğu, {home_team}'in ise karşılık vermekte zorlanacağı bir karşılaşma beklenebilir. "
            f"{away_team}'nın daha sağlam hücum avantajı düşünüldüğünde deplasman ekibi maçın kontrolünü ele alabilecek konumda. "
            f"Ancak {home_team}'un gol bulma ihtimali de göz ardı edilmemeli."
        )
    
    commentary_parts.append(' '.join(p3))
    
    # Sezon notunu ekle (eğer varsa)
    if season_note:
        commentary_parts.append(season_note)
    
    # === İLK YARI + MAÇ SONU SKOR TAHMİNİ (UYUMLU KOMBİNASYONLAR) ===
    # 1. İlk Yarı tahmini
    first_half_scores = ""
    
    # İY verisi varsa kullan, yoksa fallback
    if first_half_home_expected > 0 and first_half_away_expected > 0:
        first_half_scores = generate_score_predictions(
            first_half_home_expected, 
            first_half_away_expected, 
            first_half_total_expected, 
            away_team
        )
    elif home_expected > 0 and away_expected > 0:
        # Fallback: MS beklenen golün %42'si (ilk yarı genelde daha az gollü)
        fallback_iy_home = home_expected * 0.42
        fallback_iy_away = away_expected * 0.42
        fallback_iy_total = fallback_iy_home + fallback_iy_away
        
        first_half_scores = generate_score_predictions(
            fallback_iy_home,
            fallback_iy_away,
            fallback_iy_total,
            away_team
        )
    
    # 2. Maç Sonu tahmini
    match_end_scores = generate_score_predictions(home_expected, away_expected, total_expected, away_team)
    
    # 3. Uyumlu kombinasyonları oluştur
    if first_half_scores and match_end_scores:
        iy_scores = parse_score_string(first_half_scores, away_team)
        ms_scores = parse_score_string(match_end_scores, away_team)
        
        # En olası İY skorunu al
        primary_iy = iy_scores[0] if iy_scores else (0, 0)
        
        # Bu İY skoru için uyumlu MS skorları
        compatible_ms = [
            ms for ms in ms_scores
            if primary_iy[0] <= ms[0] and primary_iy[1] <= ms[1]
        ]
        
        # Eğer uyumlu MS yoksa, bir sonraki İY'yi dene
        if not compatible_ms and len(iy_scores) > 1:
            primary_iy = iy_scores[1]
            compatible_ms = [
                ms for ms in ms_scores
                if primary_iy[0] <= ms[0] and primary_iy[1] <= ms[1]
            ]
        
        # Hala uyumlu yoksa fallback
        if not compatible_ms:
            primary_iy = (0, 0)
            compatible_ms = ms_scores[:2]
        
        # Formatla
        iy_str = f"{primary_iy[0]}-{primary_iy[1]}"
        ms_str = format_scores_to_string(compatible_ms[:3], away_team)
        
        commentary_parts.append(f"**İlk Yarı Skor Beklentisi:** {iy_str}")
        commentary_parts.append(f"**Maç Sonu Skor Beklentisi:** {ms_str}")
    elif match_end_scores:
        # İY üretilemedi, sadece MS göster
        commentary_parts.append(f"**Skor Beklentisi:** {match_end_scores}")
    
    return '\n\n'.join(commentary_parts)


def parse_score_string(score_str, away_team=''):
    """Skor string'ini parse et ve (home, away) tuple listesi döndür"""
    scores = []
    # Takım ismi ve uyarı işaretlerini temizle
    cleaned = score_str.replace(away_team, '').replace('[!]', '').strip()
    
    # 'veya' ve ',' ile ayır
    parts = cleaned.replace(' veya ', ',').split(',')
    
    for part in parts:
        part = part.strip()
        if '-' in part:
            try:
                h, a = part.split('-')
                scores.append((int(h.strip()), int(a.strip())))
            except:
                pass
    
    return scores


def format_scores_to_string(scores, away_team=''):
    """(home, away) tuple listesini string'e çevir"""
    if not scores:
        return "0-0"
    
    score_strs = [f"{h}-{a}" for h, a in scores]
    
    if len(score_strs) == 1:
        return score_strs[0]
    elif len(score_strs) == 2:
        return f"{score_strs[0]} veya {score_strs[1]}"
    else:
        return f"{score_strs[0]}, {score_strs[1]} veya {score_strs[2]}"



def parse_match_datetime(datetime_str):
    """Maç tarihini parse et: '27.11.2026 21:00' veya '2026-12-19 04:00:00' formatı"""
    try:
        # ISO format (Supabase): '2026-12-19 04:00:00'
        if '-' in datetime_str:
            return datetime.fromisoformat(datetime_str.replace('Z', '+00:00').replace('+00:00', ''))
        # Eski format: '27.11.2026 21:00'
        else:
            date_part, time_part = datetime_str.split(' ')
            day, month, year = date_part.split('.')
            hour, minute = time_part.split(':')
            return datetime(int(year), int(month), int(day), int(hour), int(minute))
    except:
        return None


def is_future_match(datetime_str):
    """Maç henüz başlamadı mı kontrol et"""
    match_time = parse_match_datetime(datetime_str)
    if not match_time:
        return False
    
    now = datetime.now()
    # Maç saati geçmemişse göster
    return match_time > now


def calculate_score_probability(match_data):
    """
    Düşük skorlu maç (toplam ≤3 gol) ihtimalini hesapla
    Season venue goal rates drive the estimate; recent form and recent H2H
    provide capped supporting evidence.
    """
    probability = 0
    reasons = []
    
    try:
        # 1. HEAD TO HEAD (ÖNCELİK - %60 ağırlık)
        h2h_data = match_data.get('h2h_data', {})
        if h2h_data and isinstance(h2h_data, dict):
            last_matches = h2h_data.get('matches', [])
            
            if last_matches and isinstance(last_matches, list):
                total_h2h = min(len(last_matches), 10)
                low_score_count = 0  # Toplam ≤3 gol
                score_21_12_count = 0  # Tam 2-1 veya 1-2
                
                for match in last_matches[:10]:
                    if isinstance(match, dict):
                        score_home = match.get('score_home', 0)
                        score_away = match.get('score_away', 0)
                        total_goals = score_home + score_away
                        
                        # Toplam gol ≤3 mü?
                        if total_goals <= 3:
                            low_score_count += 1
                        
                        # Tam 2-1 veya 1-2 mi?
                        if (score_home == 2 and score_away == 1) or (score_home == 1 and score_away == 2):
                            score_21_12_count += 1
                
                if total_h2h > 0:
                    # Düşük skorlu maç oranı (ANA FAKTÖR)
                    low_score_ratio = (low_score_count / total_h2h) * 100
                    
                    # KRITIK: Minimum %85 düşük skorlu olmalı (daha sıkı!)
                    if low_score_ratio >= 85:
                        probability += low_score_ratio * 0.6  # %60 ağırlık
                        reasons.append(f"H2H: Son {total_h2h} macin {low_score_count} tanesi <=3 gol (%{low_score_ratio:.0f})")
                    else:
                        # %85'in altındaysa ceza ver
                        probability -= 25
                        reasons.append(f"H2H: Sadece %{low_score_ratio:.0f} dusuk skorlu (yetersiz)")
                    
                    # YENİ: Son 3 maçı özel olarak kontrol et
                    recent_3_high_score = 0
                    for match in last_matches[:3]:
                        if isinstance(match, dict):
                            sh = match.get('score_home', 0)
                            sa = match.get('score_away', 0)
                            if (sh + sa) > 3:
                                recent_3_high_score += 1
                    
                    if recent_3_high_score >= 1:
                        penalty = recent_3_high_score * 15
                        probability -= penalty
                        reasons.append(f"H2H CEZA: Son 3 mactan {recent_3_high_score} tanesi >3 gol -{penalty}p")
                    
                    # 2-1/1-2 bonus
                    if score_21_12_count > 0:
                        bonus = score_21_12_count * 5
                        probability += bonus
                        reasons.append(f"H2H Bonus: {score_21_12_count} kez tam 2-1/1-2 bitti (+{bonus} puan)")
        
        
        # 2. EV SAHİBİ FORM (%20 ağırlık)
        home_form = match_data.get('form_home', {})
        home_gf = 0
        home_ga = 0
        
        if home_form and isinstance(home_form, dict):
            home_matches = home_form.get('matches', [])
            
            if home_matches and isinstance(home_matches, list):
                low_score_home_count = 0
                
                for match in home_matches[:5]:
                    if isinstance(match, dict):
                        score_home = match.get('score_home', 0)
                        score_away = match.get('score_away', 0)
                        total_goals = score_home + score_away
                        
                        if total_goals <= 3:
                            low_score_home_count += 1
                
                if low_score_home_count > 0:
                    home_ratio = (low_score_home_count / 5) * 100
                    probability += home_ratio * 0.2  # %20 ağırlık
                    reasons.append(f"Ev sahibi: Son 5 macin {low_score_home_count} tanesi <=3 gol (%{home_ratio:.0f})")
            
            # Ortalama gol istatistikleri - HER ZAMAN ÇALIŞ
            home_gf = home_form.get('goals_for', 0)
            home_ga = home_form.get('goals_against', 0)
            
        # Ev sahibi ortalama gol kontrolü - DIŞARIDA
        if home_gf is not None and home_ga is not None and (home_gf > 0 or home_ga > 0):
            avg_total = (home_gf + home_ga) / 5
            if avg_total > 3.5:
                probability -= 10
                reasons.append(f"Ev sahibi CEZA: Ort {avg_total:.1f} gol/mac (yuksek) -10p")
            else:
                reasons.append(f"Ev sahibi: Ort {avg_total:.1f} gol/mac")
        
        
        # 3. DEPLASMAN FORM (%20 ağırlık)
        away_form = match_data.get('form_away', {})
        away_gf = 0
        away_ga = 0
        
        if away_form and isinstance(away_form, dict):
            away_matches = away_form.get('matches', [])
            
            if away_matches and isinstance(away_matches, list):
                low_score_away_count = 0
                
                for match in away_matches[:5]:
                    if isinstance(match, dict):
                        score_home = match.get('score_home', 0)
                        score_away = match.get('score_away', 0)
                        total_goals = score_home + score_away
                        
                        if total_goals <= 3:
                            low_score_away_count += 1
                
                if low_score_away_count > 0:
                    away_ratio = (low_score_away_count / 5) * 100
                    probability += away_ratio * 0.2  # %20 ağırlık
                    reasons.append(f"Deplasman: Son 5 macin {low_score_away_count} tanesi <=3 gol (%{away_ratio:.0f})")
            
            # Ortalama gol istatistikleri - HER ZAMAN ÇALIŞ
            away_gf = away_form.get('goals_for', 0)
            away_ga = away_form.get('goals_against', 0)
        
        # Deplasman ortalama gol kontrolü - DIŞARIDA
        if away_gf is not None and away_ga is not None and (away_gf > 0 or away_ga > 0):
            avg_total = (away_gf + away_ga) / 5
            if avg_total >= 3.0:
                probability -= 100
                reasons.append(f"Deplasman RED: Ort {avg_total:.1f} gol/mac (cok yuksek) -100p")
            elif avg_total >= 2.8:
                penalty = int((avg_total - 2.5) * 10)
                probability -= penalty
                reasons.append(f"Deplasman CEZA: Ort {avg_total:.1f} gol/mac (yuksek) -{penalty}p")
            else:
                reasons.append(f"Deplasman: Ort {avg_total:.1f} gol/mac")
        
        
        # 4. BEKLENEN GOL HESABI (Form + Sezon Kombinasyonu)
        home_expected_goal = 0
        away_expected_goal = 0
        total_expected_goal = 0
        
        if home_gf and home_ga and away_gf and away_ga:
            # === FORM BAZLI (Son 5 Maç) ===
            home_avg_scored = home_gf / 5
            home_avg_conceded = home_ga / 5
            away_avg_scored = away_gf / 5
            away_avg_conceded = away_ga / 5
            
            # Form bazlı beklenen gol
            form_home_expected = (home_avg_scored + away_avg_conceded) / 2
            form_away_expected = (away_avg_scored + home_avg_conceded) / 2
            
            # === SEZON BAZLI (Tüm Sezon Ortalaması) ===
            season_stats = match_data.get('season_stats', {})
            season_home_attack = season_stats.get('home_attack', 0) if season_stats else 0
            season_home_defense = season_stats.get('home_defense', 0) if season_stats else 0
            season_away_attack = season_stats.get('away_attack', 0) if season_stats else 0
            season_away_defense = season_stats.get('away_defense', 0) if season_stats else 0
            
            # Sezon bazlı beklenen gol (eğer veri varsa)
            if season_home_attack > 0 and season_away_defense > 0:
                season_home_expected = (season_home_attack + season_away_defense) / 2
                season_away_expected = (season_away_attack + season_home_defense) / 2
                
                # === AĞIRLIKLI KOMBİNASYON: %65 Form + %35 Sezon ===
                home_expected_goal = (form_home_expected * 0.65) + (season_home_expected * 0.35)
                away_expected_goal = (form_away_expected * 0.65) + (season_away_expected * 0.35)
            else:
                # Sezon verisi yoksa sadece form kullan
                home_expected_goal = form_home_expected
                away_expected_goal = form_away_expected
            
            # Toplam beklenen gol
            total_expected_goal = home_expected_goal + away_expected_goal
            
            # YENİ: Daha sıkı eşik - >3.0 gol bile ceza
            if total_expected_goal > 3.5:
                probability -= 30
                reasons.append(f"Beklenen toplam: {total_expected_goal:.1f} gol - BUYUK CEZA (cok yuksek) -30p")
            elif total_expected_goal > 3.0:
                probability -= 15
                reasons.append(f"Beklenen toplam: {total_expected_goal:.1f} gol - CEZA (yuksek) -15p")
            elif total_expected_goal <= 2.5:
                # Çok düşük - büyük bonus
                bonus = int((2.5 - total_expected_goal) * 15)
                probability += bonus
                reasons.append(f"Beklenen toplam: {total_expected_goal:.1f} gol (Ev:{home_expected_goal:.1f} + Depl:{away_expected_goal:.1f}) +{bonus}p")
            elif total_expected_goal <= 3.0:
                # Orta - küçük bonus
                bonus = int((3.0 - total_expected_goal) * 10)
                probability += bonus
                reasons.append(f"Beklenen toplam: {total_expected_goal:.1f} gol (sinirda) +{bonus}p")
        
        
        # 5. İLK YARI ANALİZİ - Detaylı (Attığı, Yediği, Beklenen)
        h2h_data = match_data.get('h2h_data', {})
        home_form = match_data.get('form_home', {})
        away_form = match_data.get('form_away', {})
        
        # Ev sahibi ilk yarı - Attığı ve Yediği ayrı
        first_half_home_attack = 0  # İlk yarı attığı
        first_half_home_defense = 0  # İlk yarı yediği
        home_half_matches = 0
        
        if home_form and isinstance(home_form, dict):
            home_matches = home_form.get('matches', [])
            if home_matches and isinstance(home_matches, list):
                for match in home_matches[:5]:
                    if isinstance(match, dict):
                        half_home = match.get('half_score_home')  # Ev sahibi attığı
                        half_away = match.get('half_score_away')  # Ev sahibi yediği
                        if half_home is not None and half_away is not None:
                            first_half_home_attack += half_home
                            first_half_home_defense += half_away
                            home_half_matches += 1
        
        # Deplasman ilk yarı - Attığı ve Yediği ayrı
        first_half_away_attack = 0  # İlk yarı attığı
        first_half_away_defense = 0  # İlk yarı yediği
        away_half_matches = 0
        
        if away_form and isinstance(away_form, dict):
            away_matches = away_form.get('matches', [])
            if away_matches and isinstance(away_matches, list):
                for match in away_matches[:5]:
                    if isinstance(match, dict):
                        half_home = match.get('half_score_home')  # Deplasman yediği
                        half_away = match.get('half_score_away')  # Deplasman attığı
                        if half_home is not None and half_away is not None:
                            first_half_away_attack += half_away
                            first_half_away_defense += half_home
                            away_half_matches += 1
        
        # Ortalamaları hesapla
        first_half_home_attack_avg = first_half_home_attack / home_half_matches if home_half_matches > 0 else 0
        first_half_home_defense_avg = first_half_home_defense / home_half_matches if home_half_matches > 0 else 0
        first_half_away_attack_avg = first_half_away_attack / away_half_matches if away_half_matches > 0 else 0
        first_half_away_defense_avg = first_half_away_defense / away_half_matches if away_half_matches > 0 else 0
        
        # İlk yarı beklenen gol (aynı mantık: hücum + rakip savunması / 2)
        first_half_home_expected = 0
        first_half_away_expected = 0
        first_half_total_expected = 0
        
        if home_half_matches > 0 and away_half_matches > 0:
            first_half_home_expected = (first_half_home_attack_avg + first_half_away_defense_avg) / 2
            first_half_away_expected = (first_half_away_attack_avg + first_half_home_defense_avg) / 2
            first_half_total_expected = first_half_home_expected + first_half_away_expected
        
        # İlk yarı ortalamaları reasons'a ekle (eski format için)
        if home_half_matches > 0 and away_half_matches > 0:
            home_half_total = first_half_home_attack_avg + first_half_home_defense_avg
            away_half_total = first_half_away_attack_avg + first_half_away_defense_avg
            reasons.append(f"Ilk yari: Ev {home_half_total:.1f} | Deplasman {away_half_total:.1f} gol/mac")
        elif home_half_matches > 0:
            home_half_total = first_half_home_attack_avg + first_half_home_defense_avg
            reasons.append(f"Ilk yari: Ev {home_half_total:.1f} gol/mac")
        elif away_half_matches > 0:
            away_half_total = first_half_away_attack_avg + first_half_away_defense_avg
            reasons.append(f"Ilk yari: Deplasman {away_half_total:.1f} gol/mac")

        # Recalculate the full-time goal model with Sahadan's new season data.
        # The target is 0-3 total goals (3.5 Alt), not 2.5 Alt.
        home_team = match_data.get('home_team', '')
        away_team = match_data.get('away_team', '')
        rankings_total = match_data.get('rankings_total') or []
        rankings_home = match_data.get('rankings_home') or []
        rankings_away = match_data.get('rankings_away') or []
        home_total_row = _find_team_row(rankings_total, home_team)
        away_total_row = _find_team_row(rankings_total, away_team)
        home_venue_row = _find_team_row(rankings_home, home_team)
        away_venue_row = _find_team_row(rankings_away, away_team)

        # Venue-specific attack and defence, normalized against each league's
        # home/away goal baseline. Shrink short seasons toward that baseline.
        season_home_expected = 0
        season_away_expected = 0
        home_attack_rate = _rate(home_venue_row, 'pro')
        away_defense_rate = _rate(away_venue_row, 'against')
        away_attack_rate = _rate(away_venue_row, 'pro')
        home_defense_rate = _rate(home_venue_row, 'against')
        home_league_attack = _league_rate(rankings_home, 'pro')
        home_league_defence = _league_rate(rankings_home, 'against')
        away_league_attack = _league_rate(rankings_away, 'pro')
        away_league_defence = _league_rate(rankings_away, 'against')
        if home_venue_row and away_venue_row and home_league_attack and away_league_defence:
            home_played = float(home_venue_row.get('played') or 0)
            away_played = float(away_venue_row.get('played') or 0)
            home_attack_adj = _shrunk_rate_ratio(home_attack_rate, home_league_attack, home_played)
            away_defence_adj = _shrunk_rate_ratio(away_defense_rate, away_league_defence, away_played)
            season_home_expected = home_league_attack * home_attack_adj * away_defence_adj
        if home_venue_row and away_venue_row and away_league_attack and home_league_defence:
            home_played = float(home_venue_row.get('played') or 0)
            away_played = float(away_venue_row.get('played') or 0)
            away_attack_adj = _shrunk_rate_ratio(away_attack_rate, away_league_attack, away_played)
            home_defence_adj = _shrunk_rate_ratio(home_defense_rate, home_league_defence, home_played)
            season_away_expected = away_league_attack * away_attack_adj * home_defence_adj

        # Use Sahadan's per-game averages as a lighter secondary signal so
        # venue-specific attack and opposing venue defence drive the matchup.
        api_averages = _average_goal_stats(match_data.get('goal_stats'))
        home_api = api_averages.get('team_A', {})
        away_api = api_averages.get('team_B', {})
        api_home_expected = 0
        api_away_expected = 0
        if home_api.get('Ave_goals_scored') is not None and away_api.get('Ave_goals_conceded_per_game') is not None:
            api_home_expected = (home_api['Ave_goals_scored'] + away_api['Ave_goals_conceded_per_game']) / 2
        if away_api.get('Ave_goals_scored') is not None and home_api.get('Ave_goals_conceded_per_game') is not None:
            api_away_expected = (away_api['Ave_goals_scored'] + home_api['Ave_goals_conceded_per_game']) / 2
        if api_home_expected > 0:
            season_home_expected = (season_home_expected * 0.85 + api_home_expected * 0.15) if season_home_expected > 0 else api_home_expected
        if api_away_expected > 0:
            season_away_expected = (season_away_expected * 0.85 + api_away_expected * 0.15) if season_away_expected > 0 else api_away_expected

        # Older rows may not have the new JSONB values. Fall back to the
        # existing overall season averages for those matches.
        season_stats = match_data.get('season_stats') or {}
        if season_home_expected <= 0:
            season_home_expected = float(season_stats.get('home_expected', 0) or 0)
        if season_away_expected <= 0:
            season_away_expected = float(season_stats.get('away_expected', 0) or 0)

        home_form_matches = (match_data.get('form_home') or {}).get('matches', [])
        away_form_matches = (match_data.get('form_away') or {}).get('matches', [])
        home_form_count = len(home_form_matches[:5])
        away_form_count = len(away_form_matches[:5])
        form_home_expected = ((home_gf / home_form_count) + (away_ga / away_form_count)) / 2 if home_form_count and away_form_count else 0
        form_away_expected = ((away_gf / away_form_count) + (home_ga / home_form_count)) / 2 if home_form_count and away_form_count else 0

        # Use the agreed role-aware attack/defence rule for score generation.
        # When recent attacking rates are close, keep that form signal. If they
        # are far apart, a weak home attack can fall back to season, while a
        # strong away spike is softened toward season. The selected defence gap
        # then moves both expected attacks in the direction of the stronger
        # defence before the score distribution is generated.
        recent_profile = {
            'home_attack': round(home_gf / home_form_count, 1) if home_form_count else 0,
            'home_defense': round(home_ga / home_form_count, 1) if home_form_count else 0,
            'away_attack': round(away_gf / away_form_count, 1) if away_form_count else 0,
            'away_defense': round(away_ga / away_form_count, 1) if away_form_count else 0,
        }
        goal_profile = calculate_goal_profile(recent_profile, season_stats)
        if goal_profile:
            home_expected_goal = goal_profile['home_expected_goal']
            away_expected_goal = goal_profile['away_expected_goal']
        else:
            # Keep a graceful fallback for incomplete match-detail records.
            home_expected_goal = season_home_expected or form_home_expected
            away_expected_goal = season_away_expected or form_away_expected
        total_expected_goal = home_expected_goal + away_expected_goal

        # Estimate P(total goals <= 3) from the venue-adjusted goal expectation.
        # Recent H2H/form are capped at 25% combined and need a useful sample.
        reasons = []
        weighted_probability = 0
        total_weight = 0
        if total_expected_goal > 0:
            poisson_probability = probability_of_0_to_3_goals(total_expected_goal)
            weighted_probability += poisson_probability * 0.75
            total_weight += 0.75
            reasons.append(f"Ev/deplasman gol profili beklenen toplamı: {total_expected_goal:.2f} gol")
        if goal_profile:
            gap_side = 'ev sahibi' if goal_profile['defence_gap'] > 0 else 'deplasman'
            gap_text = (f"{gap_side} lehine {abs(goal_profile['defence_gap']):.2f}"
                        if abs(goal_profile['defence_gap']) > 1e-9 else 'savunma farkı yok')
            reasons.append(
                f"Gol profili: Ev {home_expected_goal:.2f} / Deplasman {away_expected_goal:.2f}; {gap_text}"
            )

        target_match_date = (
            match_data.get('match_datetime') or match_data.get('datetime') or match_data.get('target_date')
        )
        recent_h2h = _recent_h2h_matches(
            (match_data.get('h2h_data') or {}).get('matches', []), target_match_date
        )
        h2h_rate, h2h_count = _low_total_rate(recent_h2h, limit=5)
        if h2h_rate is not None and h2h_count >= 4:
            weighted_probability += h2h_rate * 0.10
            total_weight += 0.10
            reasons.append(f"Son {h2h_count} H2H maçının {round(h2h_rate * h2h_count)} tanesi 3 golü geçmedi")

        home_form_rate, home_sample = _low_total_rate(home_form_matches, limit=5)
        if home_form_rate is not None and home_sample >= 4:
            weighted_probability += home_form_rate * 0.075
            total_weight += 0.075
            reasons.append(f"Ev sahibi son {home_sample} maç: 3 golü geçmeme oranı %{home_form_rate * 100:.0f}")

        away_form_rate, away_sample = _low_total_rate(away_form_matches, limit=5)
        if away_form_rate is not None and away_sample >= 4:
            weighted_probability += away_form_rate * 0.075
            total_weight += 0.075
            reasons.append(f"Deplasman son {away_sample} maç: 3 golü geçmeme oranı %{away_form_rate * 100:.0f}")

        raw_probability = weighted_probability / total_weight * 100 if total_weight else 0
        # Ranking is shown as context only. Match risk comes from the venue
        # attack/defence goal projection above, not table gap alone.
        risk_penalty = 0
        if home_total_row and away_total_row:
            reasons.append(
                f"Lig sırası: {home_team} {home_total_row.get('rank', '?')}. / "
                f"{away_team} {away_total_row.get('rank', '?')}."
            )

        risk_adjusted_probability = max(0, raw_probability - risk_penalty)
        # Early calibration: compress optimistic scores toward 50% until a
        # larger pre-match sample can support a fitted calibration curve.
        probability = 50 + (risk_adjusted_probability - 50) * PROBABILITY_CALIBRATION_FACTOR
        probability = max(0, min(probability, 100))

        # Güven seviyesi
        if probability >= 75:
            confidence = 'high'
        elif probability >= 60:
            confidence = 'medium'
        else:
            confidence = 'low'

        form_home_attack = round(home_gf / home_form_count, 1) if home_form_count else 0
        form_home_defense = round(home_ga / home_form_count, 1) if home_form_count else 0
        form_away_attack = round(away_gf / away_form_count, 1) if away_form_count else 0
        form_away_defense = round(away_ga / away_form_count, 1) if away_form_count else 0
        recommended = (
            home_form_count >= 4
            and away_form_count >= 4
            and total_expected_goal <= 2.0
            and max(form_home_attack, form_away_attack) <= 1.8
            and max(form_home_defense, form_away_defense) <= 1.8
        )
        if recommended:
            reasons.append(
                'Önerilen: Beklenen toplam gol <=2.0; son 5 hücum ve yenen gol ortalamalarının tamamı <=1.8'
            )
        
        return {
            'probability': round(probability, 1),
            'raw_probability': round(raw_probability, 1),
            'risk_penalty': risk_penalty,
            'confidence': confidence,
            'recommended': recommended,
            'reasons': reasons,
            'home_attack': form_home_attack,
            'home_defense': form_home_defense,
            'away_attack': form_away_attack,
            'away_defense': form_away_defense,
            'home_expected_goal': round(home_expected_goal, 2),
            'away_expected_goal': round(away_expected_goal, 2),
            'total_expected_goal': round(round(home_expected_goal, 2) + round(away_expected_goal, 2), 2),
            'first_half_home_attack': round(first_half_home_attack_avg, 2),
            'first_half_home_defense': round(first_half_home_defense_avg, 2),
            'first_half_away_attack': round(first_half_away_attack_avg, 2),
            'first_half_away_defense': round(first_half_away_defense_avg, 2),
            'first_half_home_expected': round(first_half_home_expected, 2),
            'first_half_away_expected': round(first_half_away_expected, 2),
            'first_half_total_expected': round(first_half_total_expected, 2)
        }
        
    except Exception as e:
        print(f"Hesaplama hatasi: {e}")
        return {
            'probability': 0,
            'confidence': 'low',
            'reasons': ['Analiz yapilamadi']
        }


def analyze_all_matches(target_date=None):
    """
    Tüm maçları analiz et ve düşük skorlu (≤3 gol) tahminleri bul
    SADECE GELECEK MAÇLAR (henüz başlamamış veya 2 saat içinde başlayacak)
    When target_date (YYYY-MM-DD) is provided, refresh only future fixtures on
    that date and skip the normal broad cleanup.
    """
    try:
        target_day = datetime.strptime(target_date, '%Y-%m-%d').date() if target_date else None
        print("\n" + "="*80)
        print(f"SKOR TAHMINI ANALIZI - {datetime.now().strftime('%H:%M:%S')}")
        if target_day:
            print(f"Yalnizca hedef tarih: {target_day.isoformat()}")
        print("="*80)
        
        # READ için anon key
        client = get_supabase_client()
        
        # WRITE için service_role key (RLS bypass)
        client_admin = get_supabase_client(use_service_role=True)
        
        # CLEANUP: Once eski tahminleri temizle (bugun + yarin disindakiler)
        try:
            from datetime import timedelta
            today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
            day_after = today + timedelta(days=2)  # Yarından sonrası
            
            print(f"Eski skor tahminleri temizleniyor...")
            
            # Tüm tahminleri çek
            all_predictions = (
                client.table('score_predictions').select('match_uuid,datetime').execute()
                if target_day is None else None
            )
            
            deleted_count = 0
            for pred in (all_predictions.data if all_predictions else []):
                try:
                    datetime_str = pred.get('datetime', '')
                    if not datetime_str:
                        continue
                    
                    # Parse datetime: "21.11.2026 04:00"
                    parts = datetime_str.split(' ')
                    if len(parts) != 2:
                        continue
                    
                    date_part = parts[0]
                    date_parts = date_part.split('.')
                    if len(date_parts) != 3:
                        continue
                    
                    day = int(date_parts[0])
                    month = int(date_parts[1])
                    year = int(date_parts[2])
                    
                    match_date = datetime(year, month, day)
                    
                    # Bugünden önceki veya yarından sonraki tahminleri sil
                    if match_date < today or match_date >= day_after:
                        client_admin.table('score_predictions').delete().eq('match_uuid', pred['match_uuid']).execute()
                        deleted_count += 1
                        
                except:
                    pass
            
            if deleted_count > 0:
                print(f"   [OK] {deleted_count} eski tahmin temizlendi")
            else:
                print(f"   [OK] Temizlenecek tahmin yok")
        
        except Exception as e:
            print(f"   [UYARI] Temizlik hatasi: {e}")
        
        # 1. future_matches'ten tüm maçları çek
        matches_result = client.table('future_matches')\
            .select('match_uuid,home_team,away_team,league,datetime')\
            .execute()
        
        if not matches_result.data:
            print("Mac bulunamadi")
            return {
                'total_matches': 0,
                'matches_with_details': 0,
                'predictions': [],
                'timestamp': datetime.now().isoformat()
            }
        
        # FILTRE: Sadece gelecek maçları al
        future_matches = []
        past_matches = 0
        
        for match in matches_result.data:
            datetime_str = match.get('datetime', '')
            match_time = parse_match_datetime(datetime_str)
            if target_day and (not match_time or match_time.date() != target_day):
                continue
            if is_future_match(datetime_str):
                future_matches.append(match)
            else:
                past_matches += 1
        
        total_matches = len(future_matches)
        print(f"Toplam mac: {len(matches_result.data)} (Gecmis: {past_matches}, Gelecek: {total_matches})")
        
        if total_matches == 0:
            print("Gelecek mac bulunamadi")
            result = {
                'total_matches': 0,
                'matches_with_details': 0,
                'predictions': [],
                'timestamp': datetime.now().isoformat()
            }
            
            # JSON'a kaydet (0 maç olsa bile)
            output_file = 'score_predictions.json'
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(result, f, ensure_ascii=False, indent=2)
            
            print(f"Sonuclar kaydedildi: {output_file}")
            print("="*80)
            
            return result
        
        # 2. match_details'ten detaylı verileri çek (pagination ile)
        details_map = {}
        offset = 0
        batch_size = 1000
        
        while True:
            details_result = client.table('match_details')\
                .select('*')\
                .range(offset, offset + batch_size - 1)\
                .execute()
            
            if not details_result.data:
                break
            
            # match_uuid ile index oluştur
            for detail in details_result.data:
                uuid = detail.get('match_uuid')
                if uuid:
                    details_map[uuid] = detail
            
            # Eğer 1000'den az gelirse son batch
            if len(details_result.data) < batch_size:
                break
            
            offset += batch_size
        
        # Sadece future_matches'teki maçların kaç tanesinin detayı var?
        future_match_uuids = {m.get('match_uuid') for m in future_matches if m.get('match_uuid')}
        matches_with_details = len(future_match_uuids.intersection(details_map.keys()))
        
        print(f"Detayli: {matches_with_details}/{total_matches} (Supabase'de toplam {len(details_map)} kayit)")
        
        # 3. Her maç için analiz yap
        predictions = []
        
        for match in future_matches:  # future_matches kullan (filtrelenmiş)
            match_uuid = match.get('match_uuid')
            
            if not match_uuid or match_uuid not in details_map:
                continue
            
            # Detaylı veri al
            match_detail = details_map[match_uuid]
            match_detail['match_datetime'] = match.get('datetime')
            
            # Sezon istatistikleri zaten match_detail'de var (match_details_api.py'den geliyor)
            season_stats = {
                'home_attack': match_detail.get('season_home_attack', 0),
                'home_defense': match_detail.get('season_home_defense', 0),
                'away_attack': match_detail.get('season_away_attack', 0),
                'away_defense': match_detail.get('season_away_defense', 0),
                'home_expected': match_detail.get('season_expected_home', 0),
                'away_expected': match_detail.get('season_expected_away', 0),
                'total_expected': match_detail.get('season_expected_total', 0)
            }
            
            # Olasılık hesapla (sezon verilerini de geçir)
            match_detail['season_stats'] = season_stats
            analysis = calculate_score_probability(match_detail)
            
            # Debug: İlk 3 maçın analizini göster
            if len(predictions) < 3:
                print(f"\nDebug - {match.get('home_team')} vs {match.get('away_team')}")
                print(f"   Olasilik: %{analysis['probability']:.1f}")
                print(f"   Nedenler: {analysis['reasons']}")
            
            # Generate AI commentary for ALL predictions (moved before threshold check)
            ai_commentary = generate_ai_commentary({
                'home_team': match.get('home_team', ''),
                'away_team': match.get('away_team', ''),
                'home_attack': analysis.get('home_attack', 0),
                'home_defense': analysis.get('home_defense', 0),
                'away_attack': analysis.get('away_attack', 0),
                'away_defense': analysis.get('away_defense', 0),
                'home_expected_goal': analysis.get('home_expected_goal', 0),
                'away_expected_goal': analysis.get('away_expected_goal', 0),
                'total_expected_goal': analysis.get('total_expected_goal', 0),
                'first_half_home_attack': analysis.get('first_half_home_attack', 0),
                'first_half_home_defense': analysis.get('first_half_home_defense', 0),
                'first_half_away_attack': analysis.get('first_half_away_attack', 0),
                'first_half_away_defense': analysis.get('first_half_away_defense', 0),
                'first_half_home_expected': analysis.get('first_half_home_expected', 0),
                'first_half_away_expected': analysis.get('first_half_away_expected', 0),
                'first_half_total_expected': analysis.get('first_half_total_expected', 0),
                # 🆕 Sezon verileri eklendi
                'season_home_expected': season_stats.get('home_expected', 0),
                'season_away_expected': season_stats.get('away_expected', 0),
                'season_expected_total': season_stats.get('total_expected', 0)
            })
            
            # Debug: Show first sentence of commentary for first 3 matches
            if len(predictions) < 3:
                first_sentence = ai_commentary.split('\n')[0]
                print(f"   AI Yorum: {first_sentence[:80]}...")
            
            # Include predictions at the configured display threshold.
            if analysis['probability'] >= MIN_SCORE_PREDICTION_SCORE:
                
                prediction = {
                    'match_uuid': match_uuid,
                    'home_team': match.get('home_team', ''),
                    'away_team': match.get('away_team', ''),
                    'league': match.get('league', ''),
                    'datetime': match.get('datetime', ''),
                    'probability': analysis['probability'],
                    'confidence': analysis['confidence'],
                    'recommended': analysis.get('recommended', False),
                    'reasons': analysis['reasons'],
                    'predicted_scores': _most_likely_scores(
                        analysis.get('home_expected_goal', 0),
                        analysis.get('away_expected_goal', 0),
                        favorite_side=_favorite_side_for_match(match, analysis, season_stats)
                    ),
                    'ai_commentary': ai_commentary,
                    'home_attack': analysis.get('home_attack', 0),
                    'home_defense': analysis.get('home_defense', 0),
                    'away_attack': analysis.get('away_attack', 0),
                    'away_defense': analysis.get('away_defense', 0),
                    'home_expected_goal': analysis.get('home_expected_goal', 0),
                    'away_expected_goal': analysis.get('away_expected_goal', 0),
                    'total_expected_goal': analysis.get('total_expected_goal', 0),
                    'first_half_home_attack': analysis.get('first_half_home_attack', 0),
                    'first_half_home_defense': analysis.get('first_half_home_defense', 0),
                    'first_half_away_attack': analysis.get('first_half_away_attack', 0),
                    'first_half_away_defense': analysis.get('first_half_away_defense', 0),
                    'first_half_home_expected': analysis.get('first_half_home_expected', 0),
                    'first_half_away_expected': analysis.get('first_half_away_expected', 0),
                    'first_half_total_expected': analysis.get('first_half_total_expected', 0),
                    # 🆕 Sezon istatistikleri
                    'season_home_attack': season_stats.get('home_attack', 0) if season_stats else 0,
                    'season_home_defense': season_stats.get('home_defense', 0) if season_stats else 0,
                    'season_away_attack': season_stats.get('away_attack', 0) if season_stats else 0,
                    'season_away_defense': season_stats.get('away_defense', 0) if season_stats else 0,
                    'season_expected_home': season_stats.get('home_expected', 0) if season_stats else 0,
                    'season_expected_away': season_stats.get('away_expected', 0) if season_stats else 0,
                    'season_expected_total': season_stats.get('total_expected', 0) if season_stats else 0
                }
                predictions.append(prediction)
        
        # Olasılığa göre sırala
        predictions.sort(key=lambda x: x['probability'], reverse=True)
        
        print(f"Tahmin: {len(predictions)} mac")
        recommended_count = sum(1 for pred in predictions if pred.get('recommended'))
        print(f"Önerilen düşük gol profili: {recommended_count}/{len(predictions)} maç")
        print(f"En yuksek: {predictions[0]['probability']:.1f}%" if predictions else "")
        
        # SUPABASE'E KAYDET
        try:
            if target_day:
                for match in future_matches:
                    match_uuid = match.get('match_uuid')
                    if match_uuid:
                        try:
                            client_admin.table('score_predictions').delete().eq('match_uuid', match_uuid).execute()
                        except Exception:
                            pass

            if predictions:
                # Önce bu maçların eski tahminlerini sil (match_uuid bazlı)
                match_uuids = [] if target_day else [p['match_uuid'] for p in predictions]
                
                # Batch delete (her birini tek tek)
                for uuid in match_uuids:
                    try:
                        client_admin.table('score_predictions').delete().eq('match_uuid', uuid).execute()
                    except:
                        pass  # Zaten yoksa sorun değil
                
                # Yeni tahminleri ekle (insert)
                insert_data = []
                for pred in predictions:
                    insert_data.append({
                        'match_uuid': pred['match_uuid'],
                        'home_team': pred['home_team'],
                        'away_team': pred['away_team'],
                        'league': pred['league'],
                        'datetime': pred['datetime'],
                        'probability': pred['probability'],
                        'confidence': pred['confidence'],
                        'reasons': pred['reasons'],  # JSONB
                        'predicted_scores': pred['predicted_scores'],  # JSONB
                        'ai_commentary': pred.get('ai_commentary', ''),  # TEXT
                        'home_attack': pred.get('home_attack', 0),
                        'home_defense': pred.get('home_defense', 0),
                        'away_attack': pred.get('away_attack', 0),
                        'away_defense': pred.get('away_defense', 0),
                        'home_expected_goal': pred.get('home_expected_goal', 0),
                        'away_expected_goal': pred.get('away_expected_goal', 0),
                        'total_expected_goal': pred.get('total_expected_goal', 0),
                        'first_half_home_attack': pred.get('first_half_home_attack', 0),
                        'first_half_home_defense': pred.get('first_half_home_defense', 0),
                        'first_half_away_attack': pred.get('first_half_away_attack', 0),
                        'first_half_away_defense': pred.get('first_half_away_defense', 0),
                        'first_half_home_expected': pred.get('first_half_home_expected', 0),
                        'first_half_away_expected': pred.get('first_half_away_expected', 0),
                        'first_half_total_expected': pred.get('first_half_total_expected', 0),
                        # 🆕 Sezon istatistikleri
                        'season_home_attack': pred.get('season_home_attack', 0),
                        'season_home_defense': pred.get('season_home_defense', 0),
                        'season_away_attack': pred.get('season_away_attack', 0),
                        'season_away_defense': pred.get('season_away_defense', 0),
                        'season_expected_home': pred.get('season_expected_home', 0),
                        'season_expected_away': pred.get('season_expected_away', 0),
                        'season_expected_total': pred.get('season_expected_total', 0)
                    })
                
                # Batch insert (Supabase 1000 limit)
                batch_size = 1000
                for i in range(0, len(insert_data), batch_size):
                    batch = insert_data[i:i + batch_size]
                    client_admin.table('score_predictions').insert(batch).execute()
                
                print(f"[OK] Supabase'e {len(predictions)} tahmin kaydedildi")
            else:
                print("[!] Tahmin yok, Supabase guncellemesi atlandi")
        
        except Exception as e:
            # Supabase hatası - detayları göster
            error_msg = str(e)
            if hasattr(e, 'message'):
                error_msg = e.message
            print(f"Supabase kayit hatasi: {error_msg}")
            # traceback.print_exc() - Windows encoding sorunu
        
        result = {
            'total_matches': total_matches,
            'matches_with_details': matches_with_details,
            'predictions': predictions,
            'timestamp': datetime.now().isoformat()
        }
        
        # JSON'a da kaydet (backward compatibility)
        output_file = 'score_predictions.json'
        with open(output_file, 'w', encoding='utf-8') as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        
        print(f"Sonuclar kaydedildi: {output_file}")
        print("="*80)
        
        return result
        
    except Exception as e:
        print(f"Analiz hatasi: {e}")
        import traceback
        traceback.print_exc()
        return {
            'total_matches': 0,
            'matches_with_details': 0,
            'predictions': [],
            'timestamp': datetime.now().isoformat()
        }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Generate score predictions.')
    parser.add_argument('--date', help='Only refresh future fixtures on this date (YYYY-MM-DD).')
    args = parser.parse_args()
    result = analyze_all_matches(args.date)
    
    print(f"\nOzet:")
    print(f"   Toplam: {result['total_matches']} mac")
    print(f"   Detayli: {result['matches_with_details']} mac")
    print(f"   Tahmin: {len(result['predictions'])} mac")
    
    if result['predictions']:
        print(f"\nEn Iyi 5 Tahmin:")
        for i, pred in enumerate(result['predictions'][:5], 1):
            print(f"   {i}. {pred['home_team']} - {pred['away_team']}")
            print(f"      Olasilik: %{pred['probability']:.1f} ({pred['confidence']})")
            print(f"      Nedenler: {', '.join(pred['reasons'][:2])}")
            print()
