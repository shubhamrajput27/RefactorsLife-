import { q } from "@/lib/db";
import type { Booking } from "@/lib/bookings";
import { sameText } from "@/lib/guard";
import { mailReminder } from "@/lib/mail";
import { syncVideos } from "@/lib/videos";

export const dynamic = "force-dynamic";

/** Runs once a day (vercel.json): reminds everyone with a session in the next 24 hours. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !sameText(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return new Response("Unauthorized", { status: 401 });
  const due = await q<Booking>("select * from bookings where status = 'confirmed' and reminded_at is null and starts_at between now() and now() + interval '24 hours'");
  let reminded = 0;
  for (const b of due)
    if (await mailReminder(b)) { await q("update bookings set reminded_at = now() where id = $1", [b.id]); reminded++; }
  const videos = await syncVideos().catch((e) => { console.error(e); return 0; });
  return Response.json({ due: due.length, reminded, videos });
}
