import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { NotFoundView } from "@/components/layout/NotFoundView";

/** Fallback for notFound() calls outside the proxy-checked routes. */
export default function NotFound() {
  return (
    <>
      <Header />
      <main className="flex flex-1 flex-col">
        <NotFoundView />
      </main>
      <Footer />
    </>
  );
}
