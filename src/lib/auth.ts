import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { getSetting } from './db';

export const ADMIN_COOKIE_NAME = 'nakun_admin_session';

async function getSessionSecret(): Promise<string> {
  return (
    process.env.SESSION_SECRET?.trim() ||
    (await getSetting('session_secret', 'nakun-fallback-secret'))
  );
}

export async function verifyPassword(password: string): Promise<boolean> {
  const stored = await getSetting('admin_password_hash', '');
  if (!stored || !stored.includes(':')) return false;
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;

  const derived = scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return timingSafeEqual(derived, expectedBuf);
}

export async function createSessionToken(): Promise<string> {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
  const payload = `admin.${exp}`;
  const secret = await getSessionSecret();
  const sig = createHmac('sha256', secret).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<boolean> {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [role, expStr, sigHex] = parts;
  if (role !== 'admin') return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;

  const payload = `${role}.${expStr}`;
  const secret = await getSessionSecret();
  const expectedSig = createHmac('sha256', secret).update(payload).digest('hex');

  const sigBuf = Buffer.from(sigHex, 'hex');
  const expBuf = Buffer.from(expectedSig, 'hex');
  if (sigBuf.length !== expBuf.length) return false;
  return timingSafeEqual(sigBuf, expBuf);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
