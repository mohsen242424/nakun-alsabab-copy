import { ArrowUpLeft, Instagram, Youtube } from 'lucide-react';
import { INSTAGRAM_URL, YOUTUBE_URL } from '@/lib/constants';
import { BrandSpark } from './BrandSpark';

export function SocialBridgeSection() {
  return (
    <section
      id="platforms"
      className="border-t border-[var(--rule)] bg-[var(--paper)] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-6">
            <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--sprout-deep)]">
              <BrandSpark className="h-3 w-3 text-[var(--sprout)]" />
              <span>التوثيق بالصوت والصورة</span>
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-[var(--ink)] sm:text-5xl">
              قصص الإحسانات كاملةً
              <br />
              على منصاتنا الرسمية
            </h2>
          </div>
          <div className="lg:col-span-6">
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              أبقينا هذا الموقع مخصّصاً للتعريف بالمبادرة وتنظيم تسجيل المتطوعين
              بسلاسة؛ أما تغطياتنا الميدانية، مشاعر المتطوعين، ولحظاتنا مع الأطفال
              والأهل في دور الضيافة فتجدونها كاملة على حسابينا الرسميين فقط:
            </p>
          </div>
        </div>

        {/* Two bespoke architectural portal panels */}
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col justify-between border border-[var(--rule-strong)] border-t-2 border-t-[var(--vest)] bg-[var(--surface)] p-7 transition-colors hover:border-[var(--ink)] sm:p-9"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center border border-[var(--vest)]/35 bg-[var(--vest-tint)] text-[var(--vest)] transition-colors group-hover:border-[var(--vest)] group-hover:bg-[var(--vest)] group-hover:text-[#FCFBF8]">
                  <Instagram className="h-5 w-5" />
                </span>
                <div>
                  <span className="text-xs font-medium text-[var(--ink-subtle)]">
                    حسابنا الرسمي على إنستغرام
                  </span>
                  <h3 className="text-xl font-bold text-[var(--ink)]" dir="ltr">
                    @nakun_alsabab
                  </h3>
                </div>
              </div>
              <ArrowUpLeft className="h-5 w-5 text-[var(--ink-subtle)] transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--vest)]" />
            </div>

            <p className="mt-6 text-sm leading-relaxed text-[var(--ink-muted)]">
              مقاطع الريلز من كل إحسان، لحظات شراء الكسوة والألعاب، وإعلانات
              الإحسانات ولقاءات «نلتقي لنرتقي».
            </p>

            <div className="mt-6 border-t border-[var(--rule)] pt-4 text-xs font-semibold text-[var(--vest)]">
              زيارة الحساب الرسمي ←
            </div>
          </a>

          <a
            href={YOUTUBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col justify-between border border-[var(--rule-strong)] border-t-2 border-t-[var(--sprout)] bg-[var(--surface)] p-7 transition-colors hover:border-[var(--ink)] sm:p-9"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center border border-[var(--sprout)]/35 bg-[var(--sprout-tint)] text-[var(--sprout-deep)] transition-colors group-hover:border-[var(--sprout)] group-hover:bg-[var(--sprout)] group-hover:text-[#FCFBF8]">
                  <Youtube className="h-5 w-5" />
                </span>
                <div>
                  <span className="text-xs font-medium text-[var(--ink-subtle)]">
                    قناتنا الرسمية على يوتيوب
                  </span>
                  <h3 className="text-xl font-bold text-[var(--ink)]" dir="ltr">
                    @nakunal-sabab
                  </h3>
                </div>
              </div>
              <ArrowUpLeft className="h-5 w-5 text-[var(--ink-subtle)] transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--sprout-deep)]" />
            </div>

            <p className="mt-6 text-sm leading-relaxed text-[var(--ink-muted)]">
              فيديوهات توثيقية كاملة للرحلات، لقاءات العائلة التطوعية، وشهادات
              المتطوعين بعد كل إحسان.
            </p>

            <div className="mt-6 border-t border-[var(--rule)] pt-4 text-xs font-semibold text-[var(--sprout-deep)]">
              مشاهدة القناة الرسمية ←
            </div>
          </a>
        </div>
      </div>
    </section>
  );
}
