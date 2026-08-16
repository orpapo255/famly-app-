const HE_DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const HE_MONTHS = [
  'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
  'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר',
];

export function todayISO(): string {
  const d = new Date();
  return toISO(d);
}

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function longHebrewDate(iso?: string): string {
  const d = iso ? parseISO(iso) : new Date();
  return `יום ${HE_DAYS[d.getDay()]}, ${d.getDate()} ב${HE_MONTHS[d.getMonth()]}`;
}

export function shortHebrewDate(iso: string): string {
  const d = parseISO(iso);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

export function dayLabel(iso: string): string {
  const d = parseISO(iso);
  const today = todayISO();
  const tomorrow = toISO(new Date(Date.now() + 86400000));
  if (iso === today) return 'היום';
  if (iso === tomorrow) return 'מחר';
  return `יום ${HE_DAYS[d.getDay()]}`;
}

export function weekdayName(index: number): string {
  return HE_DAYS[index];
}

export const WEEKDAYS = HE_DAYS;

export function isOverdue(iso: string | null, time: string | null): boolean {
  if (!iso) return false;
  const today = todayISO();
  if (iso < today) return true;
  return false;
}

export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'עכשיו';
  if (mins < 60) return `לפני ${mins} דק׳`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `לפני ${hours} שע׳`;
  const days = Math.floor(hours / 24);
  return `לפני ${days} ימים`;
}
