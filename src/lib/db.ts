import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomBytes, scryptSync } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import {
  DEFAULT_BASE_COMPLETED_IHSANS,
  DEFAULT_INQUIRY_PHONE,
  DEFAULT_WHATSAPP_TEMPLATE,
} from './constants';
import { normalizePhone } from './phone';
import type {
  IhsanCategory,
  IhsanRecord,
  IhsanStatus,
  PublicOverview,
  RegistrationRecord,
  RegistrationStatus,
  SiteSettings,
} from './types';

export class RegistrationError extends Error {
  code: 'NOT_FOUND' | 'CLOSED' | 'FULL' | 'DUPLICATE' | 'INVALID';
  constructor(
    code: 'NOT_FOUND' | 'CLOSED' | 'FULL' | 'DUPLICATE' | 'INVALID',
    message: string
  ) {
    super(message);
    this.code = code;
  }
}

interface StoredIhsan {
  id: number;
  ihsan_number: number;
  title: string;
  category: IhsanCategory;
  description: string;
  event_date: string;
  gathering_time: string;
  end_time: string | null;
  location_name: string;
  gathering_point: string | null;
  maps_url: string | null;
  transport_note: string;
  meal_note: string | null;
  max_volunteers: number;
  status: IhsanStatus;
  manual_closed: number;
  created_at: string;
  updated_at: string;
}

interface StoredRegistration {
  id: number;
  ihsan_id: number;
  full_name: string;
  phone_raw: string;
  phone_normalized: string;
  status: RegistrationStatus;
  whatsapp_sent_at: string | null;
  admin_note: string | null;
  created_at: string;
}

interface StoreState {
  nextIhsanId: number;
  nextRegistrationId: number;
  settings: Record<string, string>;
  ihsans: StoredIhsan[];
  registrations: StoredRegistration[];
}

const BLOB_STORE_NAME = 'nakun-alsabab';
const BLOB_KEY = 'db-state-v1';

const globalForStore = globalThis as unknown as {
  __nakunMemState?: StoreState;
  __nakunLocalQueue?: Promise<unknown>;
  __nakunActiveBackend?: 'netlify-blobs' | 'local-file' | 'tmp-file' | 'memory';
  __nakunLastBlobsError?: string | null;
};

