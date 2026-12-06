import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { spawn } from 'child_process';
import path from 'path';

export const runtime = 'nodejs'; // Edge'den Node'a geçtik (Python için)
export const dynamic = 'force-dynamic'; // Cache'i kapat
export const revalidate = 0; // Her istekte yenile

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Python analizini tetikle
 */
async function runPythonAnalysis(filterMode: string): Promise<boolean> {
  return new Promise((resolve) => {
    const backendPath = path.join(process.cwd(), 'backend');
    const pythonScript = path.join(backendPath, 'over_25_analyzer.py');
    
    console.log(`🐍 Python analizi başlatılıyor: filter_mode=${filterMode}`);
    console.log(`   Script: ${pythonScript}`);
    
    const pythonProcess = spawn('python', [pythonScript, filterMode], {
      cwd: backendPath,
      env: { ...process.env }
    });
    
    pythonProcess.stdout.on('data', (data) => {
      console.log(`[Python]: ${data.toString()}`);
    });
    
    pythonProcess.stderr.on('data', (data) => {
      console.error(`[Python Error]: ${data.toString()}`);
    });
    
    pythonProcess.on('close', (code) => {
      console.log(`✅ Python analizi tamamlandı (exit code: ${code})`);
      resolve(code === 0);
    });
    
    // Timeout: 2 dakika
    setTimeout(() => {
      pythonProcess.kill();
      console.error('⏱️ Python analizi timeout (2dk)');
      resolve(false);
    }, 120000);
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const filterMode = body.filterMode || 'strict';
    
    console.log(`🔄 Analiz tetiklendi: filterMode=${filterMode}`);
    
    // Python analizini çalıştır
    const success = await runPythonAnalysis(filterMode);
    
    if (!success) {
      return NextResponse.json({ 
        error: 'Python analizi başarısız',
        success: false 
      }, { status: 500 });
    }
    
    return NextResponse.json({ 
      success: true,
      message: 'Analiz tamamlandı',
      filterMode
    });
    
  } catch (error) {
    console.error('POST Error:', error);
    return NextResponse.json({ 
      error: 'Sunucu hatası',
      success: false 
    }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('mode') || 'altin'; // elmas, altin, gumus
    const filterMode = searchParams.get('filterMode') || 'strict'; // strict, balanced
    
    console.log(`🔍 Over 2.5 Request: mode=${mode}, filterMode=${filterMode}`);
    
    // Bugün ve yarının tarihlerini al
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 2); // Bugün + yarın (2 gün)
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    
    // Yeni over_25_predictions tablosundan çek (BUGÜN + YARIN)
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
      home_btts: pred.home_btts || 0,
      away_btts: pred.away_btts || 0,
      home_over25: pred.home_over_25 || 0,
      away_over25: pred.away_over_25 || 0,
      expected_goals: pred.expected_total_goals || 0,
      confidence_score: pred.confidence_score || 0,
      analysis_reasons: pred.analysis_reasons,
      ai_commentary: pred.ai_commentary,
      available_modes: matchModes[pred.match_id] || [mode] // Hangi modlarda var
    }));
    
    return NextResponse.json({
      matches: formattedMatches,
      total: formattedMatches.length,
      mode,
      filterMode, // 🆕 Frontend'e geri gönder
      success: true
    });
    
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
