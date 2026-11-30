import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      shareCode,
      match1_uuid,
      match2_uuid,
      match1_info,
      match2_info,
      coupons
    } = body;

    // Veritabanına kaydet
    const { data, error } = await supabase
      .from('combination_shares')
      .insert({
        share_code: shareCode,
        match1_uuid,
        match2_uuid,
        match1_info,
        match2_info,
        coupons: coupons,
        created_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to save combination' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      shareId: data.id,
      shareCode: data.share_code
    });
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const shareCode = searchParams.get('code');

    if (!shareCode) {
      return NextResponse.json(
        { success: false, error: 'Share code required' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('combination_shares')
      .select('*')
      .eq('share_code', shareCode)
      .single();

    if (error || !data) {
      return NextResponse.json(
        { success: false, error: 'Combination not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        shareCode: data.share_code,
        match1Info: data.match1_info,
        match2Info: data.match2_info,
        coupons: data.coupons,
        createdAt: data.created_at
      }
    });
  } catch (error: any) {
    console.error('API error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
