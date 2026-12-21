import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic'; // Cache'i kapat
export const revalidate = 0; // Her istekte yenile

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('mode') || 'altin'; // elmas, altin, gumus
    
    console.log(`🔍 Over 2.5 Request: mode=${mode}`);
    
    // Bugün ve yarının tarihlerini al
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 2); // Bugün + yarın (2 gün)
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    
    // Yeni over_25_predictions tablosundan çek (BUGÜN + YARIN - basit sistem)
    const { data: predictions, error } = await supabase
      .from('over_25_predictions')
      .select('*')
      .eq('prediction_mode', mode)
      .gte('match_datetime', `${todayStr}T00:00:00`)
      .lt('match_datetime', `${tomorrowStr}T00:00:00`)
      .order('match_datetime', { ascending: true });
    
    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json({ error: 'Veri çekme hatası' }, { status: 500 });
    }
    
    if (!predictions || predictions.length === 0) {
      return NextResponse.json({ matches: [], total: 0, mode });
    }
    
    // Her maç için tüm modları kontrol et (badge için)
    const allPredictionsResult = await supabase
      .from('over_25_predictions')
      .select('match_id, prediction_mode')
      .gte('match_datetime', `${todayStr}T00:00:00`)
      .lt('match_datetime', `${tomorrowStr}T00:00:00`);
    
    // match_id'ye göre hangi modlarda olduğunu map'le
    const matchModes: Record<string, string[]> = {};
    if (allPredictionsResult.data) {
      for (const pred of allPredictionsResult.data) {
        const matchId = pred.match_id;
        if (!matchModes[matchId]) {
          matchModes[matchId] = [];
        }
        matchModes[matchId].push(pred.prediction_mode);
      }
    }
    
    // Sonuçları formatla
    const formattedMatches = predictions.map(pred => ({
      id: pred.match_id,
      home_team: pred.home_team,
      away_team: pred.away_team,
      match_datetime: pred.match_datetime,
      league: pred.league_name || 'Lig Bilgisi Yok',
      season_home_attack: pred.season_home_attack || 0,
      season_home_defense: pred.season_home_defense || 0,
      season_away_attack: pred.season_away_attack || 0,
      season_away_defense: pred.season_away_defense || 0,
      form_home_attack: pred.form_home_attack || 0,
      form_home_defense: pred.form_home_defense || 0,
      form_away_attack: pred.form_away_attack || 0,
      form_away_defense: pred.form_away_defense || 0,
      is_recommended: Number(pred.form_home_attack || 0) - Number(pred.form_away_attack || 0) >= 0.2
        && Number(pred.form_away_attack || 0) <= 1.8
        && Number(pred.form_away_defense || 0) >= 1.2,
      home_btts: pred.home_btts || 0,
      away_btts: pred.away_btts || 0,
      home_over25: pred.home_over_25 || 0,
      away_over25: pred.away_over_25 || 0,
      expected_goals: pred.expected_total_goals || 0,
      confidence_score: pred.confidence_score || 0,
      analysis_reasons: pred.analysis_reasons,
      ai_commentary: pred.ai_commentary,
      available_modes: matchModes[pred.match_id] || [mode],
      // Gol oranları
      odd_over_15: pred.odd_over_15 || null,
      odd_under_15: pred.odd_under_15 || null,
      odd_over_25: pred.odd_over_25 || null,
      odd_under_25: pred.odd_under_25 || null,
      odd_over_35: pred.odd_over_35 || null,
      odd_under_35: pred.odd_under_35 || null,
      odd_over_45: pred.odd_over_45 || null,
      odd_under_45: pred.odd_under_45 || null
    }));
    
    return NextResponse.json({
      matches: formattedMatches,
      total: formattedMatches.length,
      mode,
      success: true
    });
    
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
