import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Frontend için anon key kullan (RLS policy ile public read)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export const dynamic = 'force-dynamic';
export const revalidate = 60; // 1 dakika cache (analyzer her 20dk'da çalışıyor, hızlı güncelleme için)

export async function GET() {
  try {
    // 1. Gelecek maçları say (başlamamış)
    const { count: totalFutureMatches, error: futureError } = await supabase
      .from('future_matches')
      .select('*', { count: 'exact', head: true });

    if (futureError) {
      console.error('Future matches count error:', futureError);
    }

    // 2. Detaylı analizi yapılabilecek maçları say
    const { count: matchesWithDetailsCount, error: detailsError } = await supabase
      .from('match_details')
      .select('*', { count: 'exact', head: true });

    if (detailsError) {
      console.error('Match details count error:', detailsError);
    }

    // 3. Tahminleri çek (kriterlere uygun)
    const { data: predictions, error } = await supabase
      .from('score_predictions')
      .select('*')
      .order('probability', { ascending: false });

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json(
        { 
          success: false, 
          error: error.message,
          total_matches: 0,
          matches_with_details: 0,
          predictions: []
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      total_matches: totalFutureMatches || 0,
      matches_with_details: matchesWithDetailsCount || 0,
      predictions: predictions || [],
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('Score predictions API error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error.message,
        total_matches: 0,
        matches_with_details: 0,
        predictions: []
      },
      { status: 500 }
    );
  }
}
