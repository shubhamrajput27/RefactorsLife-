import "server-only";
import { mkdirSync } from "node:fs";
import seedVideos from "./seed-videos.json";
import { categorize } from "./categorize";

type Row = Record<string, any>;
type Db = { query: (sql: string, args?: unknown[]) => Promise<{ rows: any[] }>; exec: (sql: string) => Promise<unknown> };

const TABLES = ["availability", "blocked_dates", "bookings", "videos", "topics", "votes", "feedback", "posts", "meta", "hits"];

const SCHEMA = `
select pg_advisory_xact_lock(731902);
create table if not exists availability (id serial primary key, weekday int not null check (weekday between 0 and 6), start_min int not null, end_min int not null, check (start_min >= 0 and end_min <= 1440 and end_min > start_min));
create table if not exists blocked_dates (day date primary key);
create table if not exists bookings (
  id serial primary key, token text not null unique, name text not null, email text not null,
  session_type text not null, problem text not null, link text, starts_at timestamptz not null,
  status text not null default 'confirmed' check (status in ('confirmed','cancelled')),
  meet_link text, event_id text, emailed boolean not null default false, reminded_at timestamptz,
  created_at timestamptz not null default now());
create unique index if not exists one_booking_per_slot on bookings (starts_at) where status = 'confirmed';
create table if not exists videos (id text primary key, title text not null, category text not null, is_short boolean not null, published_at timestamptz not null);
create table if not exists topics (id serial primary key, title text not null, status text not null default 'pending' check (status in ('pending','open','planned','published','hidden')), created_at timestamptz not null default now());
create table if not exists votes (topic_id int not null references topics(id) on delete cascade, voter text not null, primary key (topic_id, voter));
create table if not exists feedback (id serial primary key, name text, rating int check (rating between 1 and 5), message text not null, created_at timestamptz not null default now());
create table if not exists posts (id serial primary key, slug text not null unique, title text not null, summary text not null, body text not null, category text not null, published boolean not null default false, created_at timestamptz not null default now());
create table if not exists meta (key text primary key, value text not null);
create table if not exists hits (key text not null, at timestamptz not null default now());
create index if not exists hits_key on hits (key, at);
${TABLES.map((t) => `alter table ${t} enable row level security;`).join("\n")}
`;

const FIRST_POST = `Every session is one-on-one, free, and 30 minutes long. Here is how to get the most out of it.

## Before the call

- Pick the session type closest to your problem.
- Describe the problem in a few lines: what you want, what you tried, and where you are stuck.
- Add a link if it helps, such as a resume on Google Drive or a GitHub repository. Check that anyone with the link can open it.

## During the call

Join from the link in your booking a couple of minutes early. Start with your most important question, because 30 minutes goes quickly.

## If your plans change

Open your booking link to move or cancel the session. You can do this up to 12 hours before it starts, so that someone else can use the slot.
`;

async function connect(): Promise<Db> {
  let db: Db;
  if (process.env.DATABASE_URL) {
    const { Pool } = await import("pg");
    const url = process.env.DATABASE_URL;
    const local = /@(localhost|127\.0\.0\.1)/.test(url);
    const pool = new Pool({ connectionString: url, max: 3, ssl: local ? undefined : { rejectUnauthorized: false } });
    db = { query: (s, a) => pool.query(s, a), exec: (s) => pool.query(s) };
  } else {
    if (process.env.VERCEL) throw new Error("DATABASE_URL is not set. Add it in the Vercel project settings.");
    const { PGlite } = await import("@electric-sql/pglite");
    mkdirSync(".data", { recursive: true });
    const lite = new PGlite(".data/pg");
    db = { query: (s, a) => lite.query(s, a as any[]), exec: (s) => lite.exec(s) };
  }
  await db.exec(SCHEMA);
  const first = await db.query("insert into meta values ('seeded', '1') on conflict do nothing returning key");
  if (first.rows.length) {
    // Sample hours in IST: weekdays 7-9 pm, weekends 11 am-2 pm. Change them in /admin.
    for (const [d, s, e] of [[1, 1140, 1260], [2, 1140, 1260], [3, 1140, 1260], [4, 1140, 1260], [5, 1140, 1260], [6, 660, 840], [0, 660, 840]])
      await db.query("insert into availability (weekday, start_min, end_min) values ($1,$2,$3)", [d, s, e]);
    for (const v of seedVideos)
      await db.query("insert into videos values ($1,$2,$3,$4,$5) on conflict do nothing", [v.id, v.title, categorize(v.title), v.short, v.at]);
    await db.query("insert into posts (slug,title,summary,body,category,published) values ($1,$2,$3,$4,$5,true) on conflict do nothing",
      ["how-the-1-1-sessions-work", "How the 1:1 sessions work", "What to prepare, how to join, and how to move your slot.", FIRST_POST, "career"]);
  }
  return db;
}

const g = globalThis as unknown as { __db?: Promise<Db> };

export async function q<T = Row>(sql: string, args: unknown[] = []): Promise<T[]> {
  g.__db ??= connect().catch((e) => { g.__db = undefined; throw e; });
  return (await (await g.__db).query(sql, args)).rows as T[];
}

export const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === "23505";
