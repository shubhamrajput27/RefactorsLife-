import Link from "next/link";
import { PillarIcon, VideoCard } from "@/components/ui";
import { CATEGORIES, CHANNEL, SESSION_TYPES, type Category } from "@/lib/config";
import { q } from "@/lib/db";
import { openSlots } from "@/lib/slots";
import { fmtDate, fmtTime } from "@/lib/time";
import { listVideos } from "@/lib/videos";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [slots, videos, posts] = await Promise.all([
    openSlots(), listVideos({ short: false, limit: 6 }),
    q("select slug, title, summary from posts where published order by created_at desc limit 3"),
  ]);
  return (
    <>
      <div className="banner"><img src="/banner.jpg" alt="Refactors Life. A better version of myself every day. New video every week." width={2560} height={424} fetchPriority="high" /></div>
      <section className="hero">
        <div>
          <h1>Stuck on something? Let&rsquo;s talk it through.</h1>
          <p className="lead">I&rsquo;m Aditya, a computer science student and mentor. Book a free 30-minute call about placements, code, hackathons, or just how things are going.</p>
          <p className="row"><Link className="btn primary" href="/book">Book a free session</Link><a className="btn" href={CHANNEL.subscribe} target="_blank" rel="noopener">Subscribe on YouTube</a></p>
        </div>
        <div className="glass prism next">
          <h2>Next open slots</h2>
          {slots.length ? <ul>{slots.filter((_, i) => i % 2 === 0).slice(0, 4).map((s) => (
            <li key={s}><Link href={`/book?slot=${encodeURIComponent(s)}`}><span>{fmtDate(s)}</span><strong>{fmtTime(s)}</strong></Link></li>
          ))}</ul> : <p>No open slots right now. Please check again soon.</p>}
          <p className="note">30 minutes, India time (IST)</p>
        </div>
      </section>

      <section>
        <h2>What we can talk about</h2>
        <ul className="types">{Object.entries(SESSION_TYPES).map(([k, t]) => (
          <li key={k}><Link href={`/book?type=${k}`}><strong>{t.label}</strong><span>{t.hint}</span></Link></li>
        ))}</ul>
      </section>

      <section>
        <div className="head"><h2>Latest videos</h2><Link href="/videos">All videos</Link></div>
        <div className="grid">{videos.map((v) => <VideoCard key={v.id} v={v} />)}</div>
        <nav className="pillars" aria-label="Video categories">{(Object.keys(CATEGORIES) as Category[]).map((c) => (
          <Link key={c} href={`/videos?category=${c}`}><PillarIcon c={c} />{CATEGORIES[c]}</Link>
        ))}</nav>
      </section>

      {posts.length > 0 && <section>
        <div className="head"><h2>From the blog</h2><Link href="/blog">All posts</Link></div>
        <ul className="posts">{posts.map((p) => <li key={p.slug}><Link href={`/blog/${p.slug}`}><h3>{p.title}</h3><p>{p.summary}</p></Link></li>)}</ul>
      </section>}

      <section className="glass prism ask">
        <div><h2>What should the next video be?</h2><p>Suggest a topic, vote on others, or tell me what you think of the channel.</p></div>
        <Link className="btn" href="/community">Suggest a topic</Link>
      </section>
    </>
  );
}
