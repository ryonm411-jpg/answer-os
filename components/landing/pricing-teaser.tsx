"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { trackClientEvent } from "@/lib/analytics/posthog-client";
import { EVENTS } from "@/lib/analytics/events";
import { cn } from "@/lib/utils";

const FREE_FEATURES = [
  "Your first AI visibility scan",
  "Gemini, Groq and NVIDIA NIM",
  "Prompt workspace with suggested buyer questions",
  "0–100 visibility score and competitor rankings",
  "Evidence-based recommendations",
];

const PRO_FEATURES = [
  "Everything in Free",
  "Adds ChatGPT, Claude and Perplexity",
  "Full visibility history and trend charts",
  "Recurring scans and competitor movement",
  "Larger prompt sets",
  "Billed monthly through Stripe, cancel anytime",
];

export function PricingTeaser() {
  const handleCtaClick = (plan: string) => {
    trackClientEvent(EVENTS.LANDING_CTA_CLICKED, { cta: `pricing_${plan}` });
  };

  return (
    <section id="pricing" aria-labelledby="pricing-heading" className="scroll-mt-20 bg-background py-28 md:py-40">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="landing-reveal max-w-3xl">
          <h2
            id="pricing-heading"
            className="text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-text-primary md:text-6xl"
          >
            Start free, add models later
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-text-primary/90">
            Scan on three free AI providers today. Upgrade when you want the assistants your buyers use most, plus
            history and recurring scans.
          </p>
        </div>

        <div className="mt-16 grid gap-4 md:grid-cols-2">
          {/* Free */}
          <div className="landing-reveal flex flex-col rounded-xl bg-bg-surface p-8 md:p-10">
            <h3 className="text-3xl font-semibold text-text-primary">Free</h3>
            <p className="mt-6 flex items-baseline gap-2">
              <span className="text-6xl font-semibold tracking-[-0.03em] text-text-primary tabular-nums">$0</span>
              <span className="text-base text-text-secondary">no card needed</span>
            </p>
            <p className="mt-2 text-base text-text-secondary">See where you stand today.</p>
            <ul className="mt-8 flex-1 space-y-3">
              {FREE_FEATURES.map((feat) => (
                <li key={feat} className="flex items-start gap-3 text-base text-text-primary/90">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-accent-success" />
                  {feat}
                </li>
              ))}
            </ul>
            <a
              href="#hero-scan"
              onClick={() => handleCtaClick("free_tier")}
              className={cn(
                "mt-10 inline-flex h-12 items-center justify-center gap-2 rounded-md bg-bg-elevated px-6 text-base font-medium text-text-primary",
                "transition-colors hover:bg-border-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              )}
            >
              Run my free scan
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>

          {/* Pro */}
          <div className="landing-reveal flex flex-col rounded-xl bg-bg-elevated p-8 md:p-10">
            <h3 className="text-3xl font-semibold text-text-primary">Pro</h3>
            <p className="mt-6 flex min-h-[3.75rem] flex-col justify-end">
              <span className="text-3xl font-semibold tracking-[-0.02em] text-text-primary">Monthly plan</span>
              <span className="text-base text-text-secondary">Price shown at checkout</span>
            </p>
            <p className="mt-2 text-base text-text-secondary">All six AI providers, tracked over time.</p>
            <ul className="mt-8 flex-1 space-y-3">
              {PRO_FEATURES.map((feat) => (
                <li key={feat} className="flex items-start gap-3 text-base text-text-primary">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-primary" />
                  {feat}
                </li>
              ))}
            </ul>
            <Link
              href="/sign-up"
              onClick={() => handleCtaClick("pro_plan")}
              className={cn(
                "mt-10 inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-6 text-base font-semibold text-bg-base",
                "transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              )}
            >
              Start free, upgrade anytime
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
