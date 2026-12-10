import Link from "next/link";

export function NotFoundView() {
  return (
    <section className="flex flex-1 items-center bg-primary-soft py-24">
      <div className="container-site text-center">
        <p className="font-mono text-7xl font-medium text-primary">404</p>
        <h1 className="mt-4 text-3xl">This page isn&apos;t available</h1>
        <p className="mx-auto mt-3 max-w-md text-muted">The page you&apos;re looking for may have moved or is no longer available.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-lg bg-accent px-6 py-3 font-semibold text-white hover:bg-accent-hover">Back to home</Link>
          <Link href="/tools" className="rounded-lg border border-primary-dark/30 px-6 py-3 font-semibold text-primary-dark hover:bg-primary-dark hover:text-white">Free SEO tools</Link>
        </div>
      </div>
    </section>
  );
}