function hashPasswordRaw(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function getDefaultSessionSecret(): string {
  if (process.env.SESSION_SECRET?.trim()) {
    return process.env.SESSION_SECRET.trim();
  }
  const seedMaterial = `nakun-session:${process.env.SITE_ID || 'local'}:${
    process.env.ADMIN_PASSWORD?.trim() || 'nakun2026'
  }`;
  return createHash('sha256').update(seedMaterial).digest('hex');
}

function getNextSaturdayIso(): string {
  const now = new Date();
  const daysUntilSat = ((6 - now.getUTCDay() + 7) % 7) || 7;
  const target = new Date(now.getTime() + daysUntilSat * 86400000);
  return target.toISOString().slice(0, 10);
}

function nowSqliteIso(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

function createInitialState(): StoreState {
  const now = nowSqliteIso();
  const sampleDate = getNextSaturdayIso();
  const initialPassword = process.env.ADMIN_PASSWORD?.trim() || 'nakun2026';

  return {
    nextIhsanId: 2,
    nextRegistrationId: 3,
    settings: {
      base_completed_ihsans: String(DEFAULT_BASE_COMPLETED_IHSANS),
      inquiry_phone: DEFAULT_INQUIRY_PHONE,
      whatsapp_acceptance_template: DEFAULT_WHATSAPP_TEMPLATE,
      session_secret: getDefaultSessionSecret(),
      admin_password_hash: hashPasswordRaw(initialPassword),
    },
    ihsans: [
      {
        id: 1,
        ihsan_number: 83,
        title: 'كسوة وألعاب ووجبة مع الأطفال الأيتام',
        category: 'children',
        description:
          'رح نكون مع الأطفال في محل الملابس لنساعدهم باختيار كسوتهم، وبعدها نلعب ونلون معهم، ونتناول وجبة الطعام سوا ونوزع هدايا من القلب للقلب.',
        event_date: sampleDate,
        gathering_time: '03:00 مساءً',
        end_time: '06:30 مساءً',
        location_name: 'أڤينيو مول — الصويفية',
        gathering_point: 'داخل المول — عند مدينة الألعاب الطابق الثالث',
        maps_url: 'https://maps.app.goo.gl/M2dBr4F1NtKiwwYi6?g_st=ic',
        transport_note: 'غير مؤمنة — يرجى التوجه مباشرة إلى الموقع',
        meal_note:
          'وجبتك ووجبة الطفل مؤمنة، ورح تعرفونا من فيستاتنا المميزة باللون البرتقالي',
        max_volunteers: 20,
        status: 'open',
        manual_closed: 0,
        created_at: now,
        updated_at: now,
      },
    ],
    registrations: [
      {
        id: 1,
        ihsan_id: 1,
        full_name: 'سارة محمد الحسن',
        phone_raw: '0791234567',
        phone_normalized: '962791234567',
        status: 'approved',
        whatsapp_sent_at: new Date().toISOString(),
        admin_note: null,
        created_at: now,
      },
      {
        id: 2,
        ihsan_id: 1,
        full_name: 'عمر خالد الزعبي',
        phone_raw: '0787654321',
        phone_normalized: '962787654321',
        status: 'pending',
        whatsapp_sent_at: null,
        admin_note: null,
        created_at: now,
      },
    ],
  };
}

function ensureStateDefaults(state: StoreState): StoreState {
  const cloned: StoreState = {
    nextIhsanId: Number(state.nextIhsanId) || 1,
    nextRegistrationId: Number(state.nextRegistrationId) || 1,
    settings: { ...(state.settings || {}) },
    ihsans: Array.isArray(state.ihsans) ? state.ihsans.map((i) => ({ ...i })) : [],
    registrations: Array.isArray(state.registrations)
      ? state.registrations.map((r) => ({ ...r }))
      : [],
  };

  if (!cloned.settings.base_completed_ihsans) {
    cloned.settings.base_completed_ihsans = String(DEFAULT_BASE_COMPLETED_IHSANS);
  }
  if (!cloned.settings.inquiry_phone) {
    cloned.settings.inquiry_phone = DEFAULT_INQUIRY_PHONE;
  }
  if (!cloned.settings.whatsapp_acceptance_template) {
    cloned.settings.whatsapp_acceptance_template = DEFAULT_WHATSAPP_TEMPLATE;
  }
  if (!cloned.settings.session_secret) {
    cloned.settings.session_secret = getDefaultSessionSecret();
  }
  if (!cloned.settings.admin_password_hash) {
    const initialPassword = process.env.ADMIN_PASSWORD?.trim() || 'nakun2026';
    cloned.settings.admin_password_hash = hashPasswordRaw(initialPassword);
  }
  return cloned;
}

function hasNetlifyBlobsContext(): boolean {
  const g = globalThis as unknown as { netlifyBlobsContext?: unknown };
  return Boolean(g.netlifyBlobsContext || process.env.NETLIFY_BLOBS_CONTEXT);
}

async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Timeout after ${ms}ms (${label})`));
        }, ms);
      }),
    ]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

const fastFetch: typeof fetch = (input, init) => {
  const timeoutSignal = AbortSignal.timeout(2200);
  const signal =
    init?.signal && typeof AbortSignal.any === 'function'
      ? AbortSignal.any([init.signal, timeoutSignal])
      : timeoutSignal;
  return fetch(input, { ...init, signal });
};

function getLocalFileCandidates(): Array<{
  path: string;
  kind: 'local-file' | 'tmp-file';
}> {
  return [
    {
      path: path.join(process.cwd(), 'data', 'nakun-alsabab.json'),
      kind: 'local-file',
    },
    {
      path: path.join(os.tmpdir(), 'nakun-alsabab.json'),
      kind: 'tmp-file',
    },
  ];
}

function getOrCreateSeededMemoryState(): StoreState {
  if (!globalForStore.__nakunMemState) {
    globalForStore.__nakunMemState = createInitialState();
  }
  return ensureStateDefaults(globalForStore.__nakunMemState);
}

function readLocalFileState(): StoreState {
  for (const candidate of getLocalFileCandidates()) {
    try {
      if (fs.existsSync(candidate.path)) {
        const raw = fs.readFileSync(candidate.path, 'utf8');
        const parsed = JSON.parse(raw) as StoreState;
        const normalized = ensureStateDefaults(parsed);
        globalForStore.__nakunMemState = normalized;
        globalForStore.__nakunActiveBackend = candidate.kind;
        return normalized;
      }
    } catch {
      // try next path
    }
  }

  const seeded = getOrCreateSeededMemoryState();
  writeLocalFileState(seeded);
  return seeded;
}

function writeLocalFileState(state: StoreState): void {
  globalForStore.__nakunMemState = state;
  const serialized = JSON.stringify(state, null, 2);

  for (const candidate of getLocalFileCandidates()) {
    try {
      const dir = path.dirname(candidate.path);
      fs.mkdirSync(dir, { recursive: true });
      const tmpPath = `${candidate.path}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmpPath, serialized, 'utf8');
      fs.renameSync(tmpPath, candidate.path);
      globalForStore.__nakunActiveBackend = candidate.kind;
      return;
    } catch {
      // try next writable location
    }
  }
  globalForStore.__nakunActiveBackend = 'memory';
}

