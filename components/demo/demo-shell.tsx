"use client";

import Link from "next/link";
import { ArrowRight, Eye, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { DialogProvider } from "@/hooks/use-dialogs";
import { cn } from "@/lib/utils";

/** Chrome for the public, read-only demo workspace (no sidebar: those routes need auth). */
export function DemoShell({ children }: { children: React.ReactNode }) {
  return (
    <DialogProvider>
      <div className="min-h-screen flex flex-col bg-background text-foreground">
        <header className="sticky top-0 z-30 w-full border-b border-border bg-background/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 md:px-8">
            <Link href="/" className="flex items-center gap-2 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10">
                <Sparkles className="h-4 w-4 text-[#5B8CFF]" />
              </div>
              <span className="font-bold tracking-tight">AnswerOS</span>
            </Link>

            <div className="flex items-center gap-2">
              <Link
                href="/"
                className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hidden sm:inline-flex")}
              >
                Back to site
              </Link>
              <Link href="/sign-up" className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}>
                Scan your brand
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </header>

        <div className="border-b border-primary/20 bg-primary/5">
          <div
            role="note"
            className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2 text-xs text-muted-foreground md:px-8"
          >
            <Eye className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span>
              <span className="font-medium text-foreground">Demo workspace.</span> Acme CRM and its
              competitors are fictional; scores are computed by the production scoring engine from
              sample scan data. Actions take you to sign-up.
            </span>
          </div>
        </div>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-8">{children}</main>
      </div>
    </DialogProvider>
  );
}
