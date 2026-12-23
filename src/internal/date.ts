import type { Locale } from './i18n';

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
export const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
/** Adds months, clamping the day so 31 Jan + 1 is the last day of February. */
export const addMonths = (d: Date, n: number) => {
  const r = new Date(d);
  r.setDate(1);
  r.setMonth(r.getMonth() + n);
  r.setDate(Math.min(d.getDate(), daysInMonth(r.getFullYear(), r.getMonth())));
  return r;
};
export const isSameDay = (a?: Date | null, b?: Date | null) => !!a && !!b && startOfDay(a).getTime() === startOfDay(b).getTime();
export const monthGrid = (month: Date, weekStart: number) => {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() - weekStart + 7) % 7;
  return Array.from({ length: 42 }, (_, i) => addDays(first, i - offset));
};
export const isoWeekNumber = (d: Date) => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t.getTime() - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
};

const pad = (n: number, w = 2) => String(n).padStart(w, '0');
export const TOKENS = /yyyy|MMM|MM|dd|HH|hh|mm|ss|aa|M|d|H|h/g;

export function formatDate(date: Date, format: string, locale?: Locale): string {
  const h = date.getHours();
  const map: Record<string, string> = {
    yyyy: pad(date.getFullYear(), 4), MMM: locale?.months[date.getMonth()] ?? String(date.getMonth() + 1),
    MM: pad(date.getMonth() + 1), M: String(date.getMonth() + 1), dd: pad(date.getDate()), d: String(date.getDate()),
    HH: pad(h), H: String(h), hh: pad(h % 12 || 12), h: String(h % 12 || 12),
    mm: pad(date.getMinutes()), ss: pad(date.getSeconds()), aa: h < 12 ? 'AM' : 'PM',
  };
  return format.replace(TOKENS, t => map[t]);
}

/** Parses text written in `format`. Returns null for incomplete or impossible dates. */
export function parseDate(text: string, format: string, locale?: Locale): Date | null {
  const order: string[] = [];
  const escaped = format.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const source = escaped.replace(TOKENS, t => {
    order.push(t);
    return t === 'MMM' ? '([A-Za-z]+)' : t === 'aa' ? '([AaPp][Mm])' : t === 'yyyy' ? '(\\d{4})' : '(\\d{1,2})';
  });
  const match = new RegExp(`^${source}$`).exec(text.trim());
  if (!match) return null;
  let y = new Date().getFullYear(), mo = 0, d = 1, h = 0, mi = 0, s = 0, pm: boolean | null = null;
  order.forEach((t, i) => {
    const v = match[i + 1];
    if (t === 'yyyy') y = +v;
    else if (t === 'MMM') mo = locale ? locale.months.findIndex(m => m.toLowerCase() === v.toLowerCase()) : -1;
    else if (t[0] === 'M') mo = +v - 1;
    else if (t[0] === 'd') d = +v;
    else if (t[0] === 'H' || t[0] === 'h') h = +v;
    else if (t === 'mm') mi = +v;
    else if (t === 'ss') s = +v;
    else pm = v.toUpperCase() === 'PM';
  });
  if (pm !== null) h = (h % 12) + (pm ? 12 : 0);
  if (mo < 0 || mo > 11 || d < 1 || d > daysInMonth(y, mo) || h > 23 || mi > 59 || s > 59) return null;
  const date = new Date(y, mo, d, h, mi, s);
  date.setFullYear(y);
  return date;
}
