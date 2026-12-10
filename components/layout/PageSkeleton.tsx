/** Lightweight placeholder shown only while an un-prerendered dynamic page streams in. */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="bg-primary-soft py-16"><div className="container-site space-y-4"><div className="h-4 w-40 rounded bg-primary/15" /><div className="h-10 w-2/3 rounded bg-primary/15" /><div className="h-5 w-1/2 rounded bg-primary/10" /></div></div>
      <div className="container-site space-y-3 py-14"><div className="h-4 w-full rounded bg-line" /><div className="h-4 w-5/6 rounded bg-line" /><div className="h-4 w-4/6 rounded bg-line" /></div>
    </div>
  );
}
