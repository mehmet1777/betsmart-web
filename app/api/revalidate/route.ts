import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { secret, paths } = body;
    
    // Secret key kontrolü (güvenlik için)
    const REVALIDATE_SECRET = process.env.REVALIDATE_SECRET || 'betsmart-secret-key';
    
    if (secret !== REVALIDATE_SECRET) {
      return NextResponse.json(
        { success: false, message: 'Invalid secret' },
        { status: 401 }
      );
    }
    
    // Cache'i temizle
    const pathsToRevalidate = paths || ['/api/matches', '/api/score-predictions'];
    
    for (const path of pathsToRevalidate) {
      revalidatePath(path);
    }
    
    console.log('✅ Cache revalidated:', pathsToRevalidate);
    
    return NextResponse.json({
      success: true,
      revalidated: pathsToRevalidate,
      timestamp: new Date().toISOString()
    });
    
  } catch (error: any) {
    console.error('❌ Revalidate error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

// GET metodu da ekleyelim (test için)
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const secret = searchParams.get('secret');
  
  const REVALIDATE_SECRET = process.env.REVALIDATE_SECRET || 'betsmart-secret-key';
  
  if (secret !== REVALIDATE_SECRET) {
    return NextResponse.json(
      { success: false, message: 'Invalid secret' },
      { status: 401 }
    );
  }
  
  // Ana sayfa ve API'leri revalidate et
  revalidatePath('/');
  revalidatePath('/api/matches');
  revalidatePath('/api/score-predictions');
  
  return NextResponse.json({
    success: true,
    message: 'Cache cleared',
    timestamp: new Date().toISOString()
  });
}
