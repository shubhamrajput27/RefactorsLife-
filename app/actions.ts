"use server";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { q } from "@/lib/db";
import { cancelBooking, createBooking, moveBooking } from "@/lib/bookings";
import { SESSION_TYPES } from "@/lib/config";
import { underLimit } from "@/lib/guard";

export type State = { ok?: string; error?: string };
const text = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
const SLOW_DOWN = "Too many tries. Please wait a little and try again.";
/** Hidden field that people never see but simple bots fill in. */
const isBot = (f: FormData) => text(f, "website", 10) !== "";

export async function book(f: FormData): Promise<State> {
  if (isBot(f)) return { error: "Something went wrong. Please try again." };
  const name = text(f, "name", 80), email = text(f, "email", 200).toLowerCase(), problem = text(f, "problem", 2000);
  const type = text(f, "type", 20), slot = text(f, "slot", 40), link = text(f, "link", 500);
  if (!slot) return { error: "Pick a time slot first." };
  if (!Object.hasOwn(SESSION_TYPES, type)) return { error: "Pick a session type." };
  if (!name) return { error: "Enter your name." };
  if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email)) return { error: "Enter a valid email address." };
  if (problem.length < 10) return { error: "Describe your problem in a sentence or two." };
  if (link && !/^https?:\/\/\S+$/i.test(link)) return { error: "The link should start with https://" };
  if (!(await underLimit("book", 8, 60))) return { error: SLOW_DOWN };
  const r = await createBooking({ name, email, problem, session_type: type, slot, link: link || null });
  if ("error" in r) return r;
  redirect(`/booking/${r.booking.token}`);
}

export async function move(f: FormData): Promise<State> {
  const token = text(f, "token", 64), slot = text(f, "slot", 40);
  if (!slot) return { error: "Pick a new time slot first." };
  const r = await moveBooking(token, slot);
  if ("error" in r) return r;
  revalidatePath(`/booking/${token}`);
  return { ok: "Your session has been moved." };
}

export async function cancel(f: FormData): Promise<State> {
  const token = text(f, "token", 64);
  const r = await cancelBooking(token, false);
  if ("error" in r) return r;
  revalidatePath(`/booking/${token}`);
  return { ok: "Your session is cancelled." };
}

export async function suggestTopic(f: FormData): Promise<State> {
  if (isBot(f)) return { error: "Something went wrong. Please try again." };
  const title = text(f, "title", 120);
  if (title.length < 5) return { error: "Write a slightly longer topic." };
  if (!(await underLimit("topic", 5, 60))) return { error: SLOW_DOWN };
  await q("insert into topics (title) values ($1)", [title]);
  return { ok: "Thanks! Your topic will appear here once it's approved." };
}

export async function sendFeedback(f: FormData): Promise<State> {
  if (isBot(f)) return { error: "Something went wrong. Please try again." };
  const message = text(f, "message", 2000), rating = Number(f.get("rating")) || null;
  if (message.length < 5) return { error: "Write a little more before sending." };
  if (rating && ![1, 2, 3, 4, 5].includes(rating)) return { error: "Pick a rating from 1 to 5." };
  if (!(await underLimit("feedback", 5, 60))) return { error: SLOW_DOWN };
  await q("insert into feedback (name, rating, message) values ($1,$2,$3)", [text(f, "name", 80) || null, rating, message]);
  return { ok: "Thank you. Your feedback has been sent." };
}

export async function vote(f: FormData): Promise<State> {
  const id = Number(f.get("id"));
  if (!Number.isInteger(id)) return { error: "Topic not found." };
  if (!(await underLimit("vote", 40, 60))) return { error: SLOW_DOWN };
  const jar = await cookies();
  let voter = jar.get("rl_voter")?.value;
  if (!voter) {
    voter = randomUUID();
    jar.set("rl_voter", voter, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 31_536_000, path: "/" });
  }
  const added = await q("insert into votes (topic_id, voter) select id, $2 from topics where id = $1 and status = 'open' on conflict do nothing returning topic_id", [id, voter]);
  if (!added.length) await q("delete from votes where topic_id = $1 and voter = $2 and exists (select 1 from topics where id = $1 and status = 'open')", [id, voter]);
  revalidatePath("/community");
  return {};
}
