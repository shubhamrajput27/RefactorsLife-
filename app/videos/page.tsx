import type { Metadata } from "next";
import Link from "next/link";
import { VideoCard } from "@/components/ui";
import { CATEGORIES, type Category } from "@/lib/config";
import { listVideos } from "@/lib/videos";

export const metadata: Metadata = { title: "Videos" };
export const dynamic = "force-dynamic";

export default async function Videos({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category: raw } = await searchParams;
  const category = raw && Object.hasOwn(CATEGORIES, raw) ? (raw as Category) : undefined;
  const [videos, shorts] = await Promise.all([listVideos({ short: false, category, limit: 60 }), listVideos({ short: true, category, limit: 18 })]);
  return (
    <>
      <h1>Videos</h1>
      <nav className="tabs" aria-label="Category">
        <Link href="/videos" aria-current={!category ? "page" : undefined}>All</Link>
        {Object.entries(CATEGORIES).map(([k, l]) => <Link key={k} href={`/videos?category=${k}`} aria-current={k === category ? "page" : undefined}>{l}</Link>)}
      </nav>
      {videos.length > 0 && <div className="grid">{videos.map((v) => <VideoCard key={v.id} v={v} />)}</div>}
      {shorts.length > 0 && <section><h2>Shorts</h2><div className="grid shorts">{shorts.map((v) => <VideoCard key={v.id} v={v} />)}</div></section>}
      {!videos.length && !shorts.length && <p className="empty">Nothing in this category yet.</p>}
    </>
  );
}
