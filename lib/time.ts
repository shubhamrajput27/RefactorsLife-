/** All scheduling is in India time, which is always UTC+5:30 (no daylight saving). */
export const IST = "Asia/Kolkata";
const OFFSET = 330 * 60_000;

/** "2026-12-29" for the India calendar day containing this instant. */
export const istDay = (d: Date) => new Date(d.getTime() + OFFSET).toISOString().slice(0, 10);
export const istInstant = (day: string, minutes: number) => new Date(Date.parse(day + "T00:00:00Z") - OFFSET + minutes * 60_000);
export const weekdayOf = (day: string) => new Date(day + "T00:00:00Z").getUTCDay();
export const addDays = (day: string, n: number) => new Date(Date.parse(day + "T00:00:00Z") + n * 86_400_000).toISOString().slice(0, 10);

const f = (o: Intl.DateTimeFormatOptions, timeZone = IST) => (d: Date | string) =>
  new Intl.DateTimeFormat("en-IN", { ...o, timeZone }).format(new Date(d));
export const fmtTime = f({ hour: "numeric", minute: "2-digit", hour12: true });
export const fmtDate = f({ weekday: "short", day: "numeric", month: "short" });
export const fmtLongDate = f({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const fmtWhen = (d: Date | string) => `${fmtLongDate(d)}, ${fmtTime(d)} IST`;
export const fmtMinutes = (m: number) => fmtTime(istInstant("2026-01-01", m));