async function runWithLocalMutex<T>(fn: () => Promise<T> | T): Promise<T> {
  const prev = globalForStore.__nakunLocalQueue ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  globalForStore.__nakunLocalQueue = prev.then(() => next, () => next);
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

async function readState(): Promise<StoreState> {
  if (hasNetlifyBlobsContext()) {
    try {
      const store = getStore({
        name: BLOB_STORE_NAME,
        fetch: fastFetch,
      });
      const data = await withTimeout(
        store.get(BLOB_KEY, { type: 'json' }),
        3500,
        'blobs-read'
      );
      globalForStore.__nakunActiveBackend = 'netlify-blobs';
      globalForStore.__nakunLastBlobsError = null;
      if (data) {
        const normalized = ensureStateDefaults(data as StoreState);
        globalForStore.__nakunMemState = normalized;
        return normalized;
      }
      // Do not block GET / with a write if Blobs is empty; return deterministic initial state
      return getOrCreateSeededMemoryState();
    } catch (err) {
      const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
      globalForStore.__nakunLastBlobsError = msg;
      console.warn('[nakun-db] Netlify Blobs read fallback:', msg);
    }
  }

  return runWithLocalMutex(() => readLocalFileState());
}

async function mutateState<T>(
  mutator: (state: StoreState) => { result: T; persist?: boolean }
): Promise<T> {
  if (hasNetlifyBlobsContext()) {
    try {
      let store;
      try {
        store = getStore({
          name: BLOB_STORE_NAME,
          consistency: 'strong',
          fetch: fastFetch,
        });
      } catch {
        store = getStore({
          name: BLOB_STORE_NAME,
          fetch: fastFetch,
        });
      }

      const maxAttempts = 3;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        let entry: { data: unknown; etag?: string } | null = null;
        try {
          entry = await withTimeout(
            store.getWithMetadata(BLOB_KEY, { type: 'json' }),
            3500,
            'blobs-mutate-read'
          );
        } catch (err) {
          const errName = err instanceof Error ? err.name : '';
          if (errName === 'BlobsConsistencyError') {
            store = getStore({ name: BLOB_STORE_NAME, fetch: fastFetch });
            entry = await withTimeout(
              store.getWithMetadata(BLOB_KEY, { type: 'json' }),
              3500,
              'blobs-mutate-read-eventual'
            );
          } else {
            throw err;
          }
        }

        const hadExisting = Boolean(entry?.data);
        const current = hadExisting
          ? ensureStateDefaults(entry!.data as StoreState)
          : createInitialState();

        const { result, persist = true } = mutator(current);
        if (!persist && hadExisting) {
          globalForStore.__nakunActiveBackend = 'netlify-blobs';
          globalForStore.__nakunLastBlobsError = null;
          return result;
        }

        const writeRes =
          hadExisting && entry?.etag
            ? await withTimeout(
                store.setJSON(BLOB_KEY, current, { onlyIfMatch: entry.etag }),
                4000,
                'blobs-mutate-write'
              )
            : await withTimeout(
                store.setJSON(BLOB_KEY, current, { onlyIfNew: true }),
                4000,
                'blobs-mutate-init'
              );

        if (writeRes.modified) {
          globalForStore.__nakunMemState = current;
          globalForStore.__nakunActiveBackend = 'netlify-blobs';
          globalForStore.__nakunLastBlobsError = null;
          return result;
        }
      }
      throw new Error(
        'تعذّر حفظ التعديلات بسبب ضغط الطلبات المتزامنة، يرجى المحاولة مجدداً.'
      );
    } catch (err) {
      if (err instanceof RegistrationError) {
        throw err;
      }
      const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
      globalForStore.__nakunLastBlobsError = msg;
      console.warn('[nakun-db] Netlify Blobs mutate fallback:', msg);
    }
  }

  return runWithLocalMutex(() => {
    const state = readLocalFileState();
    const { result, persist = true } = mutator(state);
    if (persist) {
      writeLocalFileState(state);
    }
    return result;
  });
}

