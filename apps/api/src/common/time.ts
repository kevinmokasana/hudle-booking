/**
 * All venues in the demo are in India (Asia/Kolkata, UTC+05:30, no DST).
 * Timestamps are stored in UTC; "dates" coming from the UI are venue-local calendar days.
 */
export const VENUE_TZ = 'Asia/Kolkata';
const VENUE_UTC_OFFSET = '+05:30';

/** UTC instant for a venue-local date (YYYY-MM-DD) at the given hour/minute. */
export function venueLocalToUtc(date: string, hour = 0, minute = 0): Date {
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return new Date(`${date}T${hh}:${mm}:00${VENUE_UTC_OFFSET}`);
}

/** [start, end) UTC range covering one venue-local calendar day. */
export function venueDayRange(date: string): { gte: Date; lt: Date } {
  const gte = venueLocalToUtc(date);
  const lt = new Date(gte.getTime() + 24 * 60 * 60 * 1000);
  return { gte, lt };
}

/** Add whole days to a YYYY-MM-DD string. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Today's date (YYYY-MM-DD) in the venue time zone. */
export function venueToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: VENUE_TZ }).format(new Date());
}
