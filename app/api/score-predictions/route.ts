import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Frontend için anon key kullan (RLS policy ile public read)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    // Supabase'den tahminleri çek (olasılığa göre sıralı)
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

    // Toplam maç sayısını hesapla (unique match_uuid)
    const uniqueMatches = new Set(predictions?.map(p => p.match_uuid) || []);
    const totalMatches = uniqueMatches.size;

    return NextResponse.json({
      success: true,
      total_matches: totalMatches,
      matches_with_details: totalMatches,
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
