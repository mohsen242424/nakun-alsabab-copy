import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { addManualRegistration, RegistrationError } from '@/lib/db';
import type { RegistrationStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح.' }, { status: 401 });
  }
  try {
    const { id } = await context.params;
    const ihsanId = Number(id);
    const body = (await request.json().catch(() => null)) as {
      fullName?: unknown;
      phone?: unknown;
      status?: unknown;
    } | null;

    const fullName = typeof body?.fullName === 'string' ? body.fullName : '';
    const phone = typeof body?.phone === 'string' ? body.phone : '';
    const status =
      body?.status === 'pending' ||
      body?.status === 'approved' ||
      body?.status === 'rejected'
        ? (body.status as RegistrationStatus)
        : 'approved';

    const registration = await addManualRegistration(ihsanId, fullName, phone, status);
    return NextResponse.json({ registration }, { status: 201 });
  } catch (error) {
    if (error instanceof RegistrationError) {
      return NextResponse.json(
        { code: error.code, error: error.message },
        { status: error.code === 'DUPLICATE' ? 409 : 400 }
      );
    }
    console.error('Manual registration error:', error);
    return NextResponse.json({ error: 'تعذّر إضافة المتطوع.' }, { status: 500 });
  }
}
