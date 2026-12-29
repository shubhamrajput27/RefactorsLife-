import type { Metadata } from "next";
import { book } from "@/app/actions";
import { ActionForm, Honeypot } from "@/components/ActionForm";
import { SlotPicker } from "@/components/SlotPicker";
import { NOTICE_HOURS, SESSION_TYPES } from "@/lib/config";
import { openSlots } from "@/lib/slots";

export const metadata: Metadata = { title: "Book a free 1:1 session" };
export const dynamic = "force-dynamic";

export default async function Book({ searchParams }: { searchParams: Promise<{ slot?: string; type?: string }> }) {
  const [{ slot, type }, slots] = await Promise.all([searchParams, openSlots()]);
  return (
    <div className="narrow">
      <h1>Book a free 1:1 session</h1>
      <p className="lead">30 minutes on a video call. You can move or cancel up to {NOTICE_HOURS} hours before.</p>
      <ActionForm action={book} className="glass prism form">
        <h2>What do you need help with?</h2>
        <div className="choices">{Object.entries(SESSION_TYPES).map(([k, t], i) => (
          <label key={k}><input type="radio" name="type" value={k} defaultChecked={type && Object.hasOwn(SESSION_TYPES, type) ? k === type : i === 0} /><span><strong>{t.label}</strong>{t.hint}</span></label>
        ))}</div>
        <h2>Pick a time</h2>
        <SlotPicker slots={slots} initial={slot} />
        {slots.length > 0 && <>
          <h2>Your details</h2>
          <div className="two">
            <label>Name<input name="name" required maxLength={80} autoComplete="name" /></label>
            <label>Email<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
          </div>
          <label>What&rsquo;s the problem?<textarea name="problem" required minLength={10} maxLength={2000} rows={5} placeholder="What you want, what you've tried, and where you're stuck" /></label>
          <label>Link to your resume or GitHub (optional)<input name="link" type="url" maxLength={500} placeholder="https://" /></label>
          <Honeypot />
          <p className="note">Only Aditya sees these details. They&rsquo;re used for your session and nothing else.</p>
          <button className="btn primary">Book this session</button>
        </>}
      </ActionForm>
    </div>
  );
}
