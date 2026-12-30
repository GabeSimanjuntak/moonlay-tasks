import type { Metadata } from "next";
import { Suspense } from "react";

import { Logo } from "@/components/layout/logo";
import { LoginForm } from "@/features/auth/login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <div className="flex w-full max-w-100 flex-col gap-6">
        <Logo className="text-lg" />
        <div className="flex flex-col gap-5 rounded-xl border bg-card p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight">Log in</h1>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
