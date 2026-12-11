import fs from 'node:fs';
import path from 'node:path';
import { randomBytes, scryptSync } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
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

function toPlain<T>(row: unknown): T {
  if (!row || typeof row !== 'object') return row as T;
  return { ...(row as Record<string, unknown>) } as T;
}

function hashPasswordRaw(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function getNextSaturdayIso(): string {
  const now = new Date();
  const daysUntilSat = ((6 - now.getUTCDay() + 7) % 7) || 7;
  const target = new Date(now.getTime() + daysUntilSat * 86400000);
  return target.toISOString().slice(0, 10);
}

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'nakun-alsabab.sqlite');

const globalForDb = globalThis as unknown as {
  __nakunDb?: DatabaseSync;
  __nakunDbInit?: boolean;
};

export function getDb(): DatabaseSync {
  if (!globalForDb.__nakunDb) {
    fs.mkdirSync(DB_DIR, { recursive: true });
    const db = new DatabaseSync(DB_PATH);
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
      PRAGMA busy_timeout = 5000;
    `);
    globalForDb.__nakunDb = db;
  }

  if (!globalForDb.__nakunDbInit) {
    initSchemaAndSeed(globalForDb.__nakunDb);
    globalForDb.__nakunDbInit = true;
  }

  return globalForDb.__nakunDb;
}

function initSchemaAndSeed(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ihsans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ihsan_number INTEGER NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      event_date TEXT NOT NULL,
      gathering_time TEXT NOT NULL,
      end_time TEXT,
      location_name TEXT NOT NULL,
      gathering_point TEXT,
      maps_url TEXT,
      transport_note TEXT NOT NULL,
      meal_note TEXT,
      max_volunteers INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      manual_closed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ihsan_id INTEGER NOT NULL REFERENCES ihsans(id) ON DELETE CASCADE,
      full_name TEXT NOT NULL,
      phone_raw TEXT NOT NULL,
      phone_normalized TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      whatsapp_sent_at TEXT,
      admin_note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(ihsan_id, phone_normalized)
    );

    CREATE INDEX IF NOT EXISTS idx_registrations_ihsan ON registrations(ihsan_id);
    CREATE INDEX IF NOT EXISTS idx_registrations_phone ON registrations(phone_normalized);
  `);

  const upsertDefault = db.prepare(
    'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)'
  );

  upsertDefault.run('base_completed_ihsans', String(DEFAULT_BASE_COMPLETED_IHSANS));
  upsertDefault.run('inquiry_phone', DEFAULT_INQUIRY_PHONE);
  upsertDefault.run('whatsapp_acceptance_template', DEFAULT_WHATSAPP_TEMPLATE);
  upsertDefault.run('session_secret', randomBytes(32).toString('hex'));

  const initialPassword = process.env.ADMIN_PASSWORD?.trim() || 'nakun2026';
  upsertDefault.run('admin_password_hash', hashPasswordRaw(initialPassword));

  // Seed initial sample Ihsan 83 only if the table is completely empty
  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM ihsans').get() as { cnt: number };
  if (Number(countRow?.cnt ?? 0) === 0) {
    const sampleDate = getNextSaturdayIso();
    const insertIhsan = db.prepare(`
      INSERT INTO ihsans (
        ihsan_number, title, category, description, event_date,
        gathering_time, end_time, location_name, gathering_point,
        maps_url, transport_note, meal_note, max_volunteers, status, manual_closed
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', 0)
    `);
    const info = insertIhsan.run(
      83,
      'كسوة وألعاب ووجبة مع الأطفال الأيتام',
      'children',
      'رح نكون مع الأطفال في محل الملابس لنساعدهم باختيار كسوتهم، وبعدها نلعب ونلون معهم، ونتناول وجبة الطعام سوا ونوزع هدايا من القلب للقلب.',
      sampleDate,
      '03:00 مساءً',
      '06:30 مساءً',
      'أڤينيو مول — الصويفية',
      'داخل المول — عند مدينة الألعاب الطابق الثالث',
      'https://maps.app.goo.gl/M2dBr4F1NtKiwwYi6?g_st=ic',
      'غير مؤمنة — يرجى التوجه مباشرة إلى الموقع',
      'وجبتك ووجبة الطفل مؤمنة، ورح تعرفونا من فيستاتنا المميزة باللون البرتقالي',
      20
    );

    const ihsanId = Number(info.lastInsertRowid);
    const insertReg = db.prepare(`
      INSERT INTO registrations (
        ihsan_id, full_name, phone_raw, phone_normalized, status, whatsapp_sent_at
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertReg.run(
      ihsanId,
      'سارة محمد الحسن',
      '0791234567',
      '962791234567',
      'approved',
      new Date().toISOString()
    );
    insertReg.run(
      ihsanId,
      'عمر خالد الزعبي',
      '0787654321',
      '962787654321',
      'pending',
      null
    );
  }
}

function attachStats(row: Record<string, unknown>): IhsanRecord {
  const plain = toPlain<Record<string, unknown>>(row);
  const maxV = Number(plain.max_volunteers ?? 0);
  const approved = Number(plain.approved_count ?? 0);
  const pending = Number(plain.pending_count ?? 0);
  const rejected = Number(plain.rejected_count ?? 0);
  const active = approved + pending;
  const remaining = Math.max(0, maxV - active);
  const status = String(plain.status) as IhsanStatus;
  const manualClosed = Number(plain.manual_closed ?? 0);
  const isFull = remaining <= 0 || status === 'closed' || manualClosed === 1;

  return {
    id: Number(plain.id),
    ihsan_number: Number(plain.ihsan_number),
    title: String(plain.title),
    category: String(plain.category) as IhsanCategory,
    description: String(plain.description),
    event_date: String(plain.event_date),
    gathering_time: String(plain.gathering_time),
    end_time: plain.end_time ? String(plain.end_time) : null,
    location_name: String(plain.location_name),
    gathering_point: plain.gathering_point ? String(plain.gathering_point) : null,
    maps_url: plain.maps_url ? String(plain.maps_url) : null,
    transport_note: String(plain.transport_note),
    meal_note: plain.meal_note ? String(plain.meal_note) : null,
    max_volunteers: maxV,
    status,
    manual_closed: manualClosed,
    created_at: String(plain.created_at),
    updated_at: String(plain.updated_at),
    active_count: active,
    approved_count: approved,
    pending_count: pending,
    rejected_count: rejected,
    remaining_seats: remaining,
    is_full: isFull,
  };
}

const IHSAN_WITH_STATS_SQL = `
  SELECT
    i.*,
    COALESCE(SUM(CASE WHEN r.status = 'approved' THEN 1 ELSE 0 END), 0) AS approved_count,
    COALESCE(SUM(CASE WHEN r.status = 'pending' THEN 1 ELSE 0 END), 0) AS pending_count,
    COALESCE(SUM(CASE WHEN r.status = 'rejected' THEN 1 ELSE 0 END), 0) AS rejected_count
  FROM ihsans i
  LEFT JOIN registrations r ON r.ihsan_id = i.id
`;

export function getSetting(key: string, fallback = ''): string {
  const db = getDb();
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as
    | { value: string }
    | undefined;
  return row ? String(row.value) : fallback;
}

export function setSetting(key: string, value: string): void {
  const db = getDb();
  db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, value);
}

export function getSettings(): SiteSettings {
  const base = Number(
    getSetting('base_completed_ihsans', String(DEFAULT_BASE_COMPLETED_IHSANS))
  );
  return {
    base_completed_ihsans: Number.isFinite(base) ? base : DEFAULT_BASE_COMPLETED_IHSANS,
    inquiry_phone: getSetting('inquiry_phone', DEFAULT_INQUIRY_PHONE),
    whatsapp_acceptance_template: getSetting(
      'whatsapp_acceptance_template',
      DEFAULT_WHATSAPP_TEMPLATE
    ),
  };
}

export function updateSettings(input: {
  base_completed_ihsans?: number;
  inquiry_phone?: string;
  whatsapp_acceptance_template?: string;
  new_password?: string;
}): SiteSettings {
  if (
    typeof input.base_completed_ihsans === 'number' &&
    Number.isFinite(input.base_completed_ihsans) &&
    input.base_completed_ihsans >= 0
  ) {
    setSetting('base_completed_ihsans', String(Math.floor(input.base_completed_ihsans)));
  }
  if (typeof input.inquiry_phone === 'string' && input.inquiry_phone.trim()) {
    setSetting('inquiry_phone', input.inquiry_phone.trim());
  }
  if (
    typeof input.whatsapp_acceptance_template === 'string' &&
    input.whatsapp_acceptance_template.trim()
  ) {
    setSetting('whatsapp_acceptance_template', input.whatsapp_acceptance_template);
  }
  if (typeof input.new_password === 'string' && input.new_password.trim().length >= 4) {
    setSetting('admin_password_hash', hashPasswordRaw(input.new_password.trim()));
  }
  return getSettings();
}

export function getPublicOverview(): PublicOverview {
  const db = getDb();
  const settings = getSettings();

  const completedRow = db
    .prepare(`SELECT COUNT(*) AS cnt FROM ihsans WHERE status = 'completed'`)
    .get() as { cnt: number };

  const totalCompletedIhsans =
    settings.base_completed_ihsans + Number(completedRow?.cnt ?? 0);

  const openRows = db
    .prepare(
      `${IHSAN_WITH_STATS_SQL} WHERE i.status = 'open' GROUP BY i.id ORDER BY i.event_date ASC, i.ihsan_number ASC`
    )
    .all() as Record<string, unknown>[];

  let activeList = openRows.map(attachStats);

  if (activeList.length === 0) {
    const latestClosedRows = db
      .prepare(
        `${IHSAN_WITH_STATS_SQL} WHERE i.status = 'closed' GROUP BY i.id ORDER BY i.updated_at DESC, i.ihsan_number DESC LIMIT 1`
      )
      .all() as Record<string, unknown>[];
    activeList = latestClosedRows.map(attachStats);
  }

  return {
    totalCompletedIhsans,
    openOrLatestIhsans: activeList,
    inquiryPhone: settings.inquiry_phone,
  };
}

export function listAllIhsansWithStats(): IhsanRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `${IHSAN_WITH_STATS_SQL} GROUP BY i.id ORDER BY CASE i.status WHEN 'open' THEN 0 WHEN 'closed' THEN 1 WHEN 'draft' THEN 2 ELSE 3 END, i.ihsan_number DESC`
    )
    .all() as Record<string, unknown>[];
  return rows.map(attachStats);
}

export function getIhsanById(id: number): IhsanRecord | null {
  const db = getDb();
  const row = db
    .prepare(`${IHSAN_WITH_STATS_SQL} WHERE i.id = ? GROUP BY i.id`)
    .get(id) as Record<string, unknown> | undefined;
  return row ? attachStats(row) : null;
}

export function getIhsanWithRegistrations(id: number): {
  ihsan: IhsanRecord;
  registrations: RegistrationRecord[];
} | null {
  const ihsan = getIhsanById(id);
  if (!ihsan) return null;

  const db = getDb();
  const rows = db
    .prepare(
      `
      SELECT
        r.*,
        (
          SELECT COUNT(*)
          FROM registrations r2
          WHERE r2.phone_normalized = r.phone_normalized
            AND r2.status = 'approved'
            AND r2.ihsan_id != r.ihsan_id
        ) AS prior_approved_count
      FROM registrations r
      WHERE r.ihsan_id = ?
      ORDER BY r.created_at ASC, r.id ASC
    `
    )
    .all(id) as Record<string, unknown>[];

  const registrations: RegistrationRecord[] = rows.map((row) => {
    const p = toPlain<Record<string, unknown>>(row);
    return {
      id: Number(p.id),
      ihsan_id: Number(p.ihsan_id),
      full_name: String(p.full_name),
      phone_raw: String(p.phone_raw),
      phone_normalized: String(p.phone_normalized),
      status: String(p.status) as RegistrationStatus,
      whatsapp_sent_at: p.whatsapp_sent_at ? String(p.whatsapp_sent_at) : null,
      admin_note: p.admin_note ? String(p.admin_note) : null,
      created_at: String(p.created_at),
      prior_approved_count: Number(p.prior_approved_count ?? 0),
    };
  });

  return { ihsan, registrations };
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

export function createIhsan(input: CreateIhsanInput): IhsanRecord {
  const db = getDb();
  const status: IhsanStatus = input.status || 'open';
  const manualClosed = status === 'closed' ? 1 : 0;
  const info = db
    .prepare(
      `
      INSERT INTO ihsans (
        ihsan_number, title, category, description, event_date,
        gathering_time, end_time, location_name, gathering_point,
        maps_url, transport_note, meal_note, max_volunteers, status, manual_closed
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `
    )
    .run(
      input.ihsan_number,
      input.title.trim(),
      input.category,
      input.description.trim(),
      input.event_date,
      input.gathering_time.trim(),
      input.end_time?.trim() || null,
      input.location_name.trim(),
      input.gathering_point?.trim() || null,
      input.maps_url?.trim() || null,
      input.transport_note.trim(),
      input.meal_note?.trim() || null,
      input.max_volunteers,
      status,
      manualClosed
    );

  return getIhsanById(Number(info.lastInsertRowid))!;
}

export function updateIhsan(
  id: number,
  input: Partial<CreateIhsanInput> & { manual_closed?: number }
): IhsanRecord | null {
  const existing = getIhsanById(id);
  if (!existing) return null;

  const db = getDb();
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

  db.prepare(
    `
    UPDATE ihsans SET
      ihsan_number = ?,
      title = ?,
      category = ?,
      description = ?,
      event_date = ?,
      gathering_time = ?,
      end_time = ?,
      location_name = ?,
      gathering_point = ?,
      maps_url = ?,
      transport_note = ?,
      meal_note = ?,
      max_volunteers = ?,
      status = ?,
      manual_closed = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `
  ).run(
    input.ihsan_number ?? existing.ihsan_number,
    input.title !== undefined ? input.title.trim() : existing.title,
    input.category ?? existing.category,
    input.description !== undefined ? input.description.trim() : existing.description,
    input.event_date ?? existing.event_date,
    input.gathering_time !== undefined
      ? input.gathering_time.trim()
      : existing.gathering_time,
    input.end_time !== undefined ? input.end_time?.trim() || null : existing.end_time,
    input.location_name !== undefined
      ? input.location_name.trim()
      : existing.location_name,
    input.gathering_point !== undefined
      ? input.gathering_point?.trim() || null
      : existing.gathering_point,
    input.maps_url !== undefined ? input.maps_url?.trim() || null : existing.maps_url,
    input.transport_note !== undefined
      ? input.transport_note.trim()
      : existing.transport_note,
    input.meal_note !== undefined ? input.meal_note?.trim() || null : existing.meal_note,
    input.max_volunteers ?? existing.max_volunteers,
    nextStatus,
    nextManualClosed,
    id
  );

  // If max_volunteers increased or reopened, evaluate capacity
  const updated = getIhsanById(id)!;
  if (
    updated.status === 'open' &&
    updated.manual_closed === 0 &&
    updated.active_count >= updated.max_volunteers
  ) {
    db.prepare(
      `UPDATE ihsans SET status = 'closed', updated_at = datetime('now') WHERE id = ?`
    ).run(id);
    return getIhsanById(id)!;
  }

  return updated;
}

export function deleteIhsan(id: number): boolean {
  const db = getDb();
  const res = db.prepare('DELETE FROM ihsans WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function registerVolunteerAtomic(
  ihsanId: number,
  fullNameRaw: string,
  phoneRaw: string
): {
  registration: RegistrationRecord;
  ihsan: IhsanRecord;
  isNowFull: boolean;
} {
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

  const db = getDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const ihsanRow = db.prepare('SELECT * FROM ihsans WHERE id = ?').get(ihsanId) as
      | Record<string, unknown>
      | undefined;

    if (!ihsanRow) {
      throw new RegistrationError('NOT_FOUND', 'الإحسان غير موجود.');
    }

    if (String(ihsanRow.status) !== 'open' || Number(ihsanRow.manual_closed) === 1) {
      throw new RegistrationError(
        'CLOSED',
        'عذراً، انتهى التسجيل لهذا الإحسان. نراكم في الإحسان القادم بإذن الله.'
      );
    }

    const dupRow = db
      .prepare(
        'SELECT id FROM registrations WHERE ihsan_id = ? AND phone_normalized = ?'
      )
      .get(ihsanId, phoneCheck.normalized) as { id: number } | undefined;

    if (dupRow) {
      throw new RegistrationError(
        'DUPLICATE',
        'تم تقديم طلب بهذا الرقم مسبقاً لهذا الإحسان؛ سنتواصل مع المقبولين عبر الواتساب.'
      );
    }

    const countRow = db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM registrations WHERE ihsan_id = ? AND status IN ('pending', 'approved')`
      )
      .get(ihsanId) as { cnt: number };

    const activeCount = Number(countRow?.cnt ?? 0);
    const maxVolunteers = Number(ihsanRow.max_volunteers);

    if (activeCount >= maxVolunteers) {
      db.prepare(
        `UPDATE ihsans SET status = 'closed', updated_at = datetime('now') WHERE id = ?`
      ).run(ihsanId);
      db.exec('COMMIT');
      throw new RegistrationError(
        'FULL',
        'عذراً، اكتمل العدد المطلوب لهذا الإحسان للتو. سيكون لكم فرصة في الإحسان القادم بإذن الله.'
      );
    }

    const insertRes = db
      .prepare(
        `
        INSERT INTO registrations (ihsan_id, full_name, phone_raw, phone_normalized, status)
        VALUES (?, ?, ?, ?, 'pending')
      `
      )
      .run(ihsanId, fullName, phoneRaw.trim(), phoneCheck.normalized);

    const newActiveCount = activeCount + 1;
    const isNowFull = newActiveCount >= maxVolunteers;

    if (isNowFull) {
      db.prepare(
        `UPDATE ihsans SET status = 'closed', updated_at = datetime('now') WHERE id = ?`
      ).run(ihsanId);
    }

    const regRow = db
      .prepare('SELECT * FROM registrations WHERE id = ?')
      .get(Number(insertRes.lastInsertRowid)) as Record<string, unknown>;

    db.exec('COMMIT');

    const plainReg = toPlain<Record<string, unknown>>(regRow);
    const registration: RegistrationRecord = {
      id: Number(plainReg.id),
      ihsan_id: Number(plainReg.ihsan_id),
      full_name: String(plainReg.full_name),
      phone_raw: String(plainReg.phone_raw),
      phone_normalized: String(plainReg.phone_normalized),
      status: String(plainReg.status) as RegistrationStatus,
      whatsapp_sent_at: plainReg.whatsapp_sent_at
        ? String(plainReg.whatsapp_sent_at)
        : null,
      admin_note: plainReg.admin_note ? String(plainReg.admin_note) : null,
      created_at: String(plainReg.created_at),
    };

    return {
      registration,
      ihsan: getIhsanById(ihsanId)!,
      isNowFull,
    };
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // already committed or rolled back
    }
    throw err;
  }
}

