import { NextResponse } from 'next/server';
import { RegistrationError, registerVolunteerAtomic } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const ihsanId = Number(id);
    if (!Number.isInteger(ihsanId) || ihsanId <= 0) {
      return NextResponse.json(
        { code: 'INVALID', error: 'معرّف الإحسان غير صالح.' },
        { status: 400 }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      fullName?: unknown;
      phone?: unknown;
    } | null;

    const fullName = typeof body?.fullName === 'string' ? body.fullName : '';
    const phone = typeof body?.phone === 'string' ? body.phone : '';

    const result = await registerVolunteerAtomic(ihsanId, fullName, phone);

    return NextResponse.json(
      {
        ok: true,
        registration: result.registration,
        ihsan: result.ihsan,
        isNowFull: result.isNowFull,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof RegistrationError) {
      const statusMap: Record<RegistrationError['code'], number> = {
        INVALID: 400,
        NOT_FOUND: 404,
        CLOSED: 409,
        FULL: 409,
        DUPLICATE: 409,
      };
      return NextResponse.json(
        { code: error.code, error: error.message },
        { status: statusMap[error.code] }
      );
    }
    console.error('Registration error:', error);
    return NextResponse.json(
      { code: 'SERVER', error: 'حدث خطأ غير متوقع أثناء التسجيل.' },
      { status: 500 }
    );
  }
}
