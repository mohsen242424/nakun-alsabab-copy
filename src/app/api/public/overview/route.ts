import { NextResponse } from 'next/server';
import { getPublicOverview } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const overview = await getPublicOverview();
    return NextResponse.json(overview, {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (error) {
    console.error('Error fetching public overview:', error);
    return NextResponse.json(
      { error: 'تعذّر تحميل بيانات الإحسانات حالياً.' },
      { status: 500 }
    );
  }
}