export function addManualRegistration(
  ihsanId: number,
  fullNameRaw: string,
  phoneRaw: string,
  status: RegistrationStatus = 'approved'
): RegistrationRecord {
  const fullName = fullNameRaw.replace(/\s+/g, ' ').trim();
  if (fullName.length < 2) {
    throw new RegistrationError('INVALID', 'يرجى كتابة الاسم.');
  }
  const phoneCheck = normalizePhone(phoneRaw);
  if (!phoneCheck.valid) {
    throw new RegistrationError('INVALID', phoneCheck.error || 'رقم الهاتف غير صالح.');
  }
  const ihsan = getIhsanById(ihsanId);
  if (!ihsan) {
    throw new RegistrationError('NOT_FOUND', 'الإحسان غير موجود.');
  }

  const db = getDb();
  const dup = db
    .prepare('SELECT id FROM registrations WHERE ihsan_id = ? AND phone_normalized = ?')
    .get(ihsanId, phoneCheck.normalized);
  if (dup) {
    throw new RegistrationError('DUPLICATE', 'هذا الرقم مسجل مسبقاً في هذا الإحسان.');
  }

  const res = db
    .prepare(
      `INSERT INTO registrations (ihsan_id, full_name, phone_raw, phone_normalized, status) VALUES (?, ?, ?, ?, ?)`
    )
    .run(ihsanId, fullName, phoneRaw.trim(), phoneCheck.normalized, status);

  const row = db
    .prepare('SELECT * FROM registrations WHERE id = ?')
    .get(Number(res.lastInsertRowid)) as Record<string, unknown>;
  const p = toPlain<Record<string, unknown>>(row);
  return {
    id: Number(p.id),
    ihsan_id: Number(p.ihsan_id),
    full_name: String(p.full_name),
    phone_raw: String(p.phone_raw),
    phone_normalized: String(p.phone_normalized),
    status: String(p.status) as RegistrationStatus,
    whatsapp_sent_at: p.whatsapp_sent_at ? String(p.whatsapp_sent_at) : null,
    admin_note: p.admin_note ? String(p.admin_note) : null,
    created_at: String(p.created_at),
  };
}

