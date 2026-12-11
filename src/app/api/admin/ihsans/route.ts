import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { createIhsan, listAllIhsansWithStats } from '@/lib/db';
import type { IhsanCategory, IhsanStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح.' }, { status: 401 });
  }
  const ihsans = await listAllIhsansWithStats();
  return NextResponse.json({ ihsans });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح.' }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!body) {
      return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 });
    }

    const ihsanNumber = Number(body.ihsan_number);
    const maxVolunteers = Number(body.max_volunteers);
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const category =
      typeof body.category === 'string'
        ? (body.category as IhsanCategory)
        : 'children';
    const description =
      typeof body.description === 'string' ? body.description.trim() : '';
    const eventDate =
      typeof body.event_date === 'string' ? body.event_date.trim() : '';
    const gatheringTime =
      typeof body.gathering_time === 'string' ? body.gathering_time.trim() : '';
    const locationName =
      typeof body.location_name === 'string' ? body.location_name.trim() : '';
    const transportNote =
      typeof body.transport_note === 'string' && body.transport_note.trim()
        ? body.transport_note.trim()
        : 'غير مؤمنة — يرجى التوجه مباشرة إلى الموقع';

    if (
      !Number.isInteger(ihsanNumber) ||
      ihsanNumber <= 0 ||
      !title ||
      !description ||
      !eventDate ||
      !gatheringTime ||
      !locationName ||
      !Number.isInteger(maxVolunteers) ||
      maxVolunteers <= 0
    ) {
      return NextResponse.json(
        { error: 'يرجى تعبئة جميع الحقول الأساسية بشكل صحيح.' },
        { status: 400 }
      );
    }

    const status =
      typeof body.status === 'string'
        ? (body.status as IhsanStatus)
        : 'open';

    const created = await createIhsan({
      ihsan_number: ihsanNumber,
      title,
      category,
      description,
      event_date: eventDate,
      gathering_time: gatheringTime,
      end_time: typeof body.end_time === 'string' ? body.end_time : null,
      location_name: locationName,
      gathering_point:
        typeof body.gathering_point === 'string' ? body.gathering_point : null,
      maps_url: typeof body.maps_url === 'string' ? body.maps_url : null,
      transport_note: transportNote,
      meal_note: typeof body.meal_note === 'string' ? body.meal_note : null,
      max_volunteers: maxVolunteers,
      status,
    });

    return NextResponse.json({ ihsan: created }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('UNIQUE')) {
      return NextResponse.json(
        { error: 'رقم الإحسان موجود مسبقاً؛ يرجى اختيار رقم آخر.' },
        { status: 409 }
      );
    }
    console.error('Create ihsan error:', error);
    return NextResponse.json(
      { error: 'تعذّر إنشاء الإحسان.' },
      { status: 500 }
    );
  }
}
