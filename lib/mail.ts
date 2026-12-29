import "server-only";
import nodemailer from "nodemailer";
import { NOTICE_HOURS, SESSION_TYPES, siteUrl, type SessionType } from "./config";
import { fmtWhen } from "./time";
import type { Booking } from "./bookings";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Returns true only when the email was really handed to the mail server. */
async function send(to: string, subject: string, lines: string[], button?: { label: string; url: string }) {
  const { GMAIL_USER: user, GMAIL_APP_PASSWORD: pass } = process.env;
  if (!user || !pass) {
    if (process.env.NODE_ENV !== "production") console.log(`[email not configured] to ${to}: ${subject}\n  ${lines.join("\n  ")}\n  ${button?.url ?? ""}`);
    else console.warn("[email not configured] skipped:", subject);
    return false;
  }
  try {
    const transport = nodemailer.createTransport({ service: "gmail", auth: { user, pass }, connectionTimeout: 8000, socketTimeout: 10000 });
    await transport.sendMail({
      from: { name: "Refactors Life", address: user }, to, subject,
      text: [...lines, button ? `${button.label}: ${button.url}` : ""].join("\n\n"),
      html: `<div style="font:16px/1.6 Arial,sans-serif;color:#10203a;max-width:520px;margin:auto;padding:24px"><p style="font-size:20px;font-weight:700;margin:0 0 16px">Refactors <span style="color:#0077c8">Life</span></p>${lines.map((l) => `<p style="white-space:pre-line">${esc(l)}</p>`).join("")}${button ? `<p><a href="${esc(button.url)}" style="display:inline-block;background:#0068b8;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none">${esc(button.label)}</a></p>` : ""}</div>`,
    });
    return true;
  } catch (e) {
    console.error("Email failed:", subject, e);
    return false;
  }
}

const manage = (b: Booking) => ({ label: "View or change booking", url: `${siteUrl()}/booking/${b.token}` });
const join = (b: Booking) => (b.meet_link ? `Join here: ${b.meet_link}` : "The joining link will be on your booking page before the call.");
const label = (b: Booking) => SESSION_TYPES[b.session_type as SessionType]?.label ?? b.session_type;
const admin = () => process.env.ADMIN_EMAIL || process.env.GMAIL_USER;

export const mailConfirmed = (b: Booking, moved = false) =>
  send(b.email, moved ? "Your session has been moved" : "Your 1:1 session is booked",
    [`Hi ${b.name},`, `Your "${label(b)}" session is on ${fmtWhen(b.starts_at)}.`, join(b), `You can move or cancel it up to ${NOTICE_HOURS} hours before the start.`], manage(b));

export const mailCancelled = (b: Booking, byAdmin: boolean) =>
  send(b.email, "Your 1:1 session is cancelled",
    [`Hi ${b.name},`, byAdmin ? `Sorry, your session on ${fmtWhen(b.starts_at)} had to be cancelled. Please pick another time.` : `Your session on ${fmtWhen(b.starts_at)} is cancelled.`],
    { label: "Book another slot", url: `${siteUrl()}/book` });

export const mailReminder = (b: Booking) =>
  send(b.email, "Reminder: your 1:1 session is coming up", [`Hi ${b.name},`, `Your session is on ${fmtWhen(b.starts_at)}.`, join(b)], manage(b));

export const mailAdmin = async (b: Booking, what: "New booking" | "Booking moved" | "Booking cancelled") => {
  const to = admin();
  if (to) await send(to, `${what}: ${b.name}`, [`${label(b)} on ${fmtWhen(b.starts_at)}`, `${b.name}, ${b.email}`, b.problem, b.link ?? ""].filter(Boolean), { label: "Open admin", url: `${siteUrl()}/admin` });
};
