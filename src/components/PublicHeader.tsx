'use client';

import Link from 'next/link';
import type { IhsanRecord } from '@/lib/types';
import { BrandSpark } from './BrandSpark';

interface PublicHeaderProps {
  activeIhsan?: IhsanRecord | null;
  currentPath?: '/' | '/register';
}

export function PublicHeader({
  activeIhsan,
  currentPath = '/',
}: PublicHeaderProps) {
  const isOpen =
    activeIhsan && !activeIhsan.is_full && activeIhsan.status === 'open';

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--rule)] bg-[#F6F3EC]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        {/* Brand lockup using clean transparent emblem */}
        <Link
          href="/"
          className="group flex items-center gap-3 focus:outline-none"
          aria-label="الصفحة الرئيسية لمبادرة نكون السبب"
        >
          <img
            src="/logo-mark.png"
            alt="شعار مبادرة نكون السبب"
            className="h-9 w-9 object-contain transition-transform duration-300 group-hover:scale-[1.04]"
          />
          <div className="flex flex-col leading-none">
            <span className="text-[15px] font-bold tracking-tight text-[var(--ink)]">
              نكون السبب
            </span>
            <span className="mt-1 text-[11px] font-normal text-[var(--ink-subtle)]">
              مبادرة تطوعية · الأردن
            </span>
          </div>
        </Link>

        {/* Quiet live status + editorial anchors */}
        <nav className="hidden items-center gap-7 text-sm md:flex">
          {activeIhsan ? (
            <Link
              href="/register"
              className="flex items-center gap-2 border border-[var(--rule-strong)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--vest)]/50"
            >
              <BrandSpark
                className={`h-3.5 w-3.5 ${
                  isOpen ? 'text-[var(--sprout)]' : 'text-[var(--vest)]'
                }`}
              />
              <span>
                {isOpen
                  ? `إحسان ${activeIhsan.ihsan_number} مفتوح (${activeIhsan.remaining_seats} مقعداً)`
                  : `إحسان ${activeIhsan.ihsan_number} · اكتمل العدد`}
              </span>
            </Link>
          ) : (
            <Link
              href="/register"
              className="flex items-center gap-2 text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              <BrandSpark className="h-3 w-3 text-[var(--vest)]" />
              <span>بوابة التطوع</span>
            </Link>
          )}

          <Link
            href="/#tracks"
            className="text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
          >
            مسارات الإحسان
          </Link>
          <Link
            href="/#partners"
            className="text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
          >
            شركاء الأثر
          </Link>
          <Link
            href="/#platforms"
            className="text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
          >
            التوثيق والمنصات
          </Link>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {currentPath === '/register' ? (
            <Link
              href="/"
              className="inline-flex items-center gap-2 border border-[var(--ink)] bg-[var(--ink)] px-4 py-2 text-xs font-medium text-[#F6F3EC] transition-colors hover:bg-[#323037] sm:text-sm"
            >
              <span>الصفحة الرئيسية</span>
            </Link>
          ) : (
            <Link
              href="/register"
              className={`inline-flex items-center gap-2 border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                isOpen
                  ? 'border-[var(--vest)] bg-[var(--vest)] text-[#FCFBF8] hover:bg-[#BE4D13]'
                  : 'border-[var(--ink)] bg-[var(--ink)] text-[#F6F3EC] hover:bg-[#323037]'
              }`}
            >
              <span>التسجيل للإحسان</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
