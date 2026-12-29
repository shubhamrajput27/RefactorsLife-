import type { Metadata, Viewport } from "next";
import { Figtree, Kaushan_Script } from "next/font/google";
import Link from "next/link";
import { CHANNEL, siteUrl } from "@/lib/config";
import "./globals.css";

const body = Figtree({ subsets: ["latin"], variable: "--font-body" });
const brush = Kaushan_Script({ subsets: ["latin"], weight: "400", variable: "--font-brush" });

const description = "Book a free 1:1 session with Aditya, watch the latest videos, and vote on what comes next.";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Refactors Life", template: "%s | Refactors Life" },
  description,
  icons: { icon: "/avatar.jpg" },
  openGraph: { title: "Refactors Life", description, images: ["/banner.jpg"] },
};
export const viewport: Viewport = { themeColor: "#04122e" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${brush.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="top glass">
          <Link href="/" className="brand"><img src="/avatar.jpg" alt="" width={36} height={36} /><span>Refactors<b>Life</b></span></Link>
          <nav aria-label="Main">
            <Link href="/videos">Videos</Link><Link href="/blog">Blog</Link><Link href="/community">Topics and feedback</Link>
          </nav>
          <Link href="/book" className="btn primary small">Book a session</Link>
        </header>
        <main id="main">{children}</main>
        <footer>
          <p>Refactors Life by Aditya Kumar</p>
          <nav aria-label="Social">
            <a href={CHANNEL.url}>YouTube</a><a href={CHANNEL.instagram}>Instagram</a><a href={CHANNEL.telegram}>Telegram</a><a href={CHANNEL.github}>GitHub</a>
          </nav>
        </footer>
      </body>
    </html>
  );
}
