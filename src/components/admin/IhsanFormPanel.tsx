'use client';

import { useState } from 'react';
import { CATEGORY_LABELS, IHSAN_PRESETS, STATUS_LABELS } from '@/lib/constants';
import { buildTelegramAnnouncementText } from '@/lib/phone';
import type { IhsanCategory, IhsanRecord, IhsanStatus } from '@/lib/types';

interface IhsanFormPanelProps {
  mode: 'create' | 'edit';
  initialData?: IhsanRecord | null;
  suggestedNumber: number;
  inquiryPhone: string;
  onSaved: (ihsan: IhsanRecord) => void;
  onCancel?: () => void;
}

function getDefaultFutureDate(): string {
  const d = new Date(Date.now() + 7 * 86400000);
  return d.toISOString().slice(0, 10);
}

export function IhsanFormPanel({
  mode,
  initialData,
  suggestedNumber,
  inquiryPhone,
  onSaved,
  onCancel,
}: IhsanFormPanelProps) {
  const [ihsanNumber, setIhsanNumber] = useState<number>(
    initialData?.ihsan_number ?? suggestedNumber
  );
  const [title, setTitle] = useState(
    initialData?.title ?? IHSAN_PRESETS[0].title
  );
  const [category, setCategory] = useState<IhsanCategory>(
    initialData?.category ?? IHSAN_PRESETS[0].category
  );
  const [description, setDescription] = useState(
    initialData?.description ?? IHSAN_PRESETS[0].description
  );
  const [eventDate, setEventDate] = useState(
    initialData?.event_date ?? getDefaultFutureDate()
  );
  const [gatheringTime, setGatheringTime] = useState(
    initialData?.gathering_time ?? '03:00 مساءً'
  );
  const [endTime, setEndTime] = useState(initialData?.end_time ?? '');
  const [locationName, setLocationName] = useState(
    initialData?.location_name ?? IHSAN_PRESETS[0].location_name
  );
  const [gatheringPoint, setGatheringPoint] = useState(
    initialData?.gathering_point ?? IHSAN_PRESETS[0].gathering_point
  );
  const [mapsUrl, setMapsUrl] = useState(initialData?.maps_url ?? '');
  const [transportNote, setTransportNote] = useState(
    initialData?.transport_note ?? IHSAN_PRESETS[0].transport_note
  );
  const [mealNote, setMealNote] = useState(
    initialData?.meal_note ?? IHSAN_PRESETS[0].meal_note
  );
  const [maxVolunteers, setMaxVolunteers] = useState<number>(
    initialData?.max_volunteers ?? 20
  );
  const [status, setStatus] = useState<IhsanStatus>(
    initialData?.status ?? 'open'
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedPreview, setCopiedPreview] = useState(false);

  function applyPreset(presetId: string) {
    const p = IHSAN_PRESETS.find((item) => item.id === presetId);
    if (!p) return;
    setCategory(p.category);
    setTitle(p.title);
    setDescription(p.description);
    setLocationName(p.location_name);
    setGatheringPoint(p.gathering_point);
    setTransportNote(p.transport_note);
    setMealNote(p.meal_note);
    setMaxVolunteers(p.max_volunteers);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const payload = {
      ihsan_number: Number(ihsanNumber),
      title,
      category,
      description,
      event_date: eventDate,
      gathering_time: gatheringTime,
      end_time: endTime || null,
      location_name: locationName,
      gathering_point: gatheringPoint || null,
      maps_url: mapsUrl || null,
      transport_note: transportNote,
      meal_note: mealNote || null,
      max_volunteers: Number(maxVolunteers),
      status,
    };

    try {
      const url =
        mode === 'edit' && initialData
          ? `/api/admin/ihsans/${initialData.id}`
          : '/api/admin/ihsans';
      const method = mode === 'edit' ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { ihsan?: IhsanRecord; error?: string };
      if (!res.ok || !data.ihsan) {
        setError(data.error || 'تعذّر حفظ الإحسان.');
        return;
      }
      onSaved(data.ihsan);
    } catch {
      setError('حدث خلل في الاتصال أثناء الحفظ.');
    } finally {
      setSaving(false);
    }
  }

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://nakun-alsabab.jo';

  const telegramPreview = buildTelegramAnnouncementText(
    {
      ihsan_number: ihsanNumber,
      title,
      description,
      event_date: eventDate,
      gathering_time: gatheringTime,
      location_name: locationName,
      gathering_point: gatheringPoint || null,
      maps_url: mapsUrl || null,
      transport_note: transportNote,
      meal_note: mealNote || null,
      max_volunteers: maxVolunteers,
    },
    `${origin}/register`,
    inquiryPhone
  );

  async function copyPreview() {
    await navigator.clipboard.writeText(telegramPreview);
    setCopiedPreview(true);
    setTimeout(() => setCopiedPreview(false), 2000);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Main Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-6 border border-[var(--rule-strong)] bg-[var(--surface)] p-6 sm:p-7 lg:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--ink)]">
              {mode === 'edit'
                ? `تعديل إعلان إحسان رقم ${initialData?.ihsan_number}`
                : 'نشر إعلان إحسان جديد'}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-subtle)]">
              عبّئ التفاصيل ليظهر الإعلان فوراً على الصفحة الرئيسية ويبدأ استقبال
              الطلبات
            </p>
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="border border-[var(--rule-strong)] px-3 py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              إلغاء
            </button>
          )}
        </div>

        {/* One-click templates */}
        {mode === 'create' && (
          <div>
            <span className="mb-2 block text-xs font-semibold text-[var(--ink-muted)]">
              قوالب سريعة لتعبئة الإعلان بضغطة واحدة:
            </span>
            <div className="flex flex-wrap gap-2">
              {IHSAN_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className="border border-[var(--rule-strong)] bg-[var(--paper)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--sprout)] hover:bg-[var(--sprout-tint)]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
              رقم الإحسان
            </label>
            <input
              type="number"
              min={1}
              required
              value={ihsanNumber}
              onChange={(e) => setIhsanNumber(Number(e.target.value))}
              className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-sm tabular-nums text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
              نوع / مسار الإحسان
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as IhsanCategory)}
              className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
            >
              {(Object.keys(CATEGORY_LABELS) as IhsanCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
              عدد المتطوعين المطلوب
            </label>
            <input
              type="number"
              min={1}
              max={200}
              required
              value={maxVolunteers}
              onChange={(e) => setMaxVolunteers(Number(e.target.value))}
              className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-sm tabular-nums text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
            عنوان الإحسان
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: كسوة وألعاب ووجبة مع الأطفال الأيتام"
            className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
            تفاصيل الإعلان والنشاط
          </label>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-sm leading-relaxed text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
              التاريخ
            </label>
            <input
              type="date"
              required
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-sm tabular-nums text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
              وقت التجمع
            </label>
            <input
              type="text"
              required
              value={gatheringTime}
              onChange={(e) => setGatheringTime(e.target.value)}
              placeholder="مثال: 3:00 مساءً"
              className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
              وقت الانتهاء (اختياري)
            </label>
            <input
              type="text"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              placeholder="مثال: 6:00 مساءً"
              className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
              الموقع
            </label>
            <input
              type="text"
              required
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              placeholder="مثال: أڤينيو مول — الصويفية"
              className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
              نقطة التجمع داخل الموقع (اختياري)
            </label>
            <input
              type="text"
              value={gatheringPoint}
              onChange={(e) => setGatheringPoint(e.target.value)}
              placeholder="مثال: عند مدينة الألعاب الطابق الثالث"
              className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
            رابط خرائط جوجل (Google Maps)
          </label>
          <input
            type="url"
            dir="ltr"
            value={mapsUrl}
            onChange={(e) => setMapsUrl(e.target.value)}
            placeholder="https://maps.app.goo.gl/..."
            className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-left text-sm text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
              حالة المواصلات
            </label>
            <input
              type="text"
              required
              value={transportNote}
              onChange={(e) => setTransportNote(e.target.value)}
              className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
              حالة الإحسان
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as IhsanStatus)}
              className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
            >
              {(Object.keys(STATUS_LABELS) as IhsanStatus[]).map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--ink)]">
            ملاحظة الوجبة / الفيست البرتقالي (اختياري)
          </label>
          <input
            type="text"
            value={mealNote}
            onChange={(e) => setMealNote(e.target.value)}
            className="w-full border border-[var(--rule-strong)] bg-white px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
          />
        </div>

        {error && (
          <div className="border border-[var(--vest)]/45 bg-[var(--vest-tint)] px-3.5 py-2.5 text-xs font-medium text-[var(--vest)]">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 border-t border-[var(--rule)] pt-4">
          <button
            type="submit"
            disabled={saving}
            className="border border-[var(--ink)] bg-[var(--ink)] px-6 py-2.5 text-sm font-semibold text-[#F6F3EC] transition-colors hover:bg-[#323037] disabled:opacity-60"
          >
            {saving
              ? 'جاري الحفظ...'
              : mode === 'edit'
              ? 'حفظ التعديلات'
              : 'نشر الإحسان على الموقع'}
          </button>
        </div>
      </form>

      {/* Live Announcement Copy Preview */}
      <div className="border border-[var(--rule-strong)] bg-[var(--paper-soft)]/70 p-6 lg:col-span-5">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--rule)] pb-3">
          <div>
            <h3 className="text-sm font-bold text-[var(--ink)]">
              معاينة نص الإعلان الجاهز للنشر
            </h3>
            <p className="text-[11px] text-[var(--ink-subtle)]">
              انسخه مباشرة إلى قناة تلغرام أو إنستغرام بعد النشر
            </p>
          </div>
          <button
            type="button"
            onClick={copyPreview}
            className="border border-[var(--rule-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)]"
          >
            {copiedPreview ? 'تم النسخ' : 'نسخ النص'}
          </button>
        </div>
        <pre className="mt-4 whitespace-pre-wrap font-sans-ar text-xs leading-relaxed text-[var(--ink)]">
          {telegramPreview}
        </pre>
      </div>
    </div>
  );
}
