import "server-only";
import { randomBytes } from "node:crypto";
import { isUniqueViolation, q } from "./db";
import { canChange, openSlots } from "./slots";
import { createMeeting, deleteMeeting, moveMeeting } from "./google";
import { mailAdmin, mailCancelled, mailConfirmed } from "./mail";

export type Booking = {
  id: number; token: string; name: string; email: string; session_type: string; problem: string; link: string | null;
  starts_at: Date; status: "confirmed" | "cancelled"; meet_link: string | null; event_id: string | null; emailed: boolean;
};
type Result = { error: string } | { booking: Booking };

const TAKEN = "That slot was just taken. Please pick another one.";

export async function createBooking(i: Pick<Booking, "name" | "email" | "session_type" | "problem" | "link"> & { slot: string }): Promise<Result> {
  if (!(await openSlots()).includes(i.slot)) return { error: TAKEN };
  const existing = await q("select 1 from bookings where email = $1 and status = 'confirmed' and starts_at > now()", [i.email]);
  if (existing.length) return { error: "This email already has an upcoming session. Use the link from that booking to change it." };
  let b: Booking;
  try {
    [b] = await q<Booking>(
      "insert into bookings (token,name,email,session_type,problem,link,starts_at,meet_link) values ($1,$2,$3,$4,$5,$6,$7,$8) returning *",
      [randomBytes(24).toString("base64url"), i.name, i.email, i.session_type, i.problem, i.link, i.slot, process.env.MEET_LINK || null]);
  } catch (e) {
    if (isUniqueViolation(e)) return { error: TAKEN };
    throw e;
  }
  const m = await createMeeting(b);
  if (m) [b] = await q<Booking>("update bookings set event_id = $2, meet_link = coalesce($3, meet_link) where id = $1 returning *", [b.id, m.eventId, m.link]);
  const [emailed] = await Promise.all([mailConfirmed(b), mailAdmin(b, "New booking")]);
  if (emailed) await q("update bookings set emailed = true where id = $1", [b.id]);
  return { booking: b };
}

export const getBooking = async (token: string) => (await q<Booking>("select * from bookings where token = $1", [token]))[0];

export async function moveBooking(token: string, slot: string): Promise<Result> {
  const old = await getBooking(token);
  if (!old || old.status !== "confirmed") return { error: "This booking is no longer active." };
  if (!canChange(old.starts_at)) return { error: "It's too close to the start to move this session." };
  if (!(await openSlots()).includes(slot)) return { error: TAKEN };
  try {
    const [b] = await q<Booking>("update bookings set starts_at = $2, reminded_at = null where id = $1 and status = 'confirmed' returning *", [old.id, slot]);
    if (!b) return { error: "This booking is no longer active." };
    if (b.event_id) await moveMeeting(b.event_id, new Date(b.starts_at));
    await Promise.all([mailConfirmed(b, true), mailAdmin(b, "Booking moved")]);
    return { booking: b };
  } catch (e) {
    if (isUniqueViolation(e)) return { error: TAKEN };
    throw e;
  }
}

export async function cancelBooking(token: string, byAdmin: boolean): Promise<Result> {
  const old = await getBooking(token);
  if (!old) return { error: "Booking not found." };
  if (!byAdmin && !canChange(old.starts_at)) return { error: "It's too close to the start to cancel this session." };
  const [b] = await q<Booking>("update bookings set status = 'cancelled' where id = $1 and status = 'confirmed' returning *", [old.id]);
  if (!b) return { error: "This booking is already cancelled." };
  if (b.event_id) await deleteMeeting(b.event_id);
  await Promise.all([mailCancelled(b, byAdmin), byAdmin ? null : mailAdmin(b, "Booking cancelled")]);
  return { booking: b };
}
