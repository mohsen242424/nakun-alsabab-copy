import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { getSettings, updateSettings } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح.' }, { status: 401 });
  }
  return NextResponse.json({ settings: await getSettings() });
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'غير مصرح.' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    base_completed_ihsans?: unknown;
    inquiry_phone?: unknown;
    whatsapp_acceptance_template?: unknown;
    new_password?: unknown;
  } | null;

  if (!body) {
    return NextResponse.json({ error: 'بيانات غير صالحة.' }, { status: 400 });
  }

  if (
    typeof body.new_password === 'string' &&
    body.new_password.trim().length > 0 &&
    body.new_password.trim().length < 4
  ) {
    return NextResponse.json(
      { error: 'كلمة المرور الجديدة يجب أن تكون 4 أحرف على الأقل.' },
      { status: 400 }
    );
  }

  const settings = await updateSettings({
    base_completed_ihsans:
      body.base_completed_ihsans !== undefined
        ? Number(body.base_completed_ihsans)
        : undefined,
    inquiry_phone:
      typeof body.inquiry_phone === 'string' ? body.inquiry_phone : undefined,
    whatsapp_acceptance_template:
      typeof body.whatsapp_acceptance_template === 'string'
        ? body.whatsapp_acceptance_template
        : undefined,
    new_password:
      typeof body.new_password === 'string' ? body.new_password : undefined,
  });

  return NextResponse.json({ settings });
}
