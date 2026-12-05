/**
 * MiroNime — Asia/Tehran time helpers + translator tenure formatting.
 *
 * Telegram Serverless runtime has no node:tz; we apply a fixed UTC+3:30 offset
 * (Tehran does not observe DST), which is correct year-round.
 */

const TEHRAN_OFFSET_MINUTES = 3 * 60 + 30;

export function nowUnix() {
  return Math.floor(Date.now() / 1000);
}

export function toTehran(unixSeconds) {
  const d = new Date(unixSeconds * 1000);
  const utcMs = d.getTime() + d.getTimezoneOffset() * 60000;
  const tehranMs = utcMs + TEHRAN_OFFSET_MINUTES * 60000;
  return new Date(tehranMs);
}

export function formatTehran(unixSeconds, opts = {}) {
  const d = toTehran(unixSeconds);
  const pad = (n) => String(n).padStart(2, '0');
  const date = `${pad(d.getFullYear())}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return opts.withDate ? `${date} ${time}` : time;
}

export const TEHRAN_WEEKDAY_FA = [
  'شنبه', // 0
  'یک‌شنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنج‌شنبه',
  'جمعه', // 6
];

export function tehranWeekdayIndex(unixSeconds) {
  return toTehran(unixSeconds).getUTCDay(); // 0=Sunday .. 6=Saturday in UTC; map below
}

/** Map UTC day index to Tehran weekday index where 0=Saturday .. 6=Friday. */
export function tehranWeekdayFaIndex(unixSeconds) {
  const utc = toTehran(unixSeconds).getUTCDay(); // 0=Sun..6=Sat
  // convert: Sat=0, Sun=1, ..., Fri=6
  return (utc + 6) % 7;
}

/** Translator tenure duration in Persian (مدت زمان حضور). */
export function formatTenure(joinedAtUnix) {
  if (!joinedAtUnix) return '-';
  const now = nowUnix();
  let diff = now - joinedAtUnix;
  if (diff < 0) diff = 0;
  const years = Math.floor(diff / (365 * 24 * 3600));
  diff -= years * 365 * 24 * 3600;
  const months = Math.floor(diff / (30 * 24 * 3600));
  diff -= months * 30 * 24 * 3600;
  const weeks = Math.floor(diff / (7 * 24 * 3600));
  const days = Math.floor(diff / (24 * 3600));
  const parts = [];
  if (years > 0) parts.push(`${years} سال`);
  if (months > 0) parts.push(`${months} ماه`);
  if (weeks > 0) parts.push(`${weeks} هفته`);
  if (days > 0 && years === 0) parts.push(`${days} روز`);
  if (parts.length === 0) parts.push('کمتر از یک روز');
  return parts.join(' و ');
}
