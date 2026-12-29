import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { marked } from "marked";
import { q } from "@/lib/db";
import { fmtLongDate } from "@/lib/time";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
const find = cache(async (slug: string) => (await q("select * from posts where slug = $1 and published", [slug]))[0]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find((await params).slug);
  return p ? { title: p.title, description: p.summary } : {};
}

export default async function Post({ params }: Props) {
  const p = await find((await params).slug);
  if (!p) notFound();
  return (
    <article className="narrow">
      <h1>{p.title}</h1>
      <p className="note">{fmtLongDate(p.created_at)}</p>
      {/* Only the signed-in admin can write posts, so this HTML is trusted. */}
      <div className="prose" dangerouslySetInnerHTML={{ __html: await marked.parse(p.body) }} />
      <p><Link className="btn primary" href="/book">Book a free session</Link></p>
    </article>
  );
}
