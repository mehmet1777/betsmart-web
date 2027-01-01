import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const REPORT_FILES = {
  score: 'skor_raporu.html',
  over25: '2_5_ust_raporu.html',
  smart: 'akilli_kupon_raporu.html',
} as const;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date') || '';
  const type = searchParams.get('type') || '';
  const token = searchParams.get('token') || '';

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !['score', 'over25', 'smart'].includes(type)) {
    return new NextResponse('Geçersiz rapor adresi.', { status: 400 });
  }

  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    return new NextResponse('Geçersiz rapor tarihi.', { status: 400 });
  }

  if (!token || token.length > 4096 || !/^[A-Za-z0-9._-]+$/.test(token)) {
    return new NextResponse('Rapor bağlantısı geçersiz veya eksik.', { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    return new NextResponse('Rapor servisi yapılandırılmamış.', { status: 500 });
  }

  const reportName = REPORT_FILES[type as keyof typeof REPORT_FILES];
  const objectPath = `${date}/${reportName}`
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/');
  const storageUrl = new URL(
    `/storage/v1/object/sign/betsmart-reports/${objectPath}`,
    supabaseUrl
  );
  storageUrl.searchParams.set('token', token);

  try {
    const upstream = await fetch(storageUrl, { cache: 'no-store' });
    if (!upstream.ok) {
      return new NextResponse('Rapor bulunamadı veya bağlantının süresi doldu.', { status: 404 });
    }

    return new NextResponse(await upstream.arrayBuffer(), {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': `inline; filename="${reportName}"`,
        'Content-Security-Policy': "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; font-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        'Cache-Control': 'private, no-store, max-age=0',
      },
    });
  } catch {
    return new NextResponse('Rapor şu anda açılamıyor. Biraz sonra tekrar deneyin.', { status: 502 });
  }
}
