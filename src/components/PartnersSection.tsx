import { CORE_PARTNERS, HOSTING_SPACES } from '@/lib/constants';

export function PartnersSection() {
  return (
    <section
      id="partners"
      className="relative overflow-hidden bg-[var(--forest-ink)] py-20 text-[#F6F3EC] sm:py-28"
    >
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        {/* Section Header with crisp cream logo emblem */}
        <div className="grid gap-8 border-b border-white/15 pb-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-4">
              <img
                src="/logo-dark.png"
                alt="شعار مبادرة نكون السبب"
                className="h-14 w-auto object-contain"
              />
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#E56824]">
                  مسيرة تعاون ممتدة في عمّان وإربد والسلط وعجلون
                </p>
                <h2 className="mt-1 font-display text-4xl font-bold leading-tight text-[#F6F3EC] sm:text-5xl">
                  مؤسسات وجمعيات
                  <br />
                  تشرّفنا بالتعاون معها
                </h2>
              </div>
            </div>
          </div>
          <div className="lg:col-span-5">
            <p className="border-r-2 border-[#E56824] pr-4 text-sm leading-relaxed text-[#CFCBC2]">
              خلال 82 إحساناً متواصلاً، لم نعمل وحدنا يوماً؛ بل اجتمعنا مع جمعيات
              خيرية، دور ضيافة للمسنين، مراكز رعاية لأبطال التحديات، ومبادرات طبية
              ومجتمعية لنصنع معاً أثراً حقيقياً ومستداماً.
            </p>
          </div>
        </div>

        {/* 8 Core Partner Institutions in a crisp 2-column architectural index */}
        <div className="grid divide-y divide-white/12 border-b border-white/15 md:grid-cols-2 md:divide-y-0">
          {CORE_PARTNERS.map((partner, idx) => {
            const isEven = idx % 2 === 0;
            return (
              <article
                key={partner.name}
                className={`group flex flex-col justify-between gap-3 py-7 transition-colors hover:bg-white/[0.02] ${
                  isEven
                    ? 'md:pl-10'
                    : 'md:border-r md:border-white/12 md:pr-10'
                } ${
                  idx < CORE_PARTNERS.length - 2
                    ? 'md:border-b md:border-white/12'
                    : ''
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span
                      className={`text-[11px] font-semibold ${
                        isEven ? 'text-[#8CC63E]' : 'text-[#F07A39]'
                      }`}
                    >
                      {partner.category}
                    </span>
                    <h3 className="mt-1 text-lg font-bold text-[#F6F3EC]">
                      {partner.name}
                    </h3>
                  </div>
                  <span className="shrink-0 border border-white/15 px-2.5 py-1 text-[11px] text-[#CFCBC2]">
                    {partner.location}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[#B9B5AC]">
                  {partner.summary}
                </p>
              </article>
            );
          })}
        </div>

        {/* Hosting Venues & Community Supporters */}
        <div className="mt-12 grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="border-r-2 border-[#8CC63E] pr-4 lg:col-span-4">
            <h3 className="text-sm font-bold text-[#F6F3EC]">
              مساحات استضافة وداعمون شاركونا الأثر
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#A8A49B]">
              مراكز تجارية، مطاعم، مساحات مجتمعية وشركات احتضنت فعالياتنا ولقاءات
              «نلتقي لنرتقي».
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 lg:col-span-8 lg:justify-end">
            {HOSTING_SPACES.map((space, idx) => (
              <span
                key={space}
                className={`border px-3.5 py-2 text-xs font-medium text-[#E5E1D8] ${
                  idx % 3 === 0
                    ? 'border-[#E56824]/45 bg-[#E56824]/[0.08]'
                    : 'border-white/15 bg-white/[0.03]'
                }`}
              >
                {space}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
