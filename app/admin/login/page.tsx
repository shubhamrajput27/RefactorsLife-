import type { Metadata } from "next";
import { ActionForm } from "@/components/ActionForm";
import { login } from "../actions";
export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };
export default function Login() {
  return <div className="narrow"><h1>Admin sign in</h1><ActionForm action={login} className="glass prism form"><label>Password<input type="password" name="password" required autoComplete="current-password" /></label><button className="btn primary">Sign in</button></ActionForm></div>;
}
