"use client";
import { useEffect, useState } from "react";
import { fmtDate, fmtTime, fmtWhen, istDay } from "@/lib/time";

export function SlotPicker({ slots, initial }: { slots: string[]; initial?: string }) {
  const start = initial && slots.includes(initial) ? initial : "";
  const [slot, setSlot] = useState(start);
  const days = [...new Set(slots.map((s) => istDay(new Date(s))))];
  const [day, setDay] = useState(start ? istDay(new Date(start)) : days[0]);
  const [abroad, setAbroad] = useState(false);
  useEffect(() => setAbroad(new Date().getTimezoneOffset() !== -330), []);
  // A refresh can remove the chosen day or slot (someone else booked it).
  const shownDay = days.includes(day) ? day : days[0];
  const chosen = slots.includes(slot) ? slot : "";
  if (!slots.length) return <p className="empty">No open slots in the next two weeks. Please check again soon.</p>;
  return (
    <div>
      <div className="days" role="group" aria-label="Day">
        {days.map((d) => {
          const [wd, rest] = fmtDate(d + "T06:00:00Z").split(", ");
          return <button key={d} type="button" className="day" aria-pressed={d === shownDay} onClick={() => { setDay(d); setSlot(""); }}><span>{wd}</span>{rest}</button>;
        })}
      </div>
      <div className="times" role="group" aria-label="Start time, India time">
        {slots.filter((s) => istDay(new Date(s)) === shownDay).map((s) => (
          <label key={s} className="time"><input type="radio" name="slot" value={s} checked={s === chosen} onChange={() => setSlot(s)} /><span>{fmtTime(s)}</span></label>
        ))}
      </div>
      <p className="note" aria-live="polite">
        {chosen ? <>Selected: <strong>{fmtWhen(chosen)}</strong>{abroad && <> ({new Date(chosen).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })} your time)</>}</> : "Times are in India time (IST)."}
      </p>
    </div>
  );
}
