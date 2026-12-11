'use client';

import { useState } from 'react';
import {
  ArrowUpLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  Navigation,
  ShieldAlert,
} from 'lucide-react';
import { CATEGORY_LABELS, INSTAGRAM_URL, YOUTUBE_URL } from '@/lib/constants';
import { formatArabicDate } from '@/lib/phone';
import type { IhsanRecord } from '@/lib/types';
import { SeatDotsMatrix } from './SeatDotsMatrix';
import { BrandSpark } from './BrandSpark';

interface IhsanDispatchCardProps {
  initialIhsans: IhsanRecord[];
  inquiryPhone: string;
}

interface SubmittedReceipt {
  ihsanNumber: number;
  ihsanTitle: string;
  fullName: string;
  eventDate: string;
  gatheringTime: string;
  locationName: string;
  gatheringPoint: string | null;
  mapsUrl: string | null;
}

export function IhsanDispatchCard({
  initialIhsans,
  inquiryPhone,
}: IhsanDispatchCardProps) {
  const [ihsans, setIhsans] = useState<IhsanRecord[]>(initialIhsans);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);

  const activeIhsan = ihsans[selectedIdx] ?? ihsans[0] ?? null;

  async function refreshFromServer() {
    try {
      const res = await fetch('/api/public/overview', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { openOrLatestIhsans?: IhsanRecord[] };
        if (Array.isArray(data.openOrLatestIhsans) && data.openOrLatestIhsans.length > 0) {
          setIhsans(data.openOrLatestIhsans);
        }
      }
    } catch {
      // keep existing state
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeIhsan) return;

    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/ihsans/${activeIhsan.id}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, phone }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        code?: string;
        ihsan?: IhsanRecord;
        registration?: { full_name: string };
      };

      if (!res.ok) {
        setErrorMsg(data.error || 'تعذّر إرسال الطلب، يرجى المحاولة مرة أخرى.');
        if (data.code === 'FULL' || data.code === 'CLOSED') {
          await refreshFromServer();
        }
        return;
      }

      if (data.ihsan) {
        setIhsans((prev) =>
          prev.map((item) => (item.id === data.ihsan!.id ? data.ihsan! : item))
        );
      }

      setReceipt({
        ihsanNumber: activeIhsan.ihsan_number,
        ihsanTitle: activeIhsan.title,
        fullName: data.registration?.full_name || fullName.trim(),
        eventDate: activeIhsan.event_date,
        gatheringTime: activeIhsan.gathering_time,
        locationName: activeIhsan.location_name,
        gatheringPoint: activeIhsan.gathering_point,
        mapsUrl: activeIhsan.maps_url,
      });
      setFullName('');
      setPhone('');
    } catch {
      setErrorMsg('حدث خلل في الاتصال بالشبكة، يرجى المحاولة مجدداً.');
    } finally {
      setSubmitting(false);
    }
  }

  // Empty state: no open or recently closed Ihsan
  if (!activeIhsan) {
    return (
      <div
        id="register-ticket"
        className="border border-[var(--rule-strong)] bg-[var(--surface)] p-7 sm:p-9"
      >
        <div className="flex items-center justify-between border-b border-[var(--rule)] pb-4">
          <span className="text-xs font-semibold tracking-wide text-[var(--ink-muted)]">
            بطاقة التسجيل الميداني
          </span>
          <span className="border border-[var(--rule)] px-2.5 py-0.5 text-[11px] text-[var(--ink-subtle)]">
            قريباً
          </span>
        </div>

        <div className="py-8">
          <h2 className="font-display text-3xl font-bold text-[var(--ink)]">
            نُرتّب لإحساننا القادم بإذن الله
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
            لا يوجد إحسان مفتوح للتسجيل في هذه اللحظة. فور الإعلان عن الإحسان القادم،
            ستظهر بطاقة التسجيل هنا مباشرة وبإمكانكم التقديم بالاسم ورقم الهاتف بدون
            حاجة لحساب.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-[var(--ink)] bg-[var(--ink)] px-4 py-2.5 text-xs font-medium text-[#F6F3EC] transition-colors hover:bg-[#323037]"
            >
              <span>تابع إعلاناتنا على إنستغرام</span>
              <ArrowUpLeft className="h-3.5 w-3.5" />
            </a>
            <a
              href={YOUTUBE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-[var(--rule-strong)] px-4 py-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
            >
              <span>شاهد الإحسانات على يوتيوب</span>
              <ArrowUpLeft className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  const isClosed =
    activeIhsan.is_full ||
    activeIhsan.status === 'closed' ||
    activeIhsan.manual_closed === 1;

  return (
    <div
      id="register-ticket"
      className={`relative border border-[var(--rule-strong)] border-t-2 bg-[var(--surface)] ${
        isClosed ? 'border-t-[var(--vest)]' : 'border-t-[var(--sprout)]'
      }`}
    >
      {/* Top architectural bar + multi-event switcher if >1 open */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] bg-[var(--paper-soft)]/60 px-6 py-3.5">
        <div className="flex items-center gap-2.5">
          <BrandSpark
            className={`h-3.5 w-3.5 ${
              isClosed ? 'text-[var(--vest)]' : 'text-[var(--sprout)]'
            }`}
          />
          <span className="text-xs font-semibold text-[var(--ink)]">
            {isClosed ? 'بطاقة إحسان · اكتمل العدد' : 'دعوة تطوع مفتوحة الآن'}
          </span>
        </div>
        <span className="border border-[var(--rule)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
          {CATEGORY_LABELS[activeIhsan.category]}
        </span>
      </div>

      {ihsans.length > 1 && (
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--rule)] bg-[var(--paper)]/60 px-6 py-2.5">
          {ihsans.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedIdx(idx);
                setErrorMsg(null);
                setReceipt(null);
              }}
              className={`px-3 py-1 text-xs font-medium transition-colors ${
                idx === selectedIdx
                  ? 'bg-[var(--ink)] text-[#F6F3EC]'
                  : 'border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              إحسان {item.ihsan_number}
            </button>
          ))}
        </div>
      )}

      {/* Main invitation body */}
      <div className="p-6 sm:p-7">
        <div className="flex items-baseline gap-2.5">
          <span className="font-display text-4xl font-bold leading-none tabular-nums text-[var(--ink)]">
            {activeIhsan.ihsan_number}
          </span>
          <span className="text-xs font-medium text-[var(--ink-subtle)]">
            / رقم الإحسان
          </span>
        </div>

        <h2 className="mt-3 text-xl font-bold leading-snug text-[var(--ink)] sm:text-[22px]">
          {activeIhsan.title}
        </h2>

        <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-muted)]">
          {activeIhsan.description}
        </p>

        {/* Structured field ledger */}
        <dl className="mt-5 divide-y divide-[var(--rule)] border-y border-[var(--rule)] text-xs sm:text-[13px]">
          <div className="flex items-start justify-between gap-3 py-2.5">
            <dt className="flex shrink-0 items-center gap-1.5 text-[var(--ink-subtle)]">
              <Calendar className="h-3.5 w-3.5" />
              <span>التاريخ</span>
            </dt>
            <dd className="text-left font-medium text-[var(--ink)]">
              {formatArabicDate(activeIhsan.event_date)}
            </dd>
          </div>

          <div className="flex items-start justify-between gap-3 py-2.5">
            <dt className="flex shrink-0 items-center gap-1.5 text-[var(--ink-subtle)]">
              <Clock className="h-3.5 w-3.5" />
              <span>وقت التجمع</span>
            </dt>
            <dd className="text-left font-medium text-[var(--ink)]">
              <span>{activeIhsan.gathering_time}</span>
              {activeIhsan.end_time && (
                <span className="text-[var(--ink-subtle)]">
                  {' '}
                  — حتى {activeIhsan.end_time}
                </span>
              )}
              <span className="mt-0.5 block text-[11px] font-normal text-[var(--vest)]">
                الرجاء الحار الالتزام بالوقت
              </span>
            </dd>
          </div>

          <div className="flex items-start justify-between gap-3 py-2.5">
            <dt className="flex shrink-0 items-center gap-1.5 text-[var(--ink-subtle)]">
              <MapPin className="h-3.5 w-3.5" />
              <span>الموقع</span>
            </dt>
            <dd className="text-left font-medium text-[var(--ink)]">
              <div>{activeIhsan.location_name}</div>
              {activeIhsan.gathering_point && (
                <div className="mt-0.5 text-[11px] font-normal text-[var(--ink-muted)]">
                  نقطة التجمع: {activeIhsan.gathering_point}
                </div>
              )}
              {activeIhsan.maps_url && (
                <a
                  href={activeIhsan.maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sprout-deep)] underline underline-offset-4 hover:text-[var(--sprout)]"
                >
                  <span>فتح الموقع على خرائط جوجل</span>
                  <ArrowUpLeft className="h-3 w-3" />
                </a>
              )}
            </dd>
          </div>

          <div className="flex items-start justify-between gap-3 py-2.5">
            <dt className="flex shrink-0 items-center gap-1.5 text-[var(--ink-subtle)]">
              <Navigation className="h-3.5 w-3.5" />
              <span>المواصلات</span>
            </dt>
            <dd className="text-left font-medium text-[var(--ink)]">
              {activeIhsan.transport_note}
            </dd>
          </div>
        </dl>

        {activeIhsan.meal_note && (
          <div className="mt-4 flex items-start gap-2 bg-[var(--paper-soft)]/80 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sprout-deep)]" />
            <span>{activeIhsan.meal_note}</span>
          </div>
        )}

        {/* Live seat matrix */}
        <div className="mt-5 border-b border-[var(--rule)] pb-5">
          <SeatDotsMatrix
            max={activeIhsan.max_volunteers}
            filled={activeIhsan.active_count}
            isFull={isClosed}
          />
        </div>

        {/* Receipt confirmation state OR Closed state OR Live Registration Form */}
        {receipt ? (
          <div className="mt-5 border border-[var(--sprout)]/40 bg-[var(--sprout-tint)]/70 p-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--sprout-deep)]" />
              <div>
                <h3 className="text-sm font-bold text-[var(--ink)]">
                  تم استلام طلب مشاركتك بنجاح يا {receipt.fullName}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                  طلبك لإحسان رقم{' '}
                  <strong className="tabular-nums text-[var(--ink)]">
                    {receipt.ihsanNumber}
                  </strong>{' '}
                  مسجّل الآن لدى فريق المبادرة.{' '}
                  <strong className="text-[var(--ink)]">
                    سنقوم بمراجعة الطلبات وإرسال رسالة تأكيد القبول مباشرة على الواتساب
                  </strong>{' '}
                  للمتطوعين المقبولين قبل الموعد.
                </p>
              </div>
            </div>

            <div className="mt-4 border-t border-[var(--sprout)]/25 pt-3 text-xs text-[var(--ink-muted)]">
              <div>
                الموعد: {formatArabicDate(receipt.eventDate)} · الساعة{' '}
                {receipt.gatheringTime}
              </div>
              <div className="mt-1">
                الموقع: {receipt.locationName}
                {receipt.gatheringPoint ? ` (${receipt.gatheringPoint})` : ''}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              {receipt.mapsUrl && (
                <a
                  href={receipt.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sprout-deep)] underline underline-offset-4"
                >
                  <span>احفظ موقع التجمع</span>
                  <ArrowUpLeft className="h-3.5 w-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="text-xs font-medium text-[var(--ink-subtle)] underline underline-offset-4 hover:text-[var(--ink)]"
              >
                تسجيل شخص آخر
              </button>
            </div>
          </div>
        ) : isClosed ? (
          <div className="mt-5 border border-[var(--vest)]/35 bg-[var(--vest-tint)] p-5">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--vest)]" />
              <div>
                <h3 className="text-sm font-bold text-[var(--ink)]">
                  اكتمل العدد المطلوب لهذا الإحسان — أُغلق التسجيل تلقائياً
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                  شكراً من القلب على حماسكم وإقبالكم! تم حجز جميع المقاعد المحددة
                  لهذا الإحسان ({activeIhsan.max_volunteers} مقعداً). في حال لم يتسنَّ
                  لكم الانضمام هذه المرة فسيكون لكم فرصة بإذن الله في الإحسان القادم.
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-[var(--ink)] bg-[var(--ink)] px-3.5 py-2 text-xs font-medium text-[#F6F3EC]"
                  >
                    <span>تابعنا على إنستغرام للإعلان القادم</span>
                    <ArrowUpLeft className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="volunteer-fullname"
                className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
              >
                الاسم الكامل
              </label>
              <input
                id="volunteer-fullname"
                type="text"
                required
                minLength={3}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: ليان أحمد العمري"
                className="w-full border border-[var(--rule-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--ink)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="volunteer-phone"
                className="mb-1.5 block text-xs font-semibold text-[var(--ink)]"
              >
                رقم الهاتف (واتساب)
              </label>
              <input
                id="volunteer-phone"
                type="tel"
                dir="ltr"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="079 000 0000"
                className="w-full border border-[var(--rule-strong)] bg-white px-3.5 py-2.5 text-left text-sm tabular-nums text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--ink)] focus:outline-none"
              />
            </div>

            {/* Clear upfront expectation about WhatsApp acceptance */}
            <p className="border-r-2 border-[var(--sprout)] bg-[var(--paper-soft)]/70 px-3 py-2 text-[11px] leading-relaxed text-[var(--ink-muted)]">
              ملاحظة مهمّة: التسجيل لا يتطلب إنشاء حساب، وتقديم الطلب هنا لا يعني
              القبول الفوري؛ يقوم فريق المبادرة بمراجعة الطلبات وإرسال{' '}
              <strong className="text-[var(--ink)]">
                رسالة تأكيد القبول عبر الواتساب
              </strong>{' '}
              للمتطوعين المقبولين.
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="border border-[var(--vest)]/45 bg-[var(--vest-tint)] px-3.5 py-2.5 text-xs font-medium text-[var(--vest)]"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 border border-[var(--ink)] bg-[var(--ink)] px-5 py-3 text-sm font-semibold text-[#F6F3EC] transition-colors hover:bg-[#323037] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>{submitting ? 'جاري إرسال طلبك...' : 'قدّم طلب المشاركة'}</span>
            </button>

            <div className="text-center text-[11px] text-[var(--ink-subtle)]">
              للاستفسارات فقط عبر الواتساب:{' '}
              <span dir="ltr" className="font-medium text-[var(--ink-muted)]">
                {inquiryPhone}
              </span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
