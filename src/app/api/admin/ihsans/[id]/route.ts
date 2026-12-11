import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import {
  deleteIhsan,
  getIhsanWithRegistrations,
  updateIhsan,
} from '@/lib/db';
import type { IhsanCategory, IhsanStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح.' }, { status: 401 });
  }
  const { id } = await context.params;
  const data = await getIhsanWithRegistrations(Number(id));
  if (!data) {
    return NextResponse.json({ error: 'الإحسان غير موجود.' }, { status: 404 });
  }
  return NextResponse.json(data);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح.' }, { status: 401 });
  }
  const { id } = await context.params;
  const ihsanId = Number(id);
  if (!Number.isInteger(ihsanId) || ihsanId <= 0) {
    return NextResponse.json({ error: 'معرّف غير صالح.' }, { status: 400 });
  }

  try {
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!body) {
      return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 });
    }

    const updated = await updateIhsan(ihsanId, {
      ihsan_number:
        body.ihsan_number !== undefined ? Number(body.ihsan_number) : undefined,
      title: typeof body.title === 'string' ? body.title : undefined,
      category:
        typeof body.category === 'string'
          ? (body.category as IhsanCategory)
          : undefined,
      description:
        typeof body.description === 'string' ? body.description : undefined,
      event_date:
        typeof body.event_date === 'string' ? body.event_date : undefined,
      gathering_time:
        typeof body.gathering_time === 'string' ? body.gathering_time : undefined,
      end_time:
        body.end_time !== undefined
          ? typeof body.end_time === 'string'
            ? body.end_time
            : null
          : undefined,
      location_name:
        typeof body.location_name === 'string' ? body.location_name : undefined,
      gathering_point:
        body.gathering_point !== undefined
          ? typeof body.gathering_point === 'string'
            ? body.gathering_point
            : null
          : undefined,
      maps_url:
        body.maps_url !== undefined
          ? typeof body.maps_url === 'string'
            ? body.maps_url
            : null
          : undefined,
      transport_note:
        typeof body.transport_note === 'string' ? body.transport_note : undefined,
      meal_note:
        body.meal_note !== undefined
          ? typeof body.meal_note === 'string'
            ? body.meal_note
            : null
          : undefined,
      max_volunteers:
        body.max_volunteers !== undefined
          ? Number(body.max_volunteers)
          : undefined,
      status:
        typeof body.status === 'string'
          ? (body.status as IhsanStatus)
          : undefined,
      manual_closed:
        body.manual_closed !== undefined ? Number(body.manual_closed) : undefined,
    });

    if (!updated) {
      return NextResponse.json({ error: 'الإحسان غير موجود.' }, { status: 404 });
    }
    return NextResponse.json({ ihsan: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('UNIQUE')) {
      return NextResponse.json(
        { error: 'رقم الإحسان مستخدم مسبقاً.' },
        { status: 409 }
      );
    }
    console.error('Update ihsan error:', error);
    return NextResponse.json({ error: 'تعذّر التحديث.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح.' }, { status: 401 });
  }
  const { id } = await context.params;
  const ok = await deleteIhsan(Number(id));
  if (!ok) {
    return NextResponse.json({ error: 'الإحسان غير موجود.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
