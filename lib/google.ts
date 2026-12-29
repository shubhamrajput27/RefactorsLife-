import "server-only";
import { randomUUID } from "node:crypto";
import { SESSION_MINUTES } from "./config";
import { IST } from "./time";

const API = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
export const googleReady = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_REFRESH_TOKEN);

async function call(url: string, method: string, body?: unknown) {
  const signal = AbortSignal.timeout(10_000);
  const t = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", signal,
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN!, grant_type: "refresh_token",
    }),
  });
  if (!t.ok) throw new Error(`Google sign-in failed (${t.status})`);
  const { access_token } = await t.json();
  const r = await fetch(url, { method, signal, headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(`Google Calendar ${method} failed (${r.status})`);
  return r.status === 204 ? null : r.json();
}

const times = (start: Date) => ({
  start: { dateTime: start.toISOString(), timeZone: IST },
  end: { dateTime: new Date(start.getTime() + SESSION_MINUTES * 60_000).toISOString(), timeZone: IST },
});

/** Calendar problems must never lose a booking, so each of these logs and carries on. */
async function safe<T>(fn: () => Promise<T>): Promise<T | null> {
  if (!googleReady()) return null;
  try { return await fn(); } catch (e) { console.error(e); return null; }
}

export const createMeeting = (b: { name: string; email: string; problem: string; starts_at: Date }) =>
  safe(async () => {
    const e = await call(`${API}?conferenceDataVersion=1&sendUpdates=none`, "POST", {
      summary: `1:1 with ${b.name}`, description: b.problem, attendees: [{ email: b.email }], ...times(new Date(b.starts_at)),
      conferenceData: { createRequest: { requestId: randomUUID(), conferenceSolutionKey: { type: "hangoutsMeet" } } },
    });
    return { eventId: e.id as string, link: (e.hangoutLink as string) ?? null };
  });
export const moveMeeting = (id: string, start: Date) => safe(() => call(`${API}/${encodeURIComponent(id)}?sendUpdates=none`, "PATCH", times(start)));
export const deleteMeeting = (id: string) => safe(() => call(`${API}/${encodeURIComponent(id)}?sendUpdates=none`, "DELETE"));