export function getStorageDiagnostics(): {
  hasBlobsContext: boolean;
  activeBackend: string;
  lastBlobsError: string | null;
} {
  return {
    hasBlobsContext: hasNetlifyBlobsContext(),
    activeBackend: globalForStore.__nakunActiveBackend || 'uninitialized',
    lastBlobsError: globalForStore.__nakunLastBlobsError ?? null,
  };
}

function attachStats(
  ihsan: StoredIhsan,
  registrations: StoredRegistration[]
): IhsanRecord {
  let approved = 0;
  let pending = 0;
  let rejected = 0;

  for (const reg of registrations) {
    if (reg.ihsan_id !== ihsan.id) continue;
    if (reg.status === 'approved') approved++;
    else if (reg.status === 'pending') pending++;
    else if (reg.status === 'rejected') rejected++;
  }

  const active = approved + pending;
  const remaining = Math.max(0, ihsan.max_volunteers - active);
  const isFull =
    remaining <= 0 || ihsan.status === 'closed' || ihsan.manual_closed === 1;

  return {
    ...ihsan,
    active_count: active,
    approved_count: approved,
    pending_count: pending,
    rejected_count: rejected,
    remaining_seats: remaining,
    is_full: isFull,
  };
}

export async function getSetting(key: string, fallback = ''): Promise<string> {
  const state = await readState();
  return state.settings[key] !== undefined ? state.settings[key] : fallback;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await mutateState((state) => {
    state.settings[key] = value;
    return { result: undefined };
  });
}

export async function getSettings(): Promise<SiteSettings> {
  const state = await readState();
  const base = Number(
    state.settings.base_completed_ihsans ?? DEFAULT_BASE_COMPLETED_IHSANS
  );
  return {
    base_completed_ihsans: Number.isFinite(base)
      ? base
      : DEFAULT_BASE_COMPLETED_IHSANS,
    inquiry_phone: state.settings.inquiry_phone || DEFAULT_INQUIRY_PHONE,
    whatsapp_acceptance_template:
      state.settings.whatsapp_acceptance_template || DEFAULT_WHATSAPP_TEMPLATE,
  };
}

