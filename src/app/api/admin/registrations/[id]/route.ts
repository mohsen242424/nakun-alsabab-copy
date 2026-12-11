import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { deleteRegistration, updateRegistration } from '@/lib/db';
import type { RegistrationStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح.' }, { status: 401 });
  }
  const { id } = await context.params;
  const regId = Number(id);
  if (!Number.isInteger(regId) || regId <= 0) {
    return NextResponse.json({ error: 'معرّف غير صالح.' }, { status: 400 });
  }

  const body = (await request.json().catch(() => null)) as {
    status?: unknown;
    markWhatsappSent?: unknown;
    admin_note?: unknown;
  } | null;

  const status =
    body?.status === 'pending' ||
    body?.status === 'approved' ||
    body?.status === 'rejected'
      ? (body.status as RegistrationStatus)
      : undefined;

  const updated = await updateRegistration(regId, {
    status,
    markWhatsappSent: body?.markWhatsappSent === true,
    admin_note:
      body?.admin_note !== undefined
        ? typeof body.admin_note === 'string'
          ? body.admin_note
          : null
        : undefined,
  });

  if (!updated) {
    return NextResponse.json({ error: 'الطلب غير موجود.' }, { status: 404 });
  }
  return NextResponse.json({ registration: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح.' }, { status: 401 });
  }
  const { id } = await context.params;
  const ok = await deleteRegistration(Number(id));
  if (!ok) {
    return NextResponse.json({ error: 'الطلب غير موجود.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
