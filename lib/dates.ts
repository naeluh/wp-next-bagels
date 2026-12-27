// Content dates are YYYY-MM-DD strings, which compare correctly as text.
// "Today" is always Ohio's date: Vercel runs in UTC, 4-5 hours ahead.
export const today = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(now);

export const addDays = (day: string, days: number) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** "Wednesday, December 23, 2026" */
export const longDate = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });

/** Empty start or end means open-ended; both ends are included. */
export const isWithin = (day: string, start?: string, end?: string) =>
  (!start || day >= start) && (!end || day <= end);

/** Pickup dates still open for orders: at least 3 days ahead, earliest first. */
export const openPickupDates = (dates: string[] | undefined, day = today()) =>
  (dates ?? []).filter(d => d && d > addDays(day, 2)).sort();
