// Start dates come from the admin panel as "2026-12-26", "25 July" or "24 November 2025".
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
// The admin form now saves a full date. Older entries without a year were all for 2026 or before.
const LEGACY_YEAR = 2026;

export function parseTourDate(raw?: string): Date | null {
  const text = (raw || '').trim().toLowerCase();
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  const words = text.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,})\.?,?\s*(\d{4})?$/);
  const month = words ? MONTHS.indexOf(words[2].slice(0, 3)) : -1;
  if (!words || month < 0) return null;
  return new Date(words[3] ? Number(words[3]) : LEGACY_YEAR, month, Number(words[1]));
}

export function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Upcoming tours that have not left yet, soonest first. A tour with no readable date is kept, at the end. */
export function openTours<T extends { status: string; startDate?: string }>(tours: T[]): T[] {
  const today = startOfToday().getTime();
  const time = (t: T) => parseTourDate(t.startDate)?.getTime() ?? Infinity;
  return tours
    .filter((t) => t.status === 'upcoming' && time(t) >= today)
    .sort((a, b) => (time(a) === time(b) ? 0 : time(a) - time(b)));
}
