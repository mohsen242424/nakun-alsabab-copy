'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';

export function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'تعذّر تسجيل الدخول.');
        return;
      }
      router.refresh();
    } catch {
      setError('حدث خلل في الاتصال، يرجى المحاولة مرة أخرى.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="paper-canvas flex min-h-screen flex-col items-center justify-center px-5 py-12">
      <div className="w-full max-w-md border border-[var(--rule-strong)] bg-[var(--surface)] p-8 sm:p-10">
        <div className="flex flex-col items-center border-b border-[var(--rule)] pb-6 text-center">
          <img
            src="/logo.png"
            alt="شعار مبادرة نكون السبب"
            className="h-24 w-auto object-contain"
          />
          <h1 className="mt-4 text-lg font-bold text-[var(--ink)]">
            لوحة إدارة مبادرة نكون السبب
          </h1>
          <p className="mt-1 text-xs text-[var(--ink-subtle)]">
            إدارة الإحسانات، مراجعة طلبات المتطوعين، وإرسال تأكيدات الواتساب
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]"
            >
              <Lock className="h-3.5 w-3.5 text-[var(--ink-subtle)]" />
              <span>كلمة مرور الإدارة</span>
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="أدخل كلمة المرور"
              className="w-full border border-[var(--rule-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
            />
          </div>

          {error && (
            <div className="border border-[var(--vest)]/45 bg-[var(--vest-tint)] px-3.5 py-2.5 text-xs font-medium text-[var(--vest)]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full border border-[var(--ink)] bg-[var(--ink)] px-5 py-2.5 text-sm font-semibold text-[#F6F3EC] transition-colors hover:bg-[#323037] disabled:opacity-60"
          >
            {loading ? 'جاري التحقق...' : 'دخول إلى لوحة الإدارة'}
          </button>
        </form>

        <div className="mt-6 border-t border-[var(--rule)] pt-4 text-center">
          <Link
            href="/"
            className="text-xs font-medium text-[var(--ink-muted)] underline underline-offset-4 hover:text-[var(--ink)]"
          >
            العودة إلى الموقع العام
          </Link>
        </div>
      </div>
    </div>
  );
}
