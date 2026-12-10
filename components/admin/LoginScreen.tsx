import { ShieldCheck } from "lucide-react";
import { LoginForm } from "./LoginForm";

export function LoginScreen({ mode, next }: { mode: "admin" | "staff"; next?: string }) {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-primary-dark text-white"><ShieldCheck className="size-6" aria-hidden="true" /></span>
          <div>
            <h1 className="text-lg">{mode === "admin" ? "Administrator sign in" : "Staff sign in"}</h1>
            <p className="text-sm text-slate-500">Authorised personnel only</p>
          </div>
        </div>
        <LoginForm mode={mode} next={next} />
        <p className="mt-6 text-center text-xs text-slate-400">Accounts are created by an administrator. There is no public registration.</p>
      </div>
    </main>
  );
}
