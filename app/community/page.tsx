import type { Metadata } from "next";
import { cookies } from "next/headers";
import { sendFeedback, suggestTopic, vote } from "@/app/actions";
import { ActionForm, Honeypot } from "@/components/ActionForm";
import { q } from "@/lib/db";

export const metadata: Metadata = { title: "Topics and feedback" };
export const dynamic = "force-dynamic";

export default async function Community() {
  const voter = (await cookies()).get("rl_voter")?.value ?? "";
  const topics = await q(`select t.id, t.title, t.status, count(v.voter)::int as votes, coalesce(bool_or(v.voter = $1), false) as mine
    from topics t left join votes v on v.topic_id = t.id where t.status in ('open','planned','published')
    group by t.id order by array_position(array['open','planned','published'], t.status), votes desc, t.id desc limit 100`, [voter]);
  return (
    <>
      <h1>Topics and feedback</h1>
      <p className="lead">The channel gets better when you say what you need.</p>
      <div className="split">
        <section>
          <h2>Vote for the next video</h2>
          {topics.length ? <ul className="topics">{topics.map((t) => (
            <li key={t.id}>
              {t.status === "open"
                ? <ActionForm action={vote}><input type="hidden" name="id" value={t.id} /><button className="vote" aria-pressed={t.mine} aria-label={`Vote for ${t.title}, ${t.votes} votes`}><svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true"><path d="M6 0l6 8H0z" fill="currentColor" /></svg>{t.votes}</button></ActionForm>
                : <span className={`tag ${t.status}`}>{t.status === "planned" ? "Planned" : "Published"}</span>}
              <span>{t.title}</span>
            </li>
          ))}</ul> : <p className="empty">No topics yet. Suggest the first one.</p>}
          <ActionForm action={suggestTopic} className="glass form">
            <label>Suggest a topic<input name="title" required minLength={5} maxLength={120} placeholder="e.g. How to start open source" /></label>
            <Honeypot />
            <button className="btn">Suggest topic</button>
          </ActionForm>
        </section>
        <section>
          <h2>Send feedback</h2>
          <ActionForm action={sendFeedback} className="glass prism form">
            <div className="rating" role="radiogroup" aria-label="Rate the channel from 1 to 5 (optional)"><span>Rate the channel (optional)</span>
              <div>{[1, 2, 3, 4, 5].map((n) => <label key={n} className="time"><input type="radio" name="rating" value={n} /><span>{n}</span></label>)}</div></div>
            <label>What do you feel about the videos?<textarea name="message" required minLength={5} maxLength={2000} rows={5} /></label>
            <label>Your name (optional)<input name="name" maxLength={80} autoComplete="name" /></label>
            <Honeypot />
            <p className="note">Feedback is private. Only Aditya reads it.</p>
            <button className="btn primary">Send feedback</button>
          </ActionForm>
        </section>
      </div>
    </>
  );
}
