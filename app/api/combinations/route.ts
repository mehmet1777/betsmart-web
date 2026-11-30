import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Supabase client oluştur (environment variables kontrolü ile)
function getSupabaseClient() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Supabase credentials not configured');
  }

  return createClient(supabaseUrl, supabaseKey);
}

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    
    const body = await request.json();
    const {
      shareCode,
      match1_uuid,
      match2_uuid,
      match1_info,
      match2_info,
      coupons
    } = body;

    console.log('Attempting to save combination:', {
      shareCode,
      match1_uuid,
      match2_uuid,
      couponsCount: coupons?.length
    });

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
      console.error('Database insert error:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
      return NextResponse.json(
        { 
          success: false, 
          error: 'Failed to save combination',
          details: error.message 
        },
        { status: 500 }
      );
    }

    console.log('Combination saved successfully:', data.id);

    return NextResponse.json({
      success: true,
      shareId: data.id,
      shareCode: data.share_code
    });
  } catch (error: any) {
    console.error('POST error:', error);
    
    if (error.message === 'Supabase credentials not configured') {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Database not configured. Please add environment variables.' 
        },
        { status: 503 }
      );
    }
    
    return NextResponse.json(
      { 
        success: false, 
        error: error.message || 'Internal server error',
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseClient();
    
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
    console.error('GET error:', error);
    
    if (error.message === 'Supabase credentials not configured') {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Database not configured. Please add environment variables.' 
        },
        { status: 503 }
      );
    }
    
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
