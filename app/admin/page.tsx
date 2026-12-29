import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import type { Booking } from "@/lib/bookings";
import { CATEGORIES, SESSION_TYPES, type SessionType } from "@/lib/config";
import { q } from "@/lib/db";
import { googleReady } from "@/lib/google";
import { requireAdmin } from "@/lib/guard";
import { fmtMinutes, fmtWhen } from "@/lib/time";
import { addHours, adminCancel, blockDay, logout, removeHours, savePost, setMeetLink, setTopic, syncNow, unblockDay } from "./actions";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

const TABS = { bookings: "Bookings", hours: "My hours", topics: "Topics", feedback: "Feedback", blog: "Blog" };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function Admin({ searchParams }: { searchParams: Promise<{ tab?: string; edit?: string }> }) {
  await requireAdmin();
  const { tab: raw = "bookings", edit } = await searchParams;
  const tab = Object.hasOwn(TABS, raw) ? raw : "bookings";
  const missing = [
    !process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD ? "Emails are off, so nobody gets confirmations or reminders." : "",
    !googleReady() && !process.env.MEET_LINK ? "Automatic Meet links are off. Paste a link into each booking." : "",
  ].filter(Boolean);
  return (
    <>
      <div className="head"><h1>Admin</h1><ActionForm action={logout}><button className="btn small">Sign out</button></ActionForm></div>
      {missing.length > 0 && <div className="glass warn">{missing.map((m) => <p key={m}>{m}</p>)}<p>The setup steps are in README.md.</p></div>}
      <nav className="tabs" aria-label="Admin sections">{Object.entries(TABS).map(([k, l]) => <Link key={k} href={`/admin?tab=${k}`} aria-current={k === tab ? "page" : undefined}>{l}</Link>)}</nav>
      {tab === "bookings" && <Bookings />}
      {tab === "hours" && <Hours />}
      {tab === "topics" && <Topics />}
      {tab === "feedback" && <Feedback />}
      {tab === "blog" && <Blog edit={edit} />}
    </>
  );
}

async function Bookings() {
  const [next, past] = await Promise.all([
    q<Booking>("select * from bookings where status = 'confirmed' and starts_at > now() - interval '30 minutes' order by starts_at"),
    q<Booking>("select * from bookings where status = 'cancelled' or starts_at <= now() - interval '30 minutes' order by starts_at desc limit 50"),
  ]);
  return <>
    <h2>Upcoming</h2>
    {next.length ? <ul className="cards">{next.map((b) => (
      <li key={b.id} className="glass">
        <h3>{fmtWhen(b.starts_at)}</h3>
        <p><strong>{b.name}</strong>, <a href={`mailto:${b.email}`}>{b.email}</a></p>
        <p>{SESSION_TYPES[b.session_type as SessionType]?.label}</p>
        <p className="pre">{b.problem}</p>
        {b.link && <p><a href={b.link} target="_blank" rel="noopener noreferrer">{b.link}</a></p>}
        <ActionForm action={setMeetLink} className="inline"><input type="hidden" name="id" value={b.id} /><label>Meeting link<input key={b.meet_link} name="meet_link" type="url" defaultValue={b.meet_link ?? ""} placeholder="https://meet.google.com/..." /></label><button className="btn small">Save link</button></ActionForm>
        <ActionForm action={adminCancel} confirm={`Cancel the session with ${b.name}?`}><input type="hidden" name="token" value={b.token} /><button className="btn small danger">Cancel session</button></ActionForm>
      </li>))}</ul> : <p className="empty">No upcoming sessions.</p>}
    {past.length > 0 && <><h2>Past and cancelled</h2><ul className="plain">{past.map((b) => <li key={b.id}>{fmtWhen(b.starts_at)}: {b.name}, {SESSION_TYPES[b.session_type as SessionType]?.label}{b.status === "cancelled" && " (cancelled)"}</li>)}</ul></>}
  </>;
}

