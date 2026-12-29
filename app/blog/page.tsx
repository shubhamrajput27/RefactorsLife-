import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORIES, type Category } from "@/lib/config";
import { q } from "@/lib/db";
import { fmtLongDate } from "@/lib/time";

export const metadata: Metadata = { title: "Blog" };
export const dynamic = "force-dynamic";

export default async function Blog() {
  const posts = await q("select slug, title, summary, category, created_at from posts where published order by created_at desc");
  return (
    <div className="narrow">
      <h1>Blog</h1>
      {posts.length ? <ul className="posts">{posts.map((p) => (
        <li key={p.slug}><Link href={`/blog/${p.slug}`}><h3>{p.title}</h3><p>{p.summary}</p><p className="note">{CATEGORIES[p.category as Category]}, {fmtLongDate(p.created_at)}</p></Link></li>
      ))}</ul> : <p className="empty">The first post is on its way.</p>}
    </div>
  );
}
