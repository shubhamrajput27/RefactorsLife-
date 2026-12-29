import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cancel, move } from "@/app/actions";
import { ActionForm } from "@/components/ActionForm";
import { SlotPicker } from "@/components/SlotPicker";
import { getBooking } from "@/lib/bookings";
import { NOTICE_HOURS, SESSION_TYPES, type SessionType } from "@/lib/config";
import { canChange, openSlots } from "@/lib/slots";
import { fmtWhen } from "@/lib/time";

export const metadata: Metadata = { title: "Your booking", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function BookingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const b = await getBooking(token);
  if (!b) notFound();
  if (b.status === "cancelled")
    return <div className="narrow"><h1>This session is cancelled</h1><p className="lead">It was set for {fmtWhen(b.starts_at)}.</p><Link className="btn primary" href="/book">Book another slot</Link></div>;
  const editable = canChange(b.starts_at);
  return (
    <div className="narrow">
      <h1>Your session is booked</h1>
      <p className="lead">{b.emailed ? `The details are also on their way to ${b.email}.` : "Save this page's link. You need it to join, move or cancel your session."}</p>
      <section className="glass prism ticket">
        <p className="when">{fmtWhen(b.starts_at)}</p>
        <p>{SESSION_TYPES[b.session_type as SessionType]?.label} with Aditya, 30 minutes</p>
        {b.meet_link ? <a className="btn primary" href={b.meet_link} target="_blank" rel="noopener noreferrer">Join the video call</a> : <p className="note">The joining link will appear here before the call.</p>}
      </section>
      {editable ? <>
        <details className="glass"><summary>Move to another time</summary>
          <ActionForm action={move}><input type="hidden" name="token" value={token} /><SlotPicker slots={await openSlots()} /><button className="btn">Move my session</button></ActionForm>
        </details>
        <details className="glass"><summary>Cancel this session</summary>
          <ActionForm action={cancel} confirm="Cancel this session?"><input type="hidden" name="token" value={token} /><p>Your slot will open up for someone else.</p><button className="btn danger">Cancel my session</button></ActionForm>
        </details>
      </> : <p className="note">Sessions can&rsquo;t be moved or cancelled within {NOTICE_HOURS} hours of the start.</p>}
    </div>
  );
}
