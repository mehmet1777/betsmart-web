import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Frontend için anon key kullan (RLS policy ile public read)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function normalizeIstanbulDateTime(value: unknown): string | null {
  const text = String(value || '').trim();
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  const dmy = text.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?/);
  const dateParts = iso
    ? { year: iso[1], month: iso[2], day: iso[3], hour: iso[4], minute: iso[5], second: iso[6] || '00' }
    : dmy
      ? { year: dmy[3], month: dmy[2].padStart(2, '0'), day: dmy[1].padStart(2, '0'), hour: dmy[4], minute: dmy[5], second: dmy[6] || '00' }
      : null;
  if (!dateParts) return null;

  // future_matches stores this clock as UTC without a timezone suffix.
  const instant = new Date(`${dateParts.year}-${dateParts.month}-${dateParts.day}T${dateParts.hour}:${dateParts.minute}:${dateParts.second}Z`);
  if (Number.isNaN(instant.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(instant);
  const result = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${result.year}-${result.month}-${result.day} ${result.hour}:${result.minute}:${result.second}`;
}

function getIstanbulNowParts() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date());
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

export async function GET() {
  try {
    const now = getIstanbulNowParts();
    const today = `${now.year}-${now.month}-${now.day}`;
    const nowLocal = `${today} ${now.hour}:${now.minute}:${now.second}`;

    // Bugünün henüz başlamamış maçlarını al. Geçmiş günler ve başlamış
    // maçlar analiz sayaçlarına veya tahmin listesine karışmasın.
    const { data: futureMatches, error: futureError } = await supabase
      .from('future_matches')
      .select('match_uuid,datetime,odd_1,odd_x,odd_2');

    if (futureError) {
      console.error('Future matches count error:', futureError);
      return NextResponse.json({ success: false, error: futureError.message }, { status: 500 });
    }

    const todayUnstartedMatches = (futureMatches || []).filter((match) => {
      const datetime = normalizeIstanbulDateTime(match.datetime);
      return Boolean(match.match_uuid && datetime && datetime.slice(0, 10) === today && datetime > nowLocal);
    });
    const matchIds = [...new Set(todayUnstartedMatches.map((match) => match.match_uuid).filter(Boolean))];

    if (matchIds.length === 0) {
      return NextResponse.json({
        success: true,
        total_matches: 0,
        matches_with_details: 0,
        predictions: [],
        timestamp: new Date().toISOString(),
      });
    }

    const { data: detailRows, error: detailsError } = await supabase
      .from('match_details')
      .select('match_uuid')
      .in('match_uuid', matchIds);

    if (detailsError) {
      console.error('Match details count error:', detailsError);
      return NextResponse.json({ success: false, error: detailsError.message }, { status: 500 });
    }

    const detailedIds = new Set((detailRows || []).map((row) => row.match_uuid));

    // Yalnızca bugünün henüz başlamamış maçlarına ait tahminleri getir.
    const { data: predictions, error } = await supabase
      .from('score_predictions')
      .select('*')
      .in('match_uuid', matchIds)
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
      total_matches: matchIds.length,
      matches_with_details: detailedIds.size,
      predictions: (predictions || []).map((prediction) => {
        const match = todayUnstartedMatches.find((item) => item.match_uuid === prediction.match_uuid);
        return {
          ...prediction,
          odd_1: match?.odd_1 ?? null,
          odd_x: match?.odd_x ?? null,
          odd_2: match?.odd_2 ?? null,
        };
      }),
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
