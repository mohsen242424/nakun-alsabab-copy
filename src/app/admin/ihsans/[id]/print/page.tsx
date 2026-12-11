import { notFound, redirect } from 'next/navigation';
import { isAdminAuthenticated } from '@/lib/auth';
import { getIhsanWithRegistrations } from '@/lib/db';
import { formatArabicDate, formatPhoneDisplay } from '@/lib/phone';
import { PrintToolbar } from '@/components/admin/PrintToolbar';

export const dynamic = 'force-dynamic';

const REG_STATUS_AR: Record<string, string> = {
  approved: 'مقبول',
  pending: 'بانتظار المراجعة',
  rejected: 'معتذر / غير مقبول',
};

export default async function PrintIhsanRosterPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ filter?: string }>;
}) {
  if (!(await isAdminAuthenticated())) {
    redirect('/admin');
  }

  const { id } = await params;
  const { filter: rawFilter } = await searchParams;
  const filter =
    rawFilter === 'approved' || rawFilter === 'all' ? rawFilter : 'active';

  const data = await getIhsanWithRegistrations(Number(id));
  if (!data) {
    notFound();
  }

  const rows = data.registrations.filter((r) => {
    if (filter === 'approved') return r.status === 'approved';
    if (filter === 'active') return r.status === 'approved' || r.status === 'pending';
    return true;
  });

  const printedAt = new Intl.DateTimeFormat('ar-JO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date());

  return (
    <div className="min-h-screen bg-[#ECE8DF] print:bg-white">
      <PrintToolbar ihsanId={data.ihsan.id} currentFilter={filter} />

      <div className="mx-auto my-8 max-w-4xl px-4 print:my-0 print:px-0">
        <div className="print-sheet border border-[var(--rule-strong)] bg-white p-8 shadow-sm sm:p-10">
          {/* Masthead */}
          <header className="flex items-center justify-between gap-6 border-b-2 border-[#211F24] pb-5">
            <div>
              <p className="text-xs font-semibold text-[#4A750A]">
                مبادرة نكون السبب التطوعية
              </p>
              <h1 className="mt-1 font-display text-3xl font-bold text-[#211F24]">
                كشف أسماء وحضور المتطوعين — إحسان رقم{' '}
                <span className="tabular-nums">{data.ihsan.ihsan_number}</span>
              </h1>
              <p className="mt-1 text-sm font-medium text-[#444]">
                {data.ihsan.title}
              </p>
            </div>
            <img
              src="/logo.png"
              alt="شعار مبادرة نكون السبب"
              className="h-20 w-auto object-contain"
            />
          </header>

          {/* Event Metadata Strip */}
          <div className="mt-4 grid grid-cols-2 gap-3 border-b border-[#D6D2C9] pb-4 text-xs sm:grid-cols-4">
            <div>
              <span className="block text-[#777]">التاريخ</span>
              <strong className="text-[#211F24]">
                {formatArabicDate(data.ihsan.event_date)}
              </strong>
            </div>
            <div>
              <span className="block text-[#777]">وقت التجمع</span>
              <strong className="text-[#211F24]">
                {data.ihsan.gathering_time}
              </strong>
            </div>
            <div>
              <span className="block text-[#777]">الموقع</span>
              <strong className="text-[#211F24]">
                {data.ihsan.location_name}
              </strong>
            </div>
            <div>
              <span className="block text-[#777]">العدد في الكشف</span>
              <strong className="tabular-nums text-[#211F24]">
                {rows.length} من أصل {data.ihsan.max_volunteers} متطوعاً
              </strong>
            </div>
          </div>

          {/* Attendance Table */}
          <div className="mt-6">
            {rows.length === 0 ? (
              <p className="border border-[#D6D2C9] py-8 text-center text-sm text-[#666]">
                لا توجد أسماء ضمن هذا الفلتر حالياً.
              </p>
            ) : (
              <table className="w-full border-collapse text-right text-xs sm:text-[13px]">
                <thead>
                  <tr className="bg-[#F6F3EC] text-[#211F24]">
                    <th className="w-10 border border-[#211F24]/30 px-2.5 py-2.5 text-center">
                      #
                    </th>
                    <th className="border border-[#211F24]/30 px-3 py-2.5">
                      الاسم الكامل
                    </th>
                    <th className="w-40 border border-[#211F24]/30 px-3 py-2.5">
                      رقم الهاتف
                    </th>
                    <th className="w-28 border border-[#211F24]/30 px-2.5 py-2.5 text-center">
                      الحالة
                    </th>
                    <th className="w-16 border border-[#211F24]/30 px-2 py-2.5 text-center">
                      الحضور
                    </th>
                    <th className="w-32 border border-[#211F24]/30 px-3 py-2.5">
                      ملاحظات
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={row.id} className="break-inside-avoid">
                      <td className="border border-[#211F24]/25 px-2.5 py-2.5 text-center tabular-nums">
                        {index + 1}
                      </td>
                      <td className="border border-[#211F24]/25 px-3 py-2.5 font-semibold text-[#211F24]">
                        {row.full_name}
                      </td>
                      <td className="border border-[#211F24]/25 px-3 py-2.5">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {formatPhoneDisplay(row.phone_normalized)}
                        </span>
                      </td>
                      <td className="border border-[#211F24]/25 px-2.5 py-2.5 text-center text-[11px]">
                        {REG_STATUS_AR[row.status] || row.status}
                      </td>
                      <td className="border border-[#211F24]/25 px-2 py-2.5 text-center text-base leading-none">
                        ☐
                      </td>
                      <td className="border border-[#211F24]/25 px-3 py-2.5 text-[11px] text-[#555]">
                        {row.admin_note || ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <footer className="mt-8 flex items-center justify-between border-t border-[#D6D2C9] pt-4 text-[11px] text-[#666]">
            <span>مبادرة نكون السبب — «وللخيرات اللهم استعملنا»</span>
            <span>تاريخ استخراج الكشف: {printedAt}</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
