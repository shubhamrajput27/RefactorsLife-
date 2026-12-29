"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { State } from "@/app/actions";
import { cancelBooking } from "@/lib/bookings";
import { CATEGORIES } from "@/lib/config";
import { isUniqueViolation, q } from "@/lib/db";
import { requireAdmin, sameText, signIn, signOut, underLimit } from "@/lib/guard";
import { syncVideos } from "@/lib/videos";

const text = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const done = (ok = "Saved."): State => { revalidatePath("/", "layout"); return { ok }; };

export async function login(f: FormData): Promise<State> {
  if (!(await underLimit("login", 8, 15))) return { error: "Too many tries. Wait 15 minutes and try again." };
  const p = process.env.ADMIN_PASSWORD;
  if (!p) return { error: "ADMIN_PASSWORD is not set on the server." };
  if (!sameText(String(f.get("password") ?? ""), p)) return { error: "Wrong password." };
  await signIn();
  redirect("/admin");
}
export async function logout(): Promise<State> { await signOut(); redirect("/"); }

export async function adminCancel(f: FormData): Promise<State> {
  await requireAdmin();
  const r = await cancelBooking(text(f, "token"), true);
  return "error" in r ? r : done("Cancelled.");
}
export async function setMeetLink(f: FormData): Promise<State> {
  await requireAdmin();
  const link = text(f, "meet_link", 500);
  if (link && !/^https:\/\/\S+$/i.test(link)) return { error: "The link should start with https://" };
  await q("update bookings set meet_link = $2 where id = $1", [Number(f.get("id")), link || null]);
  return done();
}

const minutes = (s: string) => { const m = s.match(/^([01]\d|2[0-3]):([0-5]\d)$/); return m ? +m[1] * 60 + +m[2] : null; };
export async function addHours(f: FormData): Promise<State> {
  await requireAdmin();
  const day = Number(f.get("weekday")), s = minutes(text(f, "start")), e = minutes(text(f, "end"));
  if (!Number.isInteger(day) || day < 0 || day > 6 || s === null || e === null) return { error: "Fill in the day and both times." };
  if (e - s < 30) return { error: "The end must be at least 30 minutes after the start." };
  const clash = await q("select 1 from availability where weekday = $1 and start_min < $3 and end_min > $2", [day, s, e]);
  if (clash.length) return { error: "This overlaps hours you already have on that day." };
  await q("insert into availability (weekday, start_min, end_min) values ($1,$2,$3)", [day, s, e]);
  return done("Added.");
}
export async function removeHours(f: FormData): Promise<State> {
  await requireAdmin();
  await q("delete from availability where id = $1", [Number(f.get("id"))]);
  return done();
}
export async function blockDay(f: FormData): Promise<State> {
  await requireAdmin();
  const day = text(f, "day", 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || isNaN(Date.parse(day))) return { error: "Pick a date." };
  await q("insert into blocked_dates values ($1) on conflict do nothing", [day]);
  return done("Day off added. Sessions already booked that day are kept.");
}
export async function unblockDay(f: FormData): Promise<State> {
  await requireAdmin();
  await q("delete from blocked_dates where day = $1", [text(f, "day", 10)]);
  return done();
}

export async function setTopic(f: FormData): Promise<State> {
  await requireAdmin();
  const status = text(f, "status");
  if (!["open", "planned", "published", "hidden"].includes(status)) return { error: "Unknown status." };
  await q("update topics set status = $2 where id = $1", [Number(f.get("id")), status]);
  return done();
}

export async function savePost(f: FormData): Promise<State> {
  await requireAdmin();
  const id = Number(f.get("id")) || null, title = text(f, "title", 150), summary = text(f, "summary", 300), body = text(f, "body", 100_000);
  const category = text(f, "category"), published = f.get("published") === "on";
  const slug = (text(f, "slug", 100) || title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!title || !summary || !body) return { error: "Title, summary and post text are all needed." };
  if (!slug) return { error: "Add a web address using English letters or numbers." };
  if (!Object.hasOwn(CATEGORIES, category)) return { error: "Pick a category." };
  const v = [slug, title, summary, body, category, published];
  try {
    if (id) await q("update posts set slug=$1,title=$2,summary=$3,body=$4,category=$5,published=$6 where id=$7", [...v, id]);
    else await q("insert into posts (slug,title,summary,body,category,published) values ($1,$2,$3,$4,$5,$6)", v);
  } catch (e) {
    if (isUniqueViolation(e)) return { error: "Another post already uses this web address." };
    throw e;
  }
  revalidatePath("/", "layout");
  redirect("/admin?tab=blog");
}

export async function syncNow(): Promise<State> {
  await requireAdmin();
  try { return done(`Updated ${await syncVideos()} videos.`); } catch { return { error: "YouTube didn't respond. Try again in a few minutes." }; }
}
