import "server-only";
import { after } from "next/server";
import { q } from "./db";
import { CHANNEL, type Category } from "./config";
import { categorize } from "./categorize";

export type Video = { id: string; title: string; category: Category; is_short: boolean };

const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[e as string]!);

/** Copies YouTube's public feed (newest 15 uploads) into the database. */
export async function syncVideos() {
  const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL.id}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`YouTube feed returned ${r.status}`);
  let n = 0;
  for (const [, e] of (await r.text()).matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const id = e.match(/<yt:videoId>([\w-]{11})</)?.[1], raw = e.match(/<title>([\s\S]*?)<\/title>/)?.[1], at = e.match(/<published>(.*?)</)?.[1];
    if (!id || !raw || !at) continue;
    const title = decode(raw);
    await q("insert into videos values ($1,$2,$3,$4,$5) on conflict (id) do update set title = excluded.title, category = excluded.category, is_short = excluded.is_short, published_at = excluded.published_at",
      [id, title, categorize(title), e.includes("youtube.com/shorts/"), at]);
    n++;
  }
  return n;
}

/** Visitors never wait for YouTube: refresh in the background, at most once an hour. */
function refreshIfStale() {
  after(async () => {
    try {
      const claimed = await q(`insert into meta values ('videos_synced', $1) on conflict (key) do update set value = excluded.value where meta.value::bigint < $2 returning key`,
        [String(Date.now()), Date.now() - 3_600_000]);
      if (claimed.length) await syncVideos();
    } catch (e) { console.error("Video sync failed:", e); }
  });
}

export async function listVideos(o: { short: boolean; category?: Category; limit: number }) {
  refreshIfStale();
  return q<Video>("select id, title, category, is_short from videos where is_short = $1 and ($2::text is null or category = $2) order by published_at desc limit $3", [o.short, o.category ?? null, o.limit]);
}
