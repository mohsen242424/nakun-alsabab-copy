import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getPublicOverview } from '@/lib/db';
import { INSTAGRAM_URL, YOUTUBE_URL } from '@/lib/constants';
import { PublicHeader } from '@/components/PublicHeader';
import { IhsanDispatchCard } from '@/components/IhsanDispatchCard';

export const dynamic = 'force-dynamic';

export default async function RegisterPage() {
  const overview = await getPublicOverview();
  const primaryIhsan = overview.openOrLatestIhsans[0] ?? null;

  return (
    <div className="paper-canvas min-h-screen">
      <PublicHeader activeIhsan={primaryIhsan} currentPath="/register" />

      <main className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
        <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-12">
          {/* Right column: Volunteer Desk Brief */}
          <div className="lg:col-span-5">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)] transition-colors hover:text-[var(--vest)]"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>العودة للصفحة الرئيسية</span>
            </Link>

            <h1 className="mt-6 font-display text-4xl font-bold leading-tight text-[var(--ink)] sm:text-5xl">
              كن{' '}
              <span className="text-[var(--sprout-deep)]">السبب</span> في
              <br />
              الإحسان القادم
            </h1>

            <p className="mt-4 text-sm leading-[1.85] text-[var(--ink-muted)] sm:text-[15px]">
              سجّل اسمك الكامل ورقم هاتفك مباشرة في بطاقة الإحسان المفتوحة أمامك.
              ننظّم الأعداد بعدالة ومحبة ليتاح المجال للجميع لمشاركة الأثر على
              أرض الواقع.
            </p>

            {/* 3 crisp hairline field reminders */}
            <ol className="mt-8 divide-y divide-[var(--rule)] border-y border-[var(--rule-strong)]">
              <li className="flex items-start gap-4 py-4">
                <span className="font-display text-2xl font-bold tabular-nums text-[var(--sprout-deep)]">
                  ٠١
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[var(--ink)]">
                    التسجيل بالاسم ورقم الهاتف فقط
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                    لا حاجة لإنشاء حساب أو كلمة مرور — فقط اسمك الكامل ورقم
                    الواتساب الفعّال.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-4 py-4">
                <span className="font-display text-2xl font-bold tabular-nums text-[var(--ink)]">
                  ٠٢
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[var(--ink)]">
                    مراجعة الطلبات وتأكيد الواتساب
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                    عند اكتمال العدد يغلق الموقع التسجيل تلقائياً، ويقوم فريق
                    المبادرة بمراجعة الطلبات وإرسال رسالة القبول عبر الواتساب.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-4 py-4">
                <span className="font-display text-2xl font-bold tabular-nums text-[var(--vest)]">
                  ٠٣
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[var(--ink)]">
                    الالتزام بالموعد والفيست البرتقالي
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                    نلتقي في نقطة التجمع المحددة؛ ستعرفنا فوراً من فيستاتنا
                    المميزة باللون البرتقالي.
                  </p>
                </div>
              </li>
            </ol>

            {/* Crisp logo lockup + inquiry contact */}
            <div className="mt-8 flex items-center gap-4 border border-[var(--rule)] bg-[var(--surface)] p-4">
              <img
                src="/logo.png"
                alt="شعار مبادرة نكون السبب"
                className="h-14 w-auto object-contain"
              />
              <div className="text-xs leading-relaxed text-[var(--ink-muted)]">
                <div className="font-semibold text-[var(--ink)]">
                  للاستفسار عبر الواتساب فقط:
                </div>
                <div dir="ltr" className="mt-0.5 font-semibold text-[var(--vest)]">
                  {overview.inquiryPhone}
                </div>
              </div>
            </div>
          </div>

          {/* Left column: Full Registration Dispatch Card */}
          <div className="lg:col-span-7">
            <IhsanDispatchCard
              initialIhsans={overview.openOrLatestIhsans}
              inquiryPhone={overview.inquiryPhone}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-[var(--rule)] bg-[var(--paper-soft)] py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 text-xs text-[var(--ink-muted)] sm:px-8">
          <span className="font-display text-base font-bold text-[var(--ink)]">
            «وللخيرات اللهم استعملنا»
          </span>
          <div className="flex items-center gap-4">
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-[var(--vest)]"
            >
              Instagram
            </a>
            <a
              href={YOUTUBE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-[var(--sprout-deep)]"
            >
              YouTube
            </a>
            <span className="text-[var(--rule-strong)]">·</span>
            <Link
              href="/admin"
              className="text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
            >
              لوحة الإدارة
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
