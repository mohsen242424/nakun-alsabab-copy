'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpLeft,
  CheckCheck,
  Copy,
  Download,
  Edit3,
  FileText,
  Lock,
  LogOut,
  Plus,
  Settings,
  Trash2,
  Unlock,
} from 'lucide-react';
import { CATEGORY_LABELS, STATUS_LABELS } from '@/lib/constants';
import {
  buildTelegramAnnouncementText,
  buildWhatsAppAcceptanceMessage,
  formatArabicDate,
} from '@/lib/phone';
import type { IhsanRecord, RegistrationRecord, SiteSettings } from '@/lib/types';
import { ApplicantsTable } from './ApplicantsTable';
import { IhsanFormPanel } from './IhsanFormPanel';

interface AdminDashboardProps {
  initialIhsans: IhsanRecord[];
  initialSettings: SiteSettings;
  initialCompletedTotal: number;
}

const STATUS_BADGE_CLASS: Record<string, string> = {
  open: 'border-[var(--sprout)]/40 bg-[var(--sprout-tint)] text-[var(--sprout-deep)]',
  closed: 'border-[var(--vest)]/40 bg-[var(--vest-tint)] text-[var(--vest)]',
  completed: 'border-[var(--rule-strong)] bg-[var(--paper-soft)] text-[var(--ink-muted)]',
  draft: 'border-dashed border-[var(--rule-strong)] bg-white text-[var(--ink-subtle)]',
};

const TEMPLATE_CHIPS = [
  { key: '{{name}}', label: 'اسم المتطوع' },
  { key: '{{ihsan_number}}', label: 'رقم الإحسان' },
  { key: '{{title}}', label: 'عنوان الإحسان' },
  { key: '{{date}}', label: 'التاريخ' },
  { key: '{{gathering_time}}', label: 'وقت التجمع' },
  { key: '{{location_name}}', label: 'الموقع' },
  { key: '{{gathering_point_line}}', label: 'سطر نقطة التجمع' },
  { key: '{{maps_url}}', label: 'رابط الخريطة' },
  { key: '{{transport_note}}', label: 'المواصلات' },
];

