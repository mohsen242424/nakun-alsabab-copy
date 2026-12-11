'use client';

import Link from 'next/link';
import { Download, Printer } from 'lucide-react';

interface PrintToolbarProps {
  ihsanId: number;
  currentFilter: string;
}

export function PrintToolbar({ ihsanId, currentFilter }: PrintToolbarProps) {
  return (
    <div className="print:hidden border-b border-[var(--rule-strong)] bg-[var(--paper-soft)] px-6 py-4">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--ink-muted)]">
            نطاق الكشف:
          </span>
          {(
            [
              ['approved', 'المقبولين فقط'],
              ['active', 'المقبولين + بانتظار المراجعة'],
              ['all', 'جميع الطلبات'],
            ] as const
          ).map(([key, label]) => (
            <Link
              key={key}
              href={`/admin/ihsans/${ihsanId}/print?filter=${key}`}
              className={`px-3 py-1.5 text-xs font-medium ${
                currentFilter === key
                  ? 'bg-[var(--ink)] text-[#F6F3EC]'
                  : 'border border-[var(--rule-strong)] bg-white text-[var(--ink)]'
              }`}
            >
              {label}
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 border border-[var(--ink)] bg-[var(--ink)] px-4 py-2 text-xs font-semibold text-[#F6F3EC] hover:bg-[#323037]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>طباعة / حفظ كـ PDF</span>
          </button>

          <a
            href={`/api/admin/ihsans/${ihsanId}/export?filter=${currentFilter}`}
            className="inline-flex items-center gap-1.5 border border-[var(--rule-strong)] bg-white px-3.5 py-2 text-xs font-medium text-[var(--ink)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>تنزيل Excel</span>
          </a>

          <Link
            href="/admin"
            className="border border-[var(--rule-strong)] bg-white px-3.5 py-2 text-xs font-medium text-[var(--ink-muted)]"
          >
            العودة للإدارة
          </Link>
        </div>
      </div>
    </div>
  );
}
