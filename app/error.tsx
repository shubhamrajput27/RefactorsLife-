"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="narrow"><h1>Something went wrong</h1><p className="lead">The page couldn&rsquo;t load. Please try again.</p><button className="btn primary" onClick={reset}>Try again</button></div>;
}
