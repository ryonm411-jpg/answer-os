"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { trackClientEvent } from "@/lib/analytics/posthog-client";
import { EVENTS } from "@/lib/analytics/events";

const NAV_LINKS = [
  { href: "#product", label: "Product" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

const quietLink =
  "rounded-md px-2 py-1 text-sm text-text-secondary transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

export function LandingNavbar() {
  const handleCtaClick = (ctaName: string) => {
    trackClientEvent(EVENTS.LANDING_CTA_CLICKED, { cta: ctaName });
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
          <span className="text-lg font-semibold tracking-tight text-text-primary">AnswerOS</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-5 md:flex">
          {NAV_LINKS.map((l) => (
            <a key={l.href} href={l.href} className={quietLink}>
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            href="/demo"
            onClick={() => handleCtaClick("nav_live_demo")}
            className={`${quietLink} hidden sm:inline-flex`}
          >
            Live demo
          </Link>
          <Link href="/sign-in" onClick={() => handleCtaClick("sign_in")} className={quietLink}>
            Sign in
          </Link>
          <Link
            href="/sign-up"
            onClick={() => handleCtaClick("nav_sign_up")}
            className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-semibold text-bg-base transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
}
