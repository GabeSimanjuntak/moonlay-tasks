/** Must match APP_TIMEZONE in the backend. */
const TIME_ZONE = "Asia/Jakarta";

const DAY_IN_MS = 86_400_000;

/** Today as YYYY-MM-DD, the format the API uses for deadlines. */
export function todayIso(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());
}

// A deadline has no time, so it is read and formatted in UTC to keep the same day everywhere.
function formatDate(isoDate: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(
    new Date(isoDate),
  );
}

/** "Today", "Tomorrow", "4 Jan", or "4 Jan 2027" outside the current year. */
export function formatDeadline(isoDate: string): string {
  const today = todayIso();
  const daysLeft = (Date.parse(isoDate) - Date.parse(today)) / DAY_IN_MS;
  if (daysLeft === 0) return "Today";
  if (daysLeft === 1) return "Tomorrow";
  const sameYear = isoDate.slice(0, 4) === today.slice(0, 4);
  return formatDate(isoDate, {
    day: "numeric",
    month: "short",
    year: sameYear ? undefined : "numeric",
  });
}

/** "30 December 2026" */
export function formatLongDate(isoDate: string): string {
  return formatDate(isoDate, { day: "numeric", month: "long", year: "numeric" });
}

/** "Wednesday, 30 December 2026" */
export function formatToday(): string {
  return `${formatDate(todayIso(), { weekday: "long" })}, ${formatLongDate(todayIso())}`;
}

/** "24 December 2026, 09:15" */
export function formatTimestamp(timestamp: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: TIME_ZONE,
  }).format(new Date(timestamp));
}