export async function updateSettings(input: {
  base_completed_ihsans?: number;
  inquiry_phone?: string;
  whatsapp_acceptance_template?: string;
  new_password?: string;
}): Promise<SiteSettings> {
  return mutateState((state) => {
    if (
      typeof input.base_completed_ihsans === 'number' &&
      Number.isFinite(input.base_completed_ihsans) &&
      input.base_completed_ihsans >= 0
    ) {
      state.settings.base_completed_ihsans = String(
        Math.floor(input.base_completed_ihsans)
      );
    }
    if (typeof input.inquiry_phone === 'string' && input.inquiry_phone.trim()) {
      state.settings.inquiry_phone = input.inquiry_phone.trim();
    }
    if (
      typeof input.whatsapp_acceptance_template === 'string' &&
      input.whatsapp_acceptance_template.trim()
    ) {
      state.settings.whatsapp_acceptance_template =
        input.whatsapp_acceptance_template;
    }
    if (
      typeof input.new_password === 'string' &&
      input.new_password.trim().length >= 4
    ) {
      state.settings.admin_password_hash = hashPasswordRaw(
        input.new_password.trim()
      );
    }

    const base = Number(
      state.settings.base_completed_ihsans ?? DEFAULT_BASE_COMPLETED_IHSANS
    );
    return {
      result: {
        base_completed_ihsans: Number.isFinite(base)
          ? base
          : DEFAULT_BASE_COMPLETED_IHSANS,
        inquiry_phone: state.settings.inquiry_phone || DEFAULT_INQUIRY_PHONE,
        whatsapp_acceptance_template:
          state.settings.whatsapp_acceptance_template ||
          DEFAULT_WHATSAPP_TEMPLATE,
      },
    };
  });
}

export async function getPublicOverview(): Promise<PublicOverview> {
  const state = await readState();
  const base = Number(
    state.settings.base_completed_ihsans ?? DEFAULT_BASE_COMPLETED_IHSANS
  );
  const completedRows = state.ihsans.filter(
    (i) => i.status === 'completed'
  ).length;
  const totalCompletedIhsans =
    (Number.isFinite(base) ? base : DEFAULT_BASE_COMPLETED_IHSANS) +
    completedRows;

  const openRows = state.ihsans
    .filter((i) => i.status === 'open')
    .sort((a, b) => {
      const dateCmp = a.event_date.localeCompare(b.event_date);
      return dateCmp !== 0 ? dateCmp : a.ihsan_number - b.ihsan_number;
    });

  let activeList = openRows.map((i) => attachStats(i, state.registrations));

  if (activeList.length === 0) {
    const latestClosed = state.ihsans
      .filter((i) => i.status === 'closed')
      .sort((a, b) => {
        const updCmp = b.updated_at.localeCompare(a.updated_at);
        return updCmp !== 0 ? updCmp : b.ihsan_number - a.ihsan_number;
      })
      .slice(0, 1);
    activeList = latestClosed.map((i) => attachStats(i, state.registrations));
  }

  return {
    totalCompletedIhsans,
    openOrLatestIhsans: activeList,
    inquiryPhone: state.settings.inquiry_phone || DEFAULT_INQUIRY_PHONE,
  };
}

const STATUS_ORDER: Record<IhsanStatus, number> = {
  open: 0,
  closed: 1,
  draft: 2,
  completed: 3,
};

export async function listAllIhsansWithStats(): Promise<IhsanRecord[]> {
  const state = await readState();
  return [...state.ihsans]
    .sort((a, b) => {
      const sCmp = (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9);
      return sCmp !== 0 ? sCmp : b.ihsan_number - a.ihsan_number;
    })
    .map((i) => attachStats(i, state.registrations));
}

export async function getIhsanById(id: number): Promise<IhsanRecord | null> {
  const state = await readState();
  const found = state.ihsans.find((i) => i.id === id);
  return found ? attachStats(found, state.registrations) : null;
}