export function updateRegistration(
  id: number,
  input: {
    status?: RegistrationStatus;
    markWhatsappSent?: boolean;
    admin_note?: string | null;
  }
): RegistrationRecord | null {
  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM registrations WHERE id = ?')
    .get(id) as Record<string, unknown> | undefined;
  if (!existing) return null;

  const nextStatus = input.status ?? (String(existing.status) as RegistrationStatus);
  const nextWhatsappSent = input.markWhatsappSent
    ? new Date().toISOString()
    : existing.whatsapp_sent_at
    ? String(existing.whatsapp_sent_at)
    : null;
  const nextNote =
    input.admin_note !== undefined
      ? input.admin_note
      : existing.admin_note
      ? String(existing.admin_note)
      : null;

  db.prepare(
    `UPDATE registrations SET status = ?, whatsapp_sent_at = ?, admin_note = ? WHERE id = ?`
  ).run(nextStatus, nextWhatsappSent, nextNote, id);

  // Re-evaluate automatic reopen if someone was rejected from a non-manually-closed Ihsan
  const ihsanId = Number(existing.ihsan_id);
  const ihsan = getIhsanById(ihsanId);
  if (
    ihsan &&
    ihsan.manual_closed === 0 &&
    ihsan.status === 'closed' &&
    ihsan.active_count < ihsan.max_volunteers
  ) {
    db.prepare(
      `UPDATE ihsans SET status = 'open', updated_at = datetime('now') WHERE id = ?`
    ).run(ihsanId);
  } else if (
    ihsan &&
    ihsan.manual_closed === 0 &&
    ihsan.status === 'open' &&
    ihsan.active_count >= ihsan.max_volunteers
  ) {
    db.prepare(
      `UPDATE ihsans SET status = 'closed', updated_at = datetime('now') WHERE id = ?`
    ).run(ihsanId);
  }

  const updated = db
    .prepare('SELECT * FROM registrations WHERE id = ?')
    .get(id) as Record<string, unknown>;
  const p = toPlain<Record<string, unknown>>(updated);
  return {
    id: Number(p.id),
    ihsan_id: Number(p.ihsan_id),
    full_name: String(p.full_name),
    phone_raw: String(p.phone_raw),
    phone_normalized: String(p.phone_normalized),
    status: String(p.status) as RegistrationStatus,
    whatsapp_sent_at: p.whatsapp_sent_at ? String(p.whatsapp_sent_at) : null,
    admin_note: p.admin_note ? String(p.admin_note) : null,
    created_at: String(p.created_at),
  };
}

export function deleteRegistration(id: number): boolean {
  const db = getDb();
  const existing = db
    .prepare('SELECT ihsan_id FROM registrations WHERE id = ?')
    .get(id) as { ihsan_id: number } | undefined;
  if (!existing) return false;

  const res = db.prepare('DELETE FROM registrations WHERE id = ?').run(id);
  const ihsan = getIhsanById(Number(existing.ihsan_id));
  if (
    ihsan &&
    ihsan.manual_closed === 0 &&
    ihsan.status === 'closed' &&
    ihsan.active_count < ihsan.max_volunteers
  ) {
    db.prepare(
      `UPDATE ihsans SET status = 'open', updated_at = datetime('now') WHERE id = ?`
    ).run(ihsan.id);
  }

  return Number(res.changes) > 0;
}