async function Hours() {
  const [hours, off] = await Promise.all([
    q("select * from availability order by (weekday + 6) % 7, start_min"),
    q<{ day: string }>("select day::text as day from blocked_dates where day >= (now() at time zone 'Asia/Kolkata')::date order by day"),
  ]);
  return <div className="split">
    <section><h2>Weekly hours (IST)</h2>
      <ul className="plain">{hours.map((h) => <li key={h.id}><span>{DAYS[h.weekday]}, {fmtMinutes(h.start_min)} to {fmtMinutes(h.end_min)}</span><ActionForm action={removeHours}><input type="hidden" name="id" value={h.id} /><button className="btn small" aria-label={`Remove ${DAYS[h.weekday]} ${fmtMinutes(h.start_min)}`}>Remove</button></ActionForm></li>)}</ul>
      <ActionForm action={addHours} className="glass form">
        <label>Day<select name="weekday">{[1, 2, 3, 4, 5, 6, 0].map((d) => <option key={d} value={d}>{DAYS[d]}</option>)}</select></label>
        <div className="two"><label>From<input type="time" name="start" required step={1800} /></label><label>To<input type="time" name="end" required step={1800} /></label></div>
        <button className="btn primary">Add hours</button>
      </ActionForm>
    </section>
    <section><h2>Days off</h2>
      {off.length ? <ul className="plain">{off.map(({ day }) => <li key={day}><span>{day}</span><ActionForm action={unblockDay}><input type="hidden" name="day" value={day} /><button className="btn small" aria-label={`Remove day off ${day}`}>Remove</button></ActionForm></li>)}</ul> : <p className="empty">No days off planned.</p>}
      <ActionForm action={blockDay} className="glass form"><label>Date<input type="date" name="day" required /></label><button className="btn primary">Add day off</button></ActionForm>
    </section>
  </div>;
}

async function Topics() {
  const rows = await q("select t.*, (select count(*)::int from votes where topic_id = t.id) as votes from topics t order by (status = 'pending') desc, id desc limit 200");
  if (!rows.length) return <p className="empty">No topic suggestions yet.</p>;
  const names: Record<string, string> = { pending: "Waiting for approval", open: "Open for votes", planned: "Planned", published: "Published", hidden: "Hidden" };
  const verbs: Record<string, string> = { open: "Open for votes", planned: "Mark planned", published: "Mark published", hidden: "Hide" };
  return <ul className="cards">{rows.map((t) => (
    <li key={t.id} className="glass"><h3>{t.title}</h3><p className="note">{names[t.status]}, {t.votes} votes</p>
      <ActionForm action={setTopic}><input type="hidden" name="id" value={t.id} /><div className="row">{Object.entries(verbs).filter(([k]) => k !== t.status).map(([k, l]) => <button key={k} className="btn small" name="status" value={k}>{l}</button>)}</div></ActionForm></li>))}</ul>;
}

async function Feedback() {
  const rows = await q("select * from feedback order by id desc limit 200");
  return rows.length ? <ul className="cards">{rows.map((f) => <li key={f.id} className="glass"><p className="pre">{f.message}</p><p className="note">{f.name || "Anonymous"}{f.rating && `, rated ${f.rating} out of 5`}, {fmtWhen(f.created_at)}</p></li>)}</ul> : <p className="empty">No feedback yet.</p>;
}

async function Blog({ edit }: { edit?: string }) {
  const posts = await q("select * from posts order by id desc");
  const p = posts.find((x) => String(x.id) === edit);
  return <div className="split">
    <section><h2>Posts</h2><ul className="plain">{posts.map((x) => <li key={x.id}><span>{x.title}{!x.published && " (draft)"}</span><Link className="btn small" href={`/admin?tab=blog&edit=${x.id}`}>Edit</Link></li>)}</ul>
      {p && <Link className="btn" href="/admin?tab=blog">Write a new post</Link>}
      <h2>Videos</h2><p>New uploads appear by themselves within about an hour.</p><ActionForm action={syncNow}><button className="btn">Update videos now</button></ActionForm></section>
    <section key={p?.id ?? "new"}><h2>{p ? "Edit post" : "New post"}</h2>
      <ActionForm action={savePost} className="glass form">
        <input type="hidden" name="id" value={p?.id ?? ""} />
        <label>Title<input name="title" required maxLength={150} defaultValue={p?.title} /></label>
        <label>Web address (optional)<input name="slug" maxLength={100} defaultValue={p?.slug} placeholder="made from the title" /></label>
        <label>Summary<input name="summary" required maxLength={300} defaultValue={p?.summary} /></label>
        <label>Category<select name="category" defaultValue={p?.category}>{Object.entries(CATEGORIES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label>Post<textarea name="body" required rows={14} defaultValue={p?.body} placeholder={"## Heading\n\nText, **bold**, [link](https://...)\n\n- list item"} /></label>
        <label className="check"><input type="checkbox" name="published" defaultChecked={p?.published} /> Show on the website</label>
        <button className="btn primary">Save post</button>
      </ActionForm></section>
  </div>;
}