export async function getIhsanWithRegistrations(id: number): Promise<{
  ihsan: IhsanRecord;
  registrations: RegistrationRecord[];
} | null> {
  const state = await readState();
  const found = state.ihsans.find((i) => i.id === id);
  if (!found) return null;

  const regsForIhsan = state.registrations
    .filter((r) => r.ihsan_id === id)
    .sort((a, b) => {
      const cCmp = a.created_at.localeCompare(b.created_at);
      return cCmp !== 0 ? cCmp : a.id - b.id;
    })
    .map((r) => {
      const priorApprovedCount = state.registrations.filter(
        (other) =>
          other.phone_normalized === r.phone_normalized &&
          other.status === 'approved' &&
          other.ihsan_id !== r.ihsan_id
      ).length;
      return {
        ...r,
        prior_approved_count: priorApprovedCount,
      };
    });

  return {
    ihsan: attachStats(found, state.registrations),
    registrations: regsForIhsan,
  };
}

export interface CreateIhsanInput {
  ihsan_number: number;
  title: string;
  category: IhsanCategory;
  description: string;
  event_date: string;
  gathering_time: string;
  end_time?: string | null;
  location_name: string;
  gathering_point?: string | null;
  maps_url?: string | null;
  transport_note: string;
  meal_note?: string | null;
  max_volunteers: number;
  status?: IhsanStatus;
}

export async function createIhsan(input: CreateIhsanInput): Promise<IhsanRecord> {
  return mutateState((state) => {
    const dup = state.ihsans.some((i) => i.ihsan_number === input.ihsan_number);
    if (dup) {
      throw new Error('UNIQUE constraint failed: ihsans.ihsan_number');
    }

    const now = nowSqliteIso();
    const status: IhsanStatus = input.status || 'open';
    const manualClosed = status === 'closed' ? 1 : 0;

    const newIhsan: StoredIhsan = {
      id: state.nextIhsanId++,
      ihsan_number: input.ihsan_number,
      title: input.title.trim(),
      category: input.category,
      description: input.description.trim(),
      event_date: input.event_date,
      gathering_time: input.gathering_time.trim(),
      end_time: input.end_time?.trim() || null,
      location_name: input.location_name.trim(),
      gathering_point: input.gathering_point?.trim() || null,
      maps_url: input.maps_url?.trim() || null,
      transport_note: input.transport_note.trim(),
      meal_note: input.meal_note?.trim() || null,
      max_volunteers: input.max_volunteers,
      status,
      manual_closed: manualClosed,
      created_at: now,
      updated_at: now,
    };

    state.ihsans.push(newIhsan);
    return { result: attachStats(newIhsan, state.registrations) };
  });
}

export async function updateIhsan(
  id: number,
  input: Partial<CreateIhsanInput> & { manual_closed?: number }
): Promise<IhsanRecord | null> {
  return mutateState((state) => {
    const existing = state.ihsans.find((i) => i.id === id);
    if (!existing) {
      return { result: null, persist: false };
    }

    if (
      input.ihsan_number !== undefined &&
      input.ihsan_number !== existing.ihsan_number &&
      state.ihsans.some((i) => i.id !== id && i.ihsan_number === input.ihsan_number)
    ) {
      throw new Error('UNIQUE constraint failed: ihsans.ihsan_number');
    }

    const nextStatus = input.status ?? existing.status;
    let nextManualClosed =
      typeof input.manual_closed === 'number'
        ? input.manual_closed
        : existing.manual_closed;

    if (input.status === 'open') {
      nextManualClosed = 0;
    } else if (input.status === 'closed') {
      nextManualClosed = 1;
    }

    existing.ihsan_number = input.ihsan_number ?? existing.ihsan_number;
    if (input.title !== undefined) existing.title = input.title.trim();
    if (input.category !== undefined) existing.category = input.category;
    if (input.description !== undefined)
      existing.description = input.description.trim();
    if (input.event_date !== undefined) existing.event_date = input.event_date;
    if (input.gathering_time !== undefined)
      existing.gathering_time = input.gathering_time.trim();
    if (input.end_time !== undefined)
      existing.end_time = input.end_time?.trim() || null;
    if (input.location_name !== undefined)
      existing.location_name = input.location_name.trim();
    if (input.gathering_point !== undefined)
      existing.gathering_point = input.gathering_point?.trim() || null;
    if (input.maps_url !== undefined)
      existing.maps_url = input.maps_url?.trim() || null;
    if (input.transport_note !== undefined)
      existing.transport_note = input.transport_note.trim();
    if (input.meal_note !== undefined)
      existing.meal_note = input.meal_note?.trim() || null;
    if (input.max_volunteers !== undefined)
      existing.max_volunteers = input.max_volunteers;

    existing.status = nextStatus;
    existing.manual_closed = nextManualClosed;
    existing.updated_at = nowSqliteIso();

    const stats = attachStats(existing, state.registrations);
    if (
      existing.status === 'open' &&
      existing.manual_closed === 0 &&
      stats.active_count >= existing.max_volunteers
    ) {
      existing.status = 'closed';
      existing.updated_at = nowSqliteIso();
      return { result: attachStats(existing, state.registrations) };
    }

    return { result: stats };
  });
}

