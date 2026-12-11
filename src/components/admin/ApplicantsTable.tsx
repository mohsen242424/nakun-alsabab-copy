'use client';

import { useState } from 'react';
import {
  Check,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { buildWhatsAppAcceptanceUrl, formatPhoneDisplay } from '@/lib/phone';
import type {
  IhsanRecord,
  RegistrationRecord,
  RegistrationStatus,
} from '@/lib/types';

interface ApplicantsTableProps {
  ihsan: IhsanRecord;
  registrations: RegistrationRecord[];
  whatsappTemplate: string;
  onRefresh: () => Promise<void>;
}

const REG_STATUS_BADGE: Record<
  RegistrationStatus,
  { label: string; classes: string }
> = {
  approved: {
    label: 'مقبول',
    classes: 'border-[var(--sprout)]/40 bg-[var(--sprout-tint)] text-[var(--sprout-deep)]',
  },
  pending: {
    label: 'بانتظار المراجعة',
    classes: 'border-[var(--rule-strong)] bg-[var(--paper-soft)] text-[var(--ink)]',
  },
  rejected: {
    label: 'معتذر / غير مقبول',
    classes: 'border-[var(--vest)]/40 bg-[var(--vest-tint)] text-[var(--vest)]',
  },
};

export function ApplicantsTable({
  ihsan,
  registrations,
  whatsappTemplate,
  onRefresh,
}: ApplicantsTableProps) {
  const [filter, setFilter] = useState<'all' | RegistrationStatus>('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  // Manual volunteer add
  const [showAdd, setShowAdd] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualErr, setManualErr] = useState<string | null>(null);
  const [addingManual, setAddingManual] = useState(false);

  const filtered = registrations.filter((reg) => {
    if (filter !== 'all' && reg.status !== filter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        reg.full_name.toLowerCase().includes(q) ||
        reg.phone_raw.includes(q) ||
        reg.phone_normalized.includes(q)
      );
    }
    return true;
  });

  async function handleApproveAndWhatsApp(reg: RegistrationRecord) {
    setBusyId(reg.id);
    // Open WhatsApp deep link synchronously from click handler so browser doesn't block popup
    const waUrl = buildWhatsAppAcceptanceUrl(whatsappTemplate, reg, ihsan);
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    try {
      await fetch(`/api/admin/registrations/${reg.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'approved', markWhatsappSent: true }),
      });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleStatusChange(regId: number, status: RegistrationStatus) {
    setBusyId(regId);
    try {
      await fetch(`/api/admin/registrations/${regId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(regId: number, name: string) {
    if (!window.confirm(`هل تريد حذف طلب المتطوع "${name}" نهائياً؟`)) return;
    setBusyId(regId);
    try {
      await fetch(`/api/admin/registrations/${regId}`, { method: 'DELETE' });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleManualAdd(e: React.FormEvent) {
    e.preventDefault();
    setManualErr(null);
    setAddingManual(true);
    try {
      const res = await fetch(`/api/admin/ihsans/${ihsan.id}/registrations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: manualName,
          phone: manualPhone,
          status: 'approved',
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setManualErr(data.error || 'تعذرت الإضافة.');
        return;
      }
      setManualName('');
      setManualPhone('');
      setShowAdd(false);
      await onRefresh();
    } finally {
      setAddingManual(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar: Filters + Search + Manual Add */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', `الكل (${registrations.length})`],
              ['pending', `بانتظار المراجعة (${ihsan.pending_count})`],
              ['approved', `مقبول (${ihsan.approved_count})`],
              ['rejected', `معتذر (${ihsan.rejected_count})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === key
                  ? 'bg-[var(--ink)] text-[#F6F3EC]'
                  : 'border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-[var(--ink-subtle)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث بالاسم أو الهاتف..."
              className="border border-[var(--rule-strong)] bg-white py-1.5 pl-3 pr-8 text-xs text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 border border-[var(--rule-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>إضافة متطوع يدوياً</span>
          </button>
        </div>
      </div>

      {/* Inline manual volunteer form */}
      {showAdd && (
        <form
          onSubmit={handleManualAdd}
          className="flex flex-wrap items-end gap-3 border border-[var(--rule-strong)] bg-[var(--paper-soft)]/70 p-4"
        >
          <div className="min-w-[180px] flex-1">
            <label className="mb-1 block text-[11px] font-semibold text-[var(--ink)]">
              الاسم الكامل
            </label>
            <input
              type="text"
              required
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="اسم المتطوع"
              className="w-full border border-[var(--rule-strong)] bg-white px-3 py-1.5 text-xs"
            />
          </div>
          <div className="min-w-[160px] flex-1">
            <label className="mb-1 block text-[11px] font-semibold text-[var(--ink)]">
              رقم الهاتف
            </label>
            <input
              type="tel"
              dir="ltr"
              required
              value={manualPhone}
              onChange={(e) => setManualPhone(e.target.value)}
              placeholder="0790000000"
              className="w-full border border-[var(--rule-strong)] bg-white px-3 py-1.5 text-left text-xs tabular-nums"
            />
          </div>
          <button
            type="submit"
            disabled={addingManual}
            className="border border-[var(--ink)] bg-[var(--ink)] px-4 py-1.5 text-xs font-semibold text-[#F6F3EC]"
          >
            {addingManual ? 'جاري الإضافة...' : 'إضافة كمقبول'}
          </button>
          {manualErr && (
            <p className="w-full text-xs font-medium text-[var(--vest)]">
              {manualErr}
            </p>
          )}
        </form>
      )}

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="border border-[var(--rule)] bg-[var(--paper-soft)]/40 py-10 text-center text-xs text-[var(--ink-subtle)]">
          لا توجد طلبات مطابقة للعرض حالياً.
        </div>
      ) : (
        <div className="overflow-x-auto border border-[var(--rule-strong)] bg-[var(--surface)]">
          <table className="w-full min-w-[740px] border-collapse text-right text-xs">
            <thead>
              <tr className="border-b border-[var(--rule-strong)] bg-[var(--paper-soft)]/80 text-[11px] font-semibold text-[var(--ink-muted)]">
                <th className="px-3.5 py-3">#</th>
                <th className="px-3.5 py-3">الاسم الكامل</th>
                <th className="px-3.5 py-3">رقم الهاتف</th>
                <th className="px-3.5 py-3">الحالة</th>
                <th className="px-3.5 py-3">الواتساب</th>
                <th className="px-3.5 py-3">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rule)]">
              {filtered.map((reg, index) => {
                const badge = REG_STATUS_BADGE[reg.status];
                const isBusy = busyId === reg.id;
                const priorCount = reg.prior_approved_count ?? 0;

                return (
                  <tr
                    key={reg.id}
                    className="transition-colors hover:bg-[var(--paper)]/50"
                  >
                    <td className="px-3.5 py-3 tabular-nums text-[var(--ink-subtle)]">
                      {index + 1}
                    </td>

                    <td className="px-3.5 py-3">
                      <div className="font-semibold text-[var(--ink)]">
                        {reg.full_name}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[10px]">
                        {priorCount === 0 ? (
                          <span className="border border-[var(--sprout)]/35 bg-[var(--sprout-tint)] px-1.5 py-0.5 font-medium text-[var(--sprout-deep)]">
                            متطوع جديد
                          </span>
                        ) : (
                          <span className="border border-[var(--rule)] bg-[var(--paper-soft)] px-1.5 py-0.5 text-[var(--ink-muted)]">
                            شارك سابقاً ({priorCount})
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-3.5 py-3">
                      <span
                        dir="ltr"
                        className="inline-block font-medium tabular-nums text-[var(--ink)]"
                      >
                        {formatPhoneDisplay(reg.phone_normalized)}
                      </span>
                    </td>

                    <td className="px-3.5 py-3">
                      <span
                        className={`inline-block border px-2 py-0.5 text-[11px] font-medium ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                    </td>

                    <td className="px-3.5 py-3 text-[11px]">
                      {reg.whatsapp_sent_at ? (
                        <span className="inline-flex items-center gap-1 font-medium text-[var(--sprout-deep)]">
                          <Check className="h-3.5 w-3.5" />
                          <span>تم الإرسال</span>
                        </span>
                      ) : (
                        <span className="text-[var(--ink-subtle)]">لم يُرسل بعد</span>
                      )}
                    </td>

                    <td className="px-3.5 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {/* Primary Hero Action: Approve & Open WhatsApp Pre-filled */}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleApproveAndWhatsApp(reg)}
                          className="inline-flex items-center gap-1.5 border border-[#1E6F38] bg-[#1E6F38] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#17582C] disabled:opacity-50"
                          title="اعتماد القبول وفتح رسالة واتساب جاهزة باسم المتطوع"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>
                            {reg.whatsapp_sent_at
                              ? 'إعادة إرسال واتساب'
                              : 'قبول وإرسال واتساب'}
                          </span>
                        </button>

                        {reg.status !== 'approved' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(reg.id, 'approved')}
                            className="border border-[var(--rule-strong)] bg-white px-2 py-1.5 text-[11px] font-medium text-[var(--ink)] hover:border-[var(--ink)]"
                            title="قبول بدون فتح واتساب"
                          >
                            قبول
                          </button>
                        )}

                        {reg.status !== 'rejected' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusChange(reg.id, 'rejected')}
                            className="border border-[var(--rule)] bg-white p-1.5 text-[var(--ink-muted)] hover:border-[var(--vest)] hover:text-[var(--vest)]"
                            title="رفض / اعتذار"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(reg.id, reg.full_name)}
                          className="border border-[var(--rule)] bg-white p-1.5 text-[var(--ink-subtle)] hover:border-[var(--vest)] hover:text-[var(--vest)]"
                          title="حذف الطلب"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
