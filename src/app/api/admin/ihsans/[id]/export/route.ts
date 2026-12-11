import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { getIhsanWithRegistrations } from '@/lib/db';
import { formatPhoneDisplay } from '@/lib/phone';

export const dynamic = 'force-dynamic';

function csvCell(val: unknown): string {
  const s = String(val ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

const REG_STATUS_AR: Record<string, string> = {
  approved: 'مقبول',
  pending: 'بانتظار المراجعة',
  rejected: 'غير مقبول / معتذر',
};

export async function GET(
  request: Request,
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

  const { searchParams } = new URL(request.url);
  const filter = searchParams.get('filter') || 'all';

  const rows = data.registrations.filter((r) => {
    if (filter === 'approved') return r.status === 'approved';
    if (filter === 'active') return r.status === 'approved' || r.status === 'pending';
    return true;
  });

  const headers = [
    'الرقم',
    'الاسم الكامل',
    'رقم الهاتف',
    'الحالة',
    'تم إرسال واتساب',
    'مشاركات سابقة',
    'تاريخ التقديم',
    'ملاحظات',
  ];

  const lines: string[] = [headers.map(csvCell).join(',')];

  rows.forEach((r, idx) => {
    lines.push(
      [
        idx + 1,
        r.full_name,
        formatPhoneDisplay(r.phone_normalized),
        REG_STATUS_AR[r.status] || r.status,
        r.whatsapp_sent_at ? 'نعم' : 'لا',
        r.prior_approved_count ?? 0,
        r.created_at,
        r.admin_note || '',
      ]
        .map(csvCell)
        .join(',')
    );
  });

  // UTF-8 BOM ensures Excel opens Arabic seamlessly
  const csv = '\uFEFF' + lines.join('\r\n');
  const filename = `ihsan-${data.ihsan.ihsan_number}-volunteers.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
