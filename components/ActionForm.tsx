"use client";
import { useState, useTransition, type ReactNode } from "react";
import type { State } from "@/app/actions";

type Props = { action: (f: FormData) => Promise<State>; children: ReactNode; className?: string; confirm?: string };

/** Keeps what was typed when the server reports a problem, and clears it on success. */
export function ActionForm({ action, children, className, confirm: ask }: Props) {
  const [state, setState] = useState<State>({});
  const [pending, start] = useTransition();
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || (ask && !window.confirm(ask))) return;
        const form = e.currentTarget;
        const data = new FormData(form, (e.nativeEvent as SubmitEvent).submitter);
        setState({});
        start(async () => {
          try {
            const r = await action(data);
            if (!r) return; // redirected
            setState(r);
            if (r.ok) form.reset();
          } catch (err) {
            if (String((err as { digest?: string })?.digest).startsWith("NEXT_REDIRECT")) throw err;
            setState({ error: "Couldn't reach the server. Check your connection and try again." });
          }
        });
      }}
    >
      <fieldset disabled={pending} aria-busy={pending}>{children}</fieldset>
      <p role="status" className={state.error ? "msg error" : "msg"}>{state.error ?? state.ok}</p>
    </form>
  );
}
export const Honeypot = () => <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />;