export async function deleteIhsan(id: number): Promise<boolean> {
  return mutateState((state) => {
    const before = state.ihsans.length;
    state.ihsans = state.ihsans.filter((i) => i.id !== id);
    if (state.ihsans.length === before) {
      return { result: false, persist: false };
    }
    state.registrations = state.registrations.filter((r) => r.ihsan_id !== id);
    return { result: true };
  });
}

export async function registerVolunteerAtomic(
  ihsanId: number,
  fullNameRaw: string,
  phoneRaw: string
): Promise<{
  registration: RegistrationRecord;
  ihsan: IhsanRecord;
  isNowFull: boolean;
}> {
  const fullName = fullNameRaw.replace(/\s+/g, ' ').trim();
  if (fullName.length < 3) {
    throw new RegistrationError('INVALID', 'يرجى كتابة الاسم الكامل بشكل واضح.');
  }

  const phoneCheck = normalizePhone(phoneRaw);
  if (!phoneCheck.valid) {
    throw new RegistrationError(
      'INVALID',
      phoneCheck.error || 'يرجى التأكد من رقم الهاتف.'
    );
  }

  return mutateState((state) => {
    const ihsan = state.ihsans.find((i) => i.id === ihsanId);
    if (!ihsan) {
      throw new RegistrationError('NOT_FOUND', 'الإحسان غير موجود.');
    }

    if (ihsan.status !== 'open' || ihsan.manual_closed === 1) {
      throw new RegistrationError(
        'CLOSED',
        'عذراً، انتهى التسجيل لهذا الإحسان. نراكم في الإحسان القادم بإذن الله.'
      );
    }

    const dup = state.registrations.some(
      (r) =>
        r.ihsan_id === ihsanId && r.phone_normalized === phoneCheck.normalized
    );
    if (dup) {
      throw new RegistrationError(
        'DUPLICATE',
        'تم تقديم طلب بهذا الرقم مسبقاً لهذا الإحسان؛ سنتواصل مع المقبولين عبر الواتساب.'
      );
    }

    const activeCount = state.registrations.filter(
      (r) =>
        r.ihsan_id === ihsanId &&
        (r.status === 'pending' || r.status === 'approved')
    ).length;

    if (activeCount >= ihsan.max_volunteers) {
      ihsan.status = 'closed';
      ihsan.updated_at = nowSqliteIso();
      throw new RegistrationError(
        'FULL',
        'عذراً، اكتمل العدد المطلوب لهذا الإحسان للتو. سيكون لكم فرصة في الإحسان القادم بإذن الله.'
      );
    }

    const newReg: StoredRegistration = {
      id: state.nextRegistrationId++,
      ihsan_id: ihsanId,
      full_name: fullName,
      phone_raw: phoneRaw.trim(),
      phone_normalized: phoneCheck.normalized,
      status: 'pending',
      whatsapp_sent_at: null,
      admin_note: null,
      created_at: nowSqliteIso(),
    };

    state.registrations.push(newReg);

    const newActiveCount = activeCount + 1;
    const isNowFull = newActiveCount >= ihsan.max_volunteers;
    if (isNowFull) {
      ihsan.status = 'closed';
      ihsan.updated_at = nowSqliteIso();
    }

    return {
      result: {
        registration: { ...newReg },
        ihsan: attachStats(ihsan, state.registrations),
        isNowFull,
      },
    };
  });
}

