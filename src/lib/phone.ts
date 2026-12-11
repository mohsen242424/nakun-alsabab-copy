import type { IhsanRecord } from './types';

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN_INDIC = '۰۱۲۳۴۵۶۷۸۹';

export function normalizeArabicDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_INDIC.indexOf(d)));
}

export interface NormalizedPhoneResult {
  valid: boolean;
  normalized: string;
  display: string;
  error?: string;
}

export function normalizePhone(raw: string): NormalizedPhoneResult {
  const ascii = normalizeArabicDigits(raw).trim();
  const digitsOnly = ascii.replace(/\D/g, '');

  if (!digitsOnly) {
    return { valid: false, normalized: '', display: '', error: 'يرجى إدخال رقم الهاتف.' };
  }

  let normalized = digitsOnly;
  if (normalized.startsWith('00')) {
    normalized = normalized.slice(2);
  }

  // Handle Jordanian numbers cleanly
  if (normalized.startsWith('96207') && normalized.length === 13) {
    normalized = '962' + normalized.slice(4);
  } else if (normalized.startsWith('07') && normalized.length === 10) {
    normalized = '962' + normalized.slice(1);
  } else if (normalized.startsWith('7') && normalized.length === 9) {
    normalized = '962' + normalized;
  }

  if (normalized.startsWith('9627')) {
    if (normalized.length !== 12) {
      return {
        valid: false,
        normalized: '',
        display: '',
        error: 'رقم الهاتف الأردني يجب أن يتكون من 10 أرقام يبدأ بـ 07.',
      };
    }
    const local = '0' + normalized.slice(3); // 07XXXXXXXX
    const display = `+962 ${local.slice(1, 2)} ${local.slice(2, 6)} ${local.slice(6)}`;
    return { valid: true, normalized, display };
  }

  // Allow valid international mobile numbers (10-15 digits)
  if (normalized.length < 10 || normalized.length > 15) {
    return {
      valid: false,
      normalized: '',
      display: '',
      error: 'يرجى التأكد من صحة رقم الهاتف (مثال: 0791234567).',
    };
  }

  return {
    valid: true,
    normalized,
    display: `+${normalized}`,
  };
}

export function formatPhoneDisplay(normalized: string): string {
  if (normalized.startsWith('9627') && normalized.length === 12) {
    const rest = normalized.slice(3); // 7XXXXXXXX
    return `+962 ${rest.slice(0, 1)} ${rest.slice(1, 5)} ${rest.slice(5)}`;
  }
  return `+${normalized}`;
}

export function formatArabicDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  const dateObj = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  try {
    return new Intl.DateTimeFormat('ar-JO', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(dateObj);
  } catch {
    return isoDate;
  }
}

export function buildWhatsAppAcceptanceMessage(
  template: string,
  fullName: string,
  ihsan: Pick<
    IhsanRecord,
    | 'ihsan_number'
    | 'title'
    | 'event_date'
    | 'gathering_time'
    | 'location_name'
    | 'gathering_point'
    | 'maps_url'
    | 'transport_note'
  >
): string {
  const gatheringPointLine = ihsan.gathering_point?.trim()
    ? `💠 نقطة التجمع: ${ihsan.gathering_point.trim()}\n`
    : '';
  const mapsValue = ihsan.maps_url?.trim() || 'سيتم تزويدكم بالرابط قبل الموعد';

  return template
    .replaceAll('{{name}}', fullName.trim())
    .replaceAll('{{ihsan_number}}', String(ihsan.ihsan_number))
    .replaceAll('{{title}}', ihsan.title)
    .replaceAll('{{date}}', formatArabicDate(ihsan.event_date))
    .replaceAll('{{gathering_time}}', ihsan.gathering_time)
    .replaceAll('{{location_name}}', ihsan.location_name)
    .replaceAll('{{gathering_point}}', ihsan.gathering_point?.trim() || '')
    .replaceAll('{{gathering_point_line}}', gatheringPointLine)
    .replaceAll('{{maps_url}}', mapsValue)
    .replaceAll('{{transport_note}}', ihsan.transport_note);
}

export function buildWhatsAppAcceptanceUrl(
  template: string,
  reg: { full_name: string; phone_normalized: string },
  ihsan: Pick<
    IhsanRecord,
    | 'ihsan_number'
    | 'title'
    | 'event_date'
    | 'gathering_time'
    | 'location_name'
    | 'gathering_point'
    | 'maps_url'
    | 'transport_note'
  >
): string {
  const message = buildWhatsAppAcceptanceMessage(template, reg.full_name, ihsan);
  return `https://wa.me/${reg.phone_normalized}?text=${encodeURIComponent(message)}`;
}

export function buildTelegramAnnouncementText(
  ihsan: Pick<
    IhsanRecord,
    | 'ihsan_number'
    | 'title'
    | 'description'
    | 'event_date'
    | 'gathering_time'
    | 'location_name'
    | 'gathering_point'
    | 'maps_url'
    | 'transport_note'
    | 'meal_note'
    | 'max_volunteers'
  >,
  siteUrl: string,
  inquiryPhone: string
): string {
  const lines: string[] = [
    `حابين نشارككم بإحسان ${ihsan.ihsan_number} 🧡`,
    `${ihsan.title}`,
    '',
    ihsan.description,
    '',
    'التفاصيل كالتالي:',
    `🗓️ التاريخ: ${formatArabicDate(ihsan.event_date)}`,
    `⏰ وقت التجمع: ${ihsan.gathering_time}`,
    `📍 الموقع: ${ihsan.location_name}`,
  ];

  if (ihsan.gathering_point?.trim()) {
    lines.push(`💠 نقطة التجمع: ${ihsan.gathering_point.trim()}`);
  }
  if (ihsan.maps_url?.trim()) {
    lines.push(`🗺️ الخريطة: ${ihsan.maps_url.trim()}`);
  }
  lines.push(`🚌 المواصلات: ${ihsan.transport_note}`);
  if (ihsan.meal_note?.trim()) {
    lines.push(`🦺 ملاحظة: ${ihsan.meal_note.trim()}`);
  }
  lines.push(`👥 عدد المتطوعين المطلوب: ${ihsan.max_volunteers} متطوع ومتطوعة`);
  lines.push('');
  lines.push(`🔗 للتسجيل وتعبئة الاسم ورقم الهاتف مباشرة عبر الموقع:`);
  lines.push(siteUrl);
  lines.push('');
  lines.push(
    `ملاحظة: تقديم الطلب عبر الموقع لا يعني التأكيد الفوري؛ سنتواصل مع المقبولين برسالة عبر الواتساب، وعند اكتمال العدد يغلق التسجيل تلقائياً.`
  );
  lines.push(`ولأي استفسار نسعد بتواصلكم على واتساب: ${inquiryPhone} 🧡`);

  return lines.join('\n');
}
