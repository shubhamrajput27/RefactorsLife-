import "server-only";
import { q } from "./db";
import { DAYS_AHEAD, NOTICE_HOURS, SESSION_MINUTES } from "./config";
import { addDays, istDay, istInstant, weekdayOf } from "./time";

/** Every bookable start time, as ISO strings, soonest first. */
export async function openSlots(now = new Date()): Promise<string[]> {
  const [hours, blocked, taken] = await Promise.all([
    q<{ weekday: number; start_min: number; end_min: number }>("select weekday, start_min, end_min from availability"),
    q<{ day: string }>("select day::text as day from blocked_dates"),
    q<{ starts_at: Date }>("select starts_at from bookings where status = 'confirmed' and starts_at > $1", [now]),
  ]);
  const off = new Set(blocked.map((b) => b.day));
  const length = SESSION_MINUTES * 60_000;
  const busy = taken.map((t) => new Date(t.starts_at).getTime());
  const earliest = now.getTime() + NOTICE_HOURS * 3_600_000;
  const found = new Set<number>();
  for (let i = 0; i <= DAYS_AHEAD; i++) {
    const day = addDays(istDay(now), i);
    if (off.has(day)) continue;
    for (const h of hours.filter((h) => h.weekday === weekdayOf(day)))
      for (let m = h.start_min; m + SESSION_MINUTES <= h.end_min; m += SESSION_MINUTES) {
        const t = istInstant(day, m).getTime();
        if (t >= earliest && !busy.some((b) => Math.abs(b - t) < length)) found.add(t);
      }
  }
  return [...found].sort((a, b) => a - b).map((t) => new Date(t).toISOString());
}

export const canChange = (startsAt: Date) => new Date(startsAt).getTime() - Date.now() >= NOTICE_HOURS * 3_600_000;
