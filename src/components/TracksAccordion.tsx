'use client';

import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { IHSAN_TRACKS } from '@/lib/constants';
import { BrandSpark } from './BrandSpark';

export function TracksAccordion() {
  const [openIdx, setOpenIdx] = useState<number>(0);

  return (
    <section
      id="tracks"
      className="border-t border-[var(--rule)] bg-[var(--paper)] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Editorial lead */}
          <div className="lg:col-span-4">
            <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[var(--vest)]">
              <BrandSpark className="h-3 w-3 text-[var(--vest)]" />
              <span>كيف نكون السبب؟</span>
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold leading-tight text-[var(--ink)] sm:text-5xl">
              خمسة أبواب
              <br />
              للعطاء الميداني
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--ink-muted)]">
              من كسوة الأطفال في عمّان والزيارات الصباحية لدور المسنين، إلى
              أيامنا الطبية في إربد ورحلاتنا التطوعية في عجلون والسلط — كل باب
              يحمل روحاً واحدة: أن نكون نحن من يذوق لذة العطاء.
            </p>
          </div>

          {/* Interactive numbered index */}
          <div className="border-t border-[var(--rule-strong)] lg:col-span-8">
            {IHSAN_TRACKS.map((track, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={track.number}
                  className={`border-b border-[var(--rule)] transition-colors ${
                    isOpen
                      ? 'border-r-[3px] border-r-[var(--vest)] bg-[var(--surface)]/70 pr-4'
                      : 'hover:bg-[var(--paper-soft)]/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-start justify-between gap-4 py-6 text-right focus:outline-none"
                  >
                    <div className="flex items-baseline gap-5 sm:gap-8">
                      <span
                        className={`font-display text-2xl font-bold tabular-nums transition-colors sm:text-3xl ${
                          isOpen
                            ? 'text-[var(--vest)]'
                            : 'text-[var(--ink-subtle)]'
                        }`}
                      >
                        {track.number}
                      </span>
                      <div>
                        <h3 className="text-lg font-bold text-[var(--ink)] sm:text-xl">
                          {track.title}
                        </h3>
                        <p className="mt-1 text-xs text-[var(--ink-subtle)] sm:text-sm">
                          {track.subtitle}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center border transition-colors ${
                        isOpen
                          ? 'border-[var(--vest)] bg-[var(--vest)] text-[#FCFBF8]'
                          : 'border-[var(--rule-strong)] text-[var(--ink-muted)]'
                      }`}
                    >
                      {isOpen ? (
                        <Minus className="h-3.5 w-3.5" />
                      ) : (
                        <Plus className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="pb-7 pr-10 sm:pr-14">
                      <p className="max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)]">
                        {track.description}
                      </p>
                      <ul className="mt-4 space-y-2 border-r-2 border-[var(--sprout)]/70 pr-4 text-xs leading-relaxed text-[var(--ink)] sm:text-[13px]">
                        {track.examples.map((ex, i) => (
                          <li key={i}>{ex}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
