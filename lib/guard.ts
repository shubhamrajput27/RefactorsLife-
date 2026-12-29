import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { q } from "./db";

const hash = (s: string) => createHash("sha256").update(s).digest();
export const sameText = (a: string, b: string) => timingSafeEqual(hash(a), hash(b));

/** True while under the limit. Stores a hash, not the visitor's IP address. */
export async function underLimit(action: string, max: number, minutes: number) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
  const key = action + ":" + createHmac("sha256", process.env.SESSION_SECRET || "dev").update(ip).digest("hex").slice(0, 32);
  await q("delete from hits where at < now() - interval '1 day'");
  await q("insert into hits (key) values ($1)", [key]);
  const [{ n }] = await q<{ n: number }>("select count(*)::int as n from hits where key = $1 and at > now() - make_interval(mins => $2)", [key, minutes]);
  return n <= max;
}

const COOKIE = "rl_admin";
const sign = (exp: string) => {
  const { SESSION_SECRET: s, ADMIN_PASSWORD: p } = process.env;
  if (!s || !p) throw new Error("Set ADMIN_PASSWORD and SESSION_SECRET.");
  return createHmac("sha256", s + "|" + p).update(exp).digest("base64url");
};

export async function signIn() {
  const exp = String(Date.now() + 7 * 86_400_000);
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production" && !process.env.SITE_URL?.startsWith("http://localhost"), path: "/", maxAge: 7 * 86_400 });
}
export const signOut = async () => { (await cookies()).delete(COOKIE); };

export async function requireAdmin() {
  const [exp, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (!exp || !sig || Number(exp) < Date.now() || !sameText(sig, sign(exp))) redirect("/admin/login");
}
