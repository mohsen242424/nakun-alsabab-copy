import Link from 'next/link';
import { ArrowUpLeft, Calendar, MapPin } from 'lucide-react';
import { getPublicOverview } from '@/lib/db';
import { CORE_PARTNERS, INSTAGRAM_URL, YOUTUBE_URL } from '@/lib/constants';
import { formatArabicDate } from '@/lib/phone';
import { PublicHeader } from '@/components/PublicHeader';
import { BrandSpark } from '@/components/BrandSpark';
import { TracksAccordion } from '@/components/TracksAccordion';
import { PartnersSection } from '@/components/PartnersSection';
import { SocialBridgeSection } from '@/components/SocialBridgeSection';

export const dynamic = 'force-dynamic';

const RIBBON_PHRASES = [
  'كسوة وفرحة للأطفال',
  'رفقة كبار السن',
  'أبطال ذوي التحديات',
  'عيادات طبية مجتمعية',
  'نلتقي لنرتقي',
  'الفيست البرتقالي',
  'إحنا بحاجة نذوق لذة العطاء',
  'وللخيرات اللهم استعملنا',
];

export default async function HomePage() {
  const overview = await getPublicOverview();
  const primaryIhsan = overview.openOrLatestIhsans[0] ?? null;
  const isOpen =
    Boolean(primaryIhsan) &&
    !primaryIhsan!.is_full &&
    primaryIhsan!.status === 'open';

  return (
    <div className="paper-canvas min-h-screen">
      <PublicHeader activeIhsan={primaryIhsan} currentPath="/" />

      <main>
        {/* Movement 1: Asymmetric Editorial Spread + Crisp Exhibition Logo Stage */}
        <section className="mx-auto max-w-7xl px-5 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-14">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
            {/* Right column: Editorial Manifesto & Monumental Living Ledger */}
            <div className="lg:col-span-7 lg:pl-4">
              <div className="inline-flex items-center gap-2 border-b border-[var(--rule-strong)] pb-1.5 text-xs font-medium text-[var(--ink-muted)]">
                <BrandSpark className="h-3 w-3 text-[var(--sprout)]" />
                <span>مبادرة تطوعية أردنية · منذ آذار 2023</span>
              </div>

              <h1 className="mt-7 text-4xl font-bold leading-[1.2] tracking-tight text-[var(--ink)] sm:text-5xl lg:text-[56px]">
                نكون{' '}
                <span className="font-display font-bold text-[var(--sprout-deep)]">
                  السبب
                </span>
                <span className="text-[var(--vest)]">.</span>
                <br />
                في أن يبتسم قلبٌ اليوم
              </h1>

              <p className="mt-6 max-w-xl text-base leading-[1.85] text-[var(--ink-muted)] sm:text-[17px]">
                نحن عائلة تطوعية نؤمن أننا نحن من نحتاج أن نذوق{' '}
                <span className="font-semibold text-[var(--ink)] underline decoration-[var(--vest)]/60 decoration-2 underline-offset-4">
                  لذة العطاء
                </span>
                . نلتقي في الميدان بقلوب بيضاء وفيستات برتقالية؛ نشارك الأطفال
                فرحة الكسوة، نجالس أهلنا في دور المسنين، ونفرح مع أبطال التحديات
                — ببساطة وصدق، وبخطوات متواصلة منذ أكثر من ثلاث سنوات.
              </p>

              {/* Hero CTA Row leading to dedicated /register page */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-3 border border-[var(--vest)] bg-[var(--vest)] px-6 py-3.5 text-sm font-semibold text-[#FCFBF8] transition-colors hover:bg-[#BE4D13]"
                >
                  <span>
                    {primaryIhsan && isOpen
                      ? `سجّل في إحسان ${primaryIhsan.ihsan_number} الآن`
                      : 'بوابة التسجيل للإحسانات'}
                  </span>
                  {primaryIhsan && isOpen && (
                    <span className="border border-white/30 bg-white/15 px-2 py-0.5 text-[11px] font-medium tabular-nums">
                      بقي {primaryIhsan.remaining_seats} مقعداً
                    </span>
                  )}
                  <ArrowUpLeft className="h-4 w-4" />
                </Link>

                <a
                  href="#tracks"
                  className="inline-flex items-center gap-2 border border-[var(--rule-strong)] bg-[var(--surface)] px-5 py-3.5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
                >
                  <span>استكشف مسارات العطاء</span>
                </a>
              </div>

              {/* Open editorial hairline ledger with clean RTL vertical dividers */}
              <div className="mt-10 grid grid-cols-3 border-y border-[var(--rule-strong)] py-6">
                <div className="border-l border-[var(--rule-strong)] pl-4 sm:pl-6">
                  <div className="font-display text-5xl font-bold leading-none tabular-nums text-[var(--ink)] sm:text-6xl">
                    {overview.totalCompletedIhsans}
                  </div>
                  <div className="mt-2 text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
                    إحساناً مُنجَزاً
                  </div>
                </div>

                <div className="border-l border-[var(--rule-strong)] px-4 sm:px-6">
                  <div className="font-display text-5xl font-bold leading-none tabular-nums text-[var(--sprout-deep)] sm:text-6xl">
                    {CORE_PARTNERS.length}
                  </div>
                  <div className="mt-2 text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
                    مؤسسات وجمعيات شريكة
                  </div>
                </div>

                <div className="pr-4 sm:pr-6">
                  <div className="font-display text-5xl font-bold leading-none tabular-nums text-[var(--vest)] sm:text-6xl">
                    4
                  </div>
                  <div className="mt-2 text-xs font-medium text-[var(--ink-muted)] sm:text-sm">
                    محافظات أردنية
                  </div>
                </div>
              </div>

              {/* Calligraphic signature */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <p className="font-display text-2xl text-[var(--ink)]">
                  «وللخيرات اللهم استعملنا»
                </p>
                <div className="flex items-center gap-4 text-xs font-semibold text-[var(--ink-muted)]">
                  <a
                    href="#partners"
                    className="underline decoration-[var(--vest)]/60 underline-offset-4 transition-colors hover:text-[var(--ink)]"
                  >
                    شركاء الأثر
                  </a>
                  <span className="text-[var(--rule-strong)]">|</span>
                  <a
                    href="#platforms"
                    className="underline decoration-[var(--sprout)]/60 underline-offset-4 transition-colors hover:text-[var(--ink)]"
                  >
                    حساباتنا الرسمية
                  </a>
                </div>
              </div>
            </div>

            {/* Left column: Direct-on-Paper Logo Showcase + Harmonious Teaser Strip */}
            <div className="flex flex-col items-center lg:col-span-5">
              <div
                className="relative flex w-full items-center justify-center py-6 sm:py-8"
                style={{
                  background:
                    'radial-gradient(circle at 50% 44%, rgba(105,162,19,0.09) 0%, rgba(216,91,27,0.045) 42%, transparent 70%)',
                }}
              >
                <img
                  src="/logo.png"
                  alt="شعار مبادرة نكون السبب"
                  className="relative z-10 h-60 w-auto object-contain sm:h-72"
                />
              </div>

              {primaryIhsan ? (
                <Link
                  href="/register"
                  className="group mt-6 block w-full border-y border-[var(--rule-strong)] border-r-[3px] border-r-[var(--vest)] bg-[var(--paper-soft)]/70 px-5 py-4 transition-colors hover:bg-[var(--paper-soft)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <BrandSpark
                        className={`h-3.5 w-3.5 ${
                          isOpen ? 'text-[var(--sprout)]' : 'text-[var(--vest)]'
                        }`}
                      />
                      <span className="text-xs font-bold text-[var(--ink)]">
                        {isOpen
                          ? `إحسان رقم ${primaryIhsan.ihsan_number} مفتوح للتسجيل`
                          : `إحسان رقم ${primaryIhsan.ihsan_number} · اكتمل العدد`}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        isOpen
                          ? 'text-[var(--sprout-deep)]'
                          : 'text-[var(--vest)]'
                      }`}
                    >
                      {isOpen
                        ? `${primaryIhsan.remaining_seats} / ${primaryIhsan.max_volunteers} متاح`
                        : 'مكتمل'}
                    </span>
                  </div>

                  <div className="mt-2 text-sm font-bold text-[var(--ink)]">
                    {primaryIhsan.title}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--ink-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-[var(--vest)]" />
                      <span>{formatArabicDate(primaryIhsan.event_date)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-[var(--sprout-deep)]" />
                      <span>{primaryIhsan.location_name}</span>
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[var(--rule)] pt-3 text-xs font-semibold text-[var(--vest)]">
                    <span>افتح بطاقة التسجيل والتفاصيل الكاملة</span>
                    <ArrowUpLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </Link>
              ) : (
                <Link
                  href="/register"
                  className="group mt-6 flex w-full items-center justify-between border-y border-[var(--rule-strong)] border-r-[3px] border-r-[var(--vest)] bg-[var(--paper-soft)]/70 px-5 py-4 transition-colors hover:bg-[var(--paper-soft)]"
                >
                  <div>
                    <div className="text-xs font-bold text-[var(--ink)]">
                      بانتظار الإحسان القادم
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                      تفقد بوابة التطوع أو تابع إعلاناتنا الرسمية
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--vest)]">
                    <span>بوابة التسجيل</span>
                    <ArrowUpLeft className="h-4 w-4" />
                  </span>
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Movement 2: High-Contrast Typographic Ribbon */}
        <div className="overflow-hidden border-y border-[var(--ink)] bg-[var(--ink)] py-4 text-[#F6F3EC]">
          <div className="ribbon-track items-center gap-8 text-xs font-medium tracking-wide sm:text-sm">
            {[...RIBBON_PHRASES, ...RIBBON_PHRASES].map((phrase, index) => (
              <span key={index} className="flex shrink-0 items-center gap-8">
                <span>{phrase}</span>
                <BrandSpark
                  className={`h-2.5 w-2.5 ${
                    index % 2 === 0 ? 'text-[#E56824]' : 'text-[#8CC63E]'
                  }`}
                />
              </span>
            ))}
          </div>
        </div>

        {/* Movement 3: Interactive 5-Track Editorial Index */}
        <TracksAccordion />

        {/* Movement 4: Volunteer Journey in 3 Crisp Architectural Columns */}
        <section className="border-t border-[var(--rule)] bg-[var(--surface)] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="border-b border-[var(--rule)] pb-6">
              <h2 className="font-display text-3xl font-bold text-[var(--ink)] sm:text-4xl">
                كيف تشارك معنا في الإحسان القادم؟
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-subtle)]">
                بدون إنشاء حساب · تنظيم واضح للجميع
              </p>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              <div className="border border-[var(--rule)] bg-[var(--paper)]/45 p-6">
                <span className="block h-[3px] w-8 bg-[var(--sprout)]" />
                <span className="mt-4 block font-display text-3xl font-bold tabular-nums text-[var(--sprout-deep)]">
                  ٠١
                </span>
                <h3 className="mt-3 text-base font-bold text-[var(--ink)]">
                  قدّم طلبك بالاسم ورقم الهاتف
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                  من صفحة التسجيل المخصصة، اختر الإحسان المفتوح وسجّل اسمك
                  الكامل ورقم هاتفك فقط. عند اكتمال العدد المحدد، يغلق الموقع
                  التسجيل تلقائياً.
                </p>
              </div>

              <div className="border border-[var(--rule)] bg-[var(--paper)]/45 p-6">
                <span className="block h-[3px] w-8 bg-[var(--ink)]" />
                <span className="mt-4 block font-display text-3xl font-bold tabular-nums text-[var(--ink)]">
                  ٠٢
                </span>
                <h3 className="mt-3 text-base font-bold text-[var(--ink)]">
                  انتظر رسالة التأكيد على الواتساب
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                  يراجع فريق المبادرة الطلبات لإتاحة الفرصة لأكبر عدد من
                  المتطوعين، ثم يتواصل مع المقبولين مباشرة برسالة واتساب تحوي
                  تفاصيل الموعد.
                </p>
              </div>

              <div className="border border-[var(--rule)] bg-[var(--paper)]/45 p-6">
                <span className="block h-[3px] w-8 bg-[var(--vest)]" />
                <span className="mt-4 block font-display text-3xl font-bold tabular-nums text-[var(--vest)]">
                  ٠٣
                </span>
                <h3 className="mt-3 text-base font-bold text-[var(--ink)]">
                  التزم بالوقت وابحث عن الفيست البرتقالي
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                  توجه مباشرةً إلى نقطة التجمع في الوقت المحدد بقلبك الأبيض؛
                  ستجد فريقنا بانتظارك بفيستاتنا المميزة باللون البرتقالي.
                </p>
              </div>
            </div>

            <div className="mt-8 flex justify-start border-t border-[var(--rule)] pt-7">
              <Link
                href="/register"
                className="inline-flex items-center gap-2.5 border border-[var(--vest)] bg-[var(--vest)] px-6 py-3 text-sm font-semibold text-[#FCFBF8] transition-colors hover:bg-[#BE4D13]"
              >
                <span>الانتقال إلى بوابة التسجيل</span>
                <ArrowUpLeft className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Movement 5: Deep Charcoal-Olive Partners & Institutions Showcase */}
        <PartnersSection />

        {/* Movement 6: Official Documentation Channels Bridge */}
        <SocialBridgeSection />
      </main>

      {/* Architectural Footer */}
      <footer className="border-t border-[var(--rule-strong)] bg-[var(--paper-soft)] py-12">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-8 md:grid-cols-12 md:items-center">
            <div className="flex items-center gap-4 md:col-span-5">
              <img
                src="/logo.png"
                alt="شعار مبادرة نكون السبب"
                className="h-16 w-auto object-contain"
              />
              <div>
                <p className="font-display text-xl font-bold text-[var(--ink)]">
                  «وللخيرات اللهم استعملنا»
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  مبادرة نكون السبب التطوعية · منذ آذار 2023 · المملكة الأردنية
                  الهاشمية
                </p>
              </div>
            </div>

            <div className="text-xs leading-relaxed text-[var(--ink-muted)] md:col-span-4">
              <div>
                للاستفسارات عبر الواتساب:{' '}
                <span dir="ltr" className="font-semibold text-[var(--ink)]">
                  {overview.inquiryPhone}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-[var(--ink-subtle)]">
                الحسابات الرسمية الوحيدة للمبادرة على إنستغرام ويوتيوب.
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-medium md:col-span-3 md:justify-end">
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--ink)] underline underline-offset-4 hover:text-[var(--vest)]"
              >
                Instagram
              </a>
              <a
                href={YOUTUBE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--ink)] underline underline-offset-4 hover:text-[var(--sprout-deep)]"
              >
                YouTube
              </a>
              <span className="text-[var(--rule-strong)]">·</span>
              <Link
                href="/register"
                className="font-semibold text-[var(--vest)] underline underline-offset-4 hover:text-[#BE4D13]"
              >
                التسجيل
              </Link>
              <span className="text-[var(--rule-strong)]">·</span>
              <Link
                href="/admin"
                className="text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
              >
                لوحة الإدارة
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
