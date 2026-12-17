"use client";

import Link from "next/link";
import { AuthCard } from "@/components/application/auth/auth-card";
import { Logo } from "@/components/foundations/brand/logo";
import { toast } from "@/components/base/toast/toast";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background-full p-6">
      <Link href="/" className="outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring rounded-xl">
        <Logo />
      </Link>
      <AuthCard
        mode="signin"
        layout="stacked"
        onSubmit={(formData) => {
          const email = String(formData.get("email") ?? "");
          toast.success("Signed in", { description: `Demo session started for ${email || "you@company.com"}` });
        }}
        onProvider={(provider) => {
          toast("OAuth flow", { description: `Continue with ${provider}` });
        }}
      />
    </main>
  );
}