export function AdminDashboard({
  initialIhsans,
  initialSettings,
  initialCompletedTotal,
}: AdminDashboardProps) {
  const router = useRouter();
  const [tab, setTab] = useState<'manage' | 'create' | 'settings'>('manage');

  const [ihsans, setIhsans] = useState<IhsanRecord[]>(initialIhsans);
  const [selectedId, setSelectedId] = useState<number | null>(
    initialIhsans[0]?.id ?? null
  );
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [loadingRegs, setLoadingRegs] = useState(false);
  const [editingIhsan, setEditingIhsan] = useState<IhsanRecord | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Settings state
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [baseCountInput, setBaseCountInput] = useState<number>(
    initialSettings.base_completed_ihsans
  );
  const [inquiryPhoneInput, setInquiryPhoneInput] = useState(
    initialSettings.inquiry_phone
  );
  const [waTemplateInput, setWaTemplateInput] = useState(
    initialSettings.whatsapp_acceptance_template
  );
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);

  const selectedIhsan =
    ihsans.find((i) => i.id === selectedId) ?? ihsans[0] ?? null;

  const completedDbCount = ihsans.filter((i) => i.status === 'completed').length;
  const liveTotalCompleted =
    settings.base_completed_ihsans + completedDbCount || initialCompletedTotal;

  const suggestedNumber =
    ihsans.length > 0
      ? Math.max(...ihsans.map((i) => i.ihsan_number)) + 1
      : 83;

  const loadIhsansList = useCallback(async () => {
    const res = await fetch('/api/admin/ihsans', { cache: 'no-store' });
    if (res.status === 401) {
      router.refresh();
      return;
    }
    if (res.ok) {
      const data = (await res.json()) as { ihsans: IhsanRecord[] };
      setIhsans(data.ihsans);
    }
  }, [router]);

  const loadSelectedDetails = useCallback(
    async (id: number | null) => {
      if (!id) {
        setRegistrations([]);
        return;
      }
      setLoadingRegs(true);
      try {
        const res = await fetch(`/api/admin/ihsans/${id}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          const data = (await res.json()) as {
            ihsan: IhsanRecord;
            registrations: RegistrationRecord[];
          };
          setRegistrations(data.registrations);
          setIhsans((prev) =>
            prev.map((item) => (item.id === data.ihsan.id ? data.ihsan : item))
          );
        }
      } finally {
        setLoadingRegs(false);
      }
    },
    []
  );

  useEffect(() => {
    if (selectedIhsan) {
      void loadSelectedDetails(selectedIhsan.id);
    }
  }, [selectedIhsan?.id, loadSelectedDetails]);

  async function refreshAll() {
    await loadIhsansList();
    if (selectedIhsan) {
      await loadSelectedDetails(selectedIhsan.id);
    }
  }

  async function handleToggleRegistration(ihsan: IhsanRecord) {
    const nextOpen = ihsan.status !== 'open';
    await fetch(`/api/admin/ihsans/${ihsan.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: nextOpen ? 'open' : 'closed',
        manual_closed: nextOpen ? 0 : 1,
      }),
    });
    await refreshAll();
  }

  async function handleMarkCompleted(ihsan: IhsanRecord) {
    if (
      !window.confirm(
        `اعتماد إحسان رقم ${ihsan.ihsan_number} كمُنجَز؟ سيزداد العداد العام في الصفحة الرئيسية تلقائياً.`
      )
    ) {
      return;
    }
    await fetch(`/api/admin/ihsans/${ihsan.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'completed', manual_closed: 1 }),
    });
    await refreshAll();
  }

  async function handleDeleteIhsan(ihsan: IhsanRecord) {
    if (
      !window.confirm(
        `هل تريد حذف إحسان رقم ${ihsan.ihsan_number} مع جميع طلبات المتطوعين المسجلين فيه؟`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/ihsans/${ihsan.id}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      const remaining = ihsans.filter((i) => i.id !== ihsan.id);
      setIhsans(remaining);
      setSelectedId(remaining[0]?.id ?? null);
      setRegistrations([]);
    }
  }

  async function handleCopyTelegram(ihsan: IhsanRecord) {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : '';
    const text = buildTelegramAnnouncementText(
      ihsan,
      `${origin}/register`,
      settings.inquiry_phone
    );
    await navigator.clipboard.writeText(text);
    setCopiedId(ihsan.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMsg(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base_completed_ihsans: Number(baseCountInput),
          inquiry_phone: inquiryPhoneInput,
          whatsapp_acceptance_template: waTemplateInput,
          new_password: newPasswordInput || undefined,
        }),
      });
      const data = (await res.json()) as {
        settings?: SiteSettings;
        error?: string;
      };
      if (!res.ok || !data.settings) {
        setSettingsMsg(data.error || 'تعذّر حفظ الإعدادات.');
        return;
      }
      setSettings(data.settings);
      setNewPasswordInput('');
      setSettingsMsg('تم حفظ الإعدادات وقالب الواتساب بنجاح.');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.refresh();
  }

  const sampleIhsanForWaPreview = selectedIhsan ?? {
    ihsan_number: 83,
    title: 'كسوة وألعاب ووجبة مع الأطفال الأيتام',
    event_date: new Date().toISOString().slice(0, 10),
    gathering_time: '03:00 مساءً',
    location_name: 'أڤينيو مول — الصويفية',
    gathering_point: 'داخل المول — عند مدينة الألعاب الطابق الثالث',
    maps_url: 'https://maps.app.goo.gl/M2dBr4F1NtKiwwYi6?g_st=ic',
    transport_note: 'غير مؤمنة — يرجى التوجه مباشرة إلى الموقع',
  };

  return (
    <div className="paper-canvas min-h-screen">
      {/* Admin Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--rule)] bg-[#F6F3EC]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/logo-mark.png"
              alt="نكون السبب"
              className="h-9 w-9 object-contain"
            />
            <div>
              <h1 className="text-sm font-bold text-[var(--ink)] sm:text-base">
                لوحة إدارة مبادرة نكون السبب
              </h1>
              <p className="text-[11px] tabular-nums text-[var(--ink-subtle)]">
                الرصيد المعروض على الموقع: {liveTotalCompleted} إحساناً مُنجَزاً
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 border border-[var(--rule-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
            >
              <span>عرض الموقع العام</span>
              <ArrowUpLeft className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 border border-[var(--rule-strong)] px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--vest)] hover:text-[var(--vest)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl gap-1 px-5 sm:px-8">
          <button
            type="button"
            onClick={() => {
              setTab('manage');
              setEditingIhsan(null);
            }}
            className={`border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
              tab === 'manage'
                ? 'border-[var(--ink)] text-[var(--ink)]'
                : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            الإحسانات والمتقدمون ({ihsans.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('create');
              setEditingIhsan(null);
            }}
            className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
              tab === 'create'
                ? 'border-[var(--sprout-deep)] text-[var(--sprout-deep)]'
                : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>نشر إعلان إحسان جديد</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('settings')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
              tab === 'settings'
                ? 'border-[var(--ink)] text-[var(--ink)]'
                : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            <span>الإعدادات وقالب الواتساب</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        {tab === 'create' && (
          <IhsanFormPanel
            mode="create"
            suggestedNumber={suggestedNumber}
            inquiryPhone={settings.inquiry_phone}
            onSaved={(created) => {
              setIhsans((prev) => [created, ...prev]);
              setSelectedId(created.id);
              setTab('manage');
            }}
          />
        )}

        {tab === 'manage' && editingIhsan && (
          <IhsanFormPanel
            mode="edit"
            initialData={editingIhsan}
            suggestedNumber={suggestedNumber}
            inquiryPhone={settings.inquiry_phone}
            onCancel={() => setEditingIhsan(null)}
            onSaved={(updated) => {
              setIhsans((prev) =>
                prev.map((i) => (i.id === updated.id ? updated : i))
              );
              setEditingIhsan(null);
              void loadSelectedDetails(updated.id);
            }}
          />
        )}

        {tab === 'manage' && !editingIhsan && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Sidebar list of Ihsans */}
            <aside className="space-y-3 lg:col-span-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold text-[var(--ink-muted)]">
                  قائمة الإحسانات على الموقع
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('create')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sprout-deep)] hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>إضافة جديد</span>
                </button>
              </div>

              {ihsans.length === 0 ? (
                <div className="border border-[var(--rule)] bg-[var(--surface)] p-6 text-center text-xs text-[var(--ink-subtle)]">
                  لا توجد إحسانات مضافة حالياً. اضغط على «نشر إعلان إحسان جديد».
                </div>
              ) : (
                <div className="divide-y divide-[var(--rule)] border border-[var(--rule-strong)] bg-[var(--surface)]">
                  {ihsans.map((item) => {
                    const isSelected = selectedIhsan?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className={`block w-full p-4 text-right transition-colors ${
                          isSelected
                            ? 'border-r-4 border-r-[var(--sprout)] bg-[var(--paper-soft)]/70'
                            : 'hover:bg-[var(--paper)]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-xl font-bold tabular-nums text-[var(--ink)]">
                            إحسان {item.ihsan_number}
                          </span>
                          <span
                            className={`border px-2 py-0.5 text-[10px] font-semibold ${
                              STATUS_BADGE_CLASS[item.status] || ''
                            }`}
                          >
                            {STATUS_LABELS[item.status]}
                          </span>
                        </div>
                        <div className="mt-1.5 line-clamp-1 text-xs font-semibold text-[var(--ink)]">
                          {item.title}
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[11px] tabular-nums text-[var(--ink-subtle)]">
                          <span>{item.event_date}</span>
                          <span>
                            {item.active_count} / {item.max_volunteers} متطوع
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>

            {/* Selected Ihsan Workspace */}
            <section className="space-y-6 lg:col-span-8">
              {selectedIhsan ? (
                <>
                  {/* Summary & Action Bar */}
                  <div className="border border-[var(--rule-strong)] bg-[var(--surface)] p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--rule)] pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-display text-3xl font-bold tabular-nums text-[var(--ink)]">
                            إحسان {selectedIhsan.ihsan_number}
                          </span>
                          <span
                            className={`border px-2.5 py-0.5 text-xs font-semibold ${
                              STATUS_BADGE_CLASS[selectedIhsan.status] || ''
                            }`}
                          >
                            {STATUS_LABELS[selectedIhsan.status]}
                          </span>
                          <span className="text-xs text-[var(--ink-subtle)]">
                            {CATEGORY_LABELS[selectedIhsan.category]}
                          </span>
                        </div>
                        <h2 className="mt-2 text-lg font-bold text-[var(--ink)]">
                          {selectedIhsan.title}
                        </h2>
                        <p className="mt-1 text-xs text-[var(--ink-muted)]">
                          {formatArabicDate(selectedIhsan.event_date)} ·{' '}
                          {selectedIhsan.gathering_time} ·{' '}
                          {selectedIhsan.location_name}
                        </p>
                      </div>

                      <div className="border border-[var(--rule)] bg-[var(--paper)] px-4 py-2.5 text-center">
                        <div className="font-display text-2xl font-bold tabular-nums text-[var(--ink)]">
                          {selectedIhsan.active_count} /{' '}
                          {selectedIhsan.max_volunteers}
                        </div>
                        <div className="text-[11px] text-[var(--ink-subtle)]">
                          مقبول: {selectedIhsan.approved_count} · بانتظار:{' '}
                          {selectedIhsan.pending_count}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingIhsan(selectedIhsan)}
                        className="inline-flex items-center gap-1.5 border border-[var(--rule-strong)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>تعديل التفاصيل</span>
                      </button>

                      {selectedIhsan.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => handleToggleRegistration(selectedIhsan)}
                          className="inline-flex items-center gap-1.5 border border-[var(--rule-strong)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
                        >
                          {selectedIhsan.status === 'open' ? (
                            <>
                              <Lock className="h-3.5 w-3.5 text-[var(--vest)]" />
                              <span>إغلاق التسجيل يدوياً</span>
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3.5 w-3.5 text-[var(--sprout-deep)]" />
                              <span>فتح التسجيل</span>
                            </>
                          )}
                        </button>
                      )}

                      {selectedIhsan.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => handleMarkCompleted(selectedIhsan)}
                          className="inline-flex items-center gap-1.5 border border-[var(--sprout)]/50 bg-[var(--sprout-tint)] px-3 py-1.5 text-xs font-semibold text-[var(--sprout-deep)] hover:border-[var(--sprout-deep)]"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          <span>اعتماد كمُنجَز (+1 للعداد)</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopyTelegram(selectedIhsan)}
                        className="inline-flex items-center gap-1.5 border border-[var(--rule-strong)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>
                          {copiedId === selectedIhsan.id
                            ? 'تم نسخ إعلان تلغرام'
                            : 'نسخ إعلان تلغرام جاهز'}
                        </span>
                      </button>

                      <Link
                        href={`/admin/ihsans/${selectedIhsan.id}/print`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-[#F6F3EC] hover:bg-[#323037]"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>كشف جاهز للطباعة (A4 / PDF)</span>
                      </Link>

                      <a
                        href={`/api/admin/ihsans/${selectedIhsan.id}/export`}
                        className="inline-flex items-center gap-1.5 border border-[var(--rule-strong)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>تنزيل كشف Excel</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => handleDeleteIhsan(selectedIhsan)}
                        className="inline-flex items-center gap-1.5 border border-[var(--rule)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--ink-subtle)] hover:border-[var(--vest)] hover:text-[var(--vest)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>حذف</span>
                      </button>
                    </div>
                  </div>

                  {/* Applicants Table */}
                  {loadingRegs ? (
                    <div className="border border-[var(--rule)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--ink-subtle)]">
                      جاري تحميل قائمة المتقدمين...
                    </div>
                  ) : (
                    <ApplicantsTable
                      ihsan={selectedIhsan}
                      registrations={registrations}
                      whatsappTemplate={settings.whatsapp_acceptance_template}
                      onRefresh={refreshAll}
                    />
                  )}
                </>
              ) : (
                <div className="border border-[var(--rule)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--ink-muted)]">
                  اختر إحساناً من القائمة لعرض المتقدمين وإدارتهم.
                </div>
              )}
            </section>
          </div>
        )}

        {tab === 'settings' && (
          <div className="grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveSettings}
              className="space-y-6 border border-[var(--rule-strong)] bg-[var(--surface)] p-6 sm:p-8 lg:col-span-7"
            >
              <div className="border-b border-[var(--rule)] pb-4">
                <h2 className="text-lg font-bold text-[var(--ink)]">
                  إعدادات المبادرة وقالب رسالة الواتساب
                </h2>
                <p className="mt-1 text-xs text-[var(--ink-subtle)]">
                  عدّل نص رسالة القبول الذي يُفتح جاهزاً عند الضغط على «قبول وإرسال
                  واتساب» لأي متطوع
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
                    الرصيد الأساسي للإحسانات المنجزة
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={baseCountInput}
                    onChange={(e) => setBaseCountInput(Number(e.target.value))}
                    className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-sm tabular-nums"
                  />
                  <p className="mt-1 text-[11px] text-[var(--ink-subtle)]">
                    يُضاف إليه عدد الإحسانات المعتمدة كمُنجَزة في الموقع (+
                    {completedDbCount})
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
                    رقم الواتساب للاستفسارات
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={inquiryPhoneInput}
                    onChange={(e) => setInquiryPhoneInput(e.target.value)}
                    className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-left text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[var(--ink)]">
                    قالب رسالة قبول المتطوع على الواتساب
                  </label>
                  <span className="text-[11px] text-[var(--ink-subtle)]">
                    اضغط لإدراج متغير:
                  </span>
                </div>

                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  {TEMPLATE_CHIPS.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() =>
                        setWaTemplateInput((prev) => `${prev} ${chip.key}`)
                      }
                      className="border border-[var(--rule-strong)] bg-[var(--paper)] px-2 py-1 text-[11px] font-medium text-[var(--ink)] hover:border-[var(--sprout)]"
                    >
                      + {chip.label}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={10}
                  value={waTemplateInput}
                  onChange={(e) => setWaTemplateInput(e.target.value)}
                  className="w-full border border-[var(--rule-strong)] bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
                  تغيير كلمة مرور الإدارة (اختياري)
                </label>
                <input
                  type="password"
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  placeholder="اتركه فارغاً للإبقاء على كلمة المرور الحالية"
                  className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-sm"
                />
              </div>

              {settingsMsg && (
                <div className="border border-[var(--sprout)]/45 bg-[var(--sprout-tint)] px-3.5 py-2.5 text-xs font-medium text-[var(--sprout-deep)]">
                  {settingsMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={savingSettings}
                className="border border-[var(--ink)] bg-[var(--ink)] px-6 py-2.5 text-sm font-semibold text-[#F6F3EC] hover:bg-[#323037] disabled:opacity-60"
              >
                {savingSettings ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
              </button>
            </form>

            {/* Live WhatsApp Message Preview */}
            <div className="border border-[var(--rule-strong)] bg-[var(--paper-soft)]/80 p-6 lg:col-span-5">
              <h3 className="border-b border-[var(--rule)] pb-3 text-sm font-bold text-[var(--ink)]">
                معاينة حية لرسالة الواتساب عند القبول
              </h3>
              <div className="mt-4 border border-[var(--sprout)]/35 bg-white p-4">
                <pre className="whitespace-pre-wrap font-sans-ar text-xs leading-relaxed text-[var(--ink)]">
                  {buildWhatsAppAcceptanceMessage(
                    waTemplateInput,
                    'ليان أحمد العمري',
                    sampleIhsanForWaPreview
                  )}
                </pre>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
