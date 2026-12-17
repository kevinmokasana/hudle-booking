/** All demo venues are in India; show times in venue-local time regardless of the viewer's zone. */
export const VENUE_TZ = 'Asia/Kolkata';

const timeFmt = new Intl.DateTimeFormat('en-IN', { timeZone: VENUE_TZ, hour: 'numeric', minute: '2-digit' });
const dateFmt = new Intl.DateTimeFormat('en-IN', {
  timeZone: VENUE_TZ,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const ymdFmt = new Intl.DateTimeFormat('en-CA', { timeZone: VENUE_TZ });

export const formatTime = (iso: string) => timeFmt.format(new Date(iso));
export const formatDate = (iso: string) => dateFmt.format(new Date(iso));
export const formatSlot = (startsAt: string, endsAt: string) => `${formatTime(startsAt)} - ${formatTime(endsAt)}`;
export const formatPrice = (rupees: number) => `₹${rupees.toLocaleString('en-IN')}`;

/** YYYY-MM-DD for "today" in the venue time zone. */
export const todayYmd = () => ymdFmt.format(new Date());

/** Human label for a YYYY-MM-DD date, e.g. "Thu, 18 Dec 2026". */
export const formatYmd = (ymd: string) => dateFmt.format(new Date(`${ymd}T12:00:00+05:30`));

export function addDaysYmd(ymd: string, days: number): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const isValidYmd = (s: string | null): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));

export const SPORTS = ['Badminton', 'Cricket', 'Football', 'Tennis', 'Squash', 'Pickleball', 'Basketball'];

const SPORT_ICON: Record<string, string> = {
  badminton: '🏸',
  cricket: '🏏',
  football: '⚽',
  tennis: '🎾',
  squash: '🎾',
  pickleball: '🏓',
  basketball: '🏀',
};
export const sportIcon = (sport: string) => SPORT_ICON[sport.toLowerCase()] ?? '🏟️';