export async function addManualRegistration(
  ihsanId: number,
  fullNameRaw: string,
  phoneRaw: string,
  status: RegistrationStatus = 'approved'
): Promise<RegistrationRecord> {
  const fullName = fullNameRaw.replace(/\s+/g, ' ').trim();
  if (fullName.length < 2) {
    throw new RegistrationError('INVALID', 'يرجى كتابة الاسم.');
  }
  const phoneCheck = normalizePhone(phoneRaw);
  if (!phoneCheck.valid) {
    throw new RegistrationError(
      'INVALID',
      phoneCheck.error || 'رقم الهاتف غير صالح.'
    );
  }

  return mutateState((state) => {
    const ihsan = state.ihsans.find((i) => i.id === ihsanId);
    if (!ihsan) {
      throw new RegistrationError('NOT_FOUND', 'الإحسان غير موجود.');
    }

    const dup = state.registrations.some(
      (r) =>
        r.ihsan_id === ihsanId && r.phone_normalized === phoneCheck.normalized
    );
    if (dup) {
      throw new RegistrationError(
        'DUPLICATE',
        'هذا الرقم مسجل مسبقاً في هذا الإحسان.'
      );
    }

    const newReg: StoredRegistration = {
      id: state.nextRegistrationId++,
      ihsan_id: ihsanId,
      full_name: fullName,
      phone_raw: phoneRaw.trim(),
      phone_normalized: phoneCheck.normalized,
      status,
      whatsapp_sent_at: null,
      admin_note: null,
      created_at: nowSqliteIso(),
    };

    state.registrations.push(newReg);
    return { result: { ...newReg } };
  });
}

function reevaluateIhsanCapacity(
  ihsan: StoredIhsan,
  registrations: StoredRegistration[]
): void {
  if (ihsan.manual_closed !== 0) return;
  const stats = attachStats(ihsan, registrations);
  if (ihsan.status === 'closed' && stats.active_count < ihsan.max_volunteers) {
    ihsan.status = 'open';
    ihsan.updated_at = nowSqliteIso();
  } else if (
    ihsan.status === 'open' &&
    stats.active_count >= ihsan.max_volunteers
  ) {
    ihsan.status = 'closed';
    ihsan.updated_at = nowSqliteIso();
  }
}

export async function updateRegistration(
  id: number,
  input: {
    status?: RegistrationStatus;
    markWhatsappSent?: boolean;
    admin_note?: string | null;
  }
): Promise<RegistrationRecord | null> {
  return mutateState((state) => {
    const existing = state.registrations.find((r) => r.id === id);
    if (!existing) {
      return { result: null, persist: false };
    }

    if (input.status !== undefined) {
      existing.status = input.status;
    }
    if (input.markWhatsappSent) {
      existing.whatsapp_sent_at = new Date().toISOString();
    }
    if (input.admin_note !== undefined) {
      existing.admin_note = input.admin_note;
    }

    const ihsan = state.ihsans.find((i) => i.id === existing.ihsan_id);
    if (ihsan) {
      reevaluateIhsanCapacity(ihsan, state.registrations);
    }

    return { result: { ...existing } };
  });
}

export async function deleteRegistration(id: number): Promise<boolean> {
  return mutateState((state) => {
    const existing = state.registrations.find((r) => r.id === id);
    if (!existing) {
      return { result: false, persist: false };
    }

    state.registrations = state.registrations.filter((r) => r.id !== id);
    const ihsan = state.ihsans.find((i) => i.id === existing.ihsan_id);
    if (ihsan) {
      reevaluateIhsanCapacity(ihsan, state.registrations);
    }
    return { result: true };
  });
}
