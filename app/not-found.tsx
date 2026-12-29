import Link from "next/link";
export default function NotFound() {
  return <div className="narrow"><h1>Page not found</h1><p className="lead">The link may be old or mistyped.</p><Link className="btn primary" href="/">Go to the home page</Link></div>;
}
