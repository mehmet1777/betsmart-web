import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'edge';
export const revalidate = 3600; // 1 saat cache

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('mode') || 'altin'; // elmas, altin, gumus
    
    // Bugünün tarihini al
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    // Yeni over_25_predictions tablosundan çek
    const { data: predictions, error } = await supabase
      .from('over_25_predictions')
      .select('*')
      .eq('prediction_mode', mode)
      .gte('match_datetime', `${todayStr}T00:00:00`)
      .lt('match_datetime', `${todayStr}T23:59:59`)
      .order('match_datetime', { ascending: true });
    
    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json({ error: 'Veri çekme hatası' }, { status: 500 });
    }
    
    if (!predictions || predictions.length === 0) {
      return NextResponse.json({ matches: [], total: 0, mode });
    }
    
    // Sonuçları formatla
    const formattedMatches = predictions.map(pred => ({
      id: pred.match_id,
      home_team: pred.home_team,
      away_team: pred.away_team,
      match_datetime: pred.match_datetime,
      league: pred.league_name || 'Bilinmeyen',
      season_home_attack: pred.season_home_attack,
      season_home_defense: pred.season_home_defense,
      season_away_attack: pred.season_away_attack,
      season_away_defense: pred.season_away_defense,
      form_home_attack: pred.form_home_attack,
      form_home_defense: pred.form_home_defense,
      form_away_attack: pred.form_away_attack,
      form_away_defense: pred.form_away_defense,
      home_btts: pred.home_btts,
      away_btts: pred.away_btts,
      home_over25: pred.home_over25,
      away_over25: pred.away_over25,
      expected_goals: pred.expected_goals,
      confidence_score: pred.confidence_score,
      analysis_reasons: pred.analysis_reasons,
      ai_commentary: pred.ai_commentary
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
