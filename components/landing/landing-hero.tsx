"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { trackClientEvent } from "@/lib/analytics/posthog-client";
import { EVENTS } from "@/lib/analytics/events";
import { DomainScanForm } from "@/components/landing/domain-scan-form";

export function LandingHero() {
  const handleCtaClick = (ctaName: string) => {
    trackClientEvent(EVENTS.LANDING_CTA_CLICKED, { cta: ctaName });
  };

  return (
    <section className="bg-background pt-14 md:pt-20">
      <div id="hero-scan" className="mx-auto max-w-5xl scroll-mt-24 px-4 text-center sm:px-6">
        <h1 className="landing-rise text-balance text-4xl font-semibold leading-[1.02] tracking-[-0.035em] text-text-primary sm:text-6xl md:text-7xl">
          Is AI recommending you?
        </h1>

        <p className="landing-rise landing-delay-1 mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-text-primary/90">
          AnswerOS asks AI assistants the questions your buyers ask, then shows who gets recommended, why, and what to
          publish so it&apos;s you next time.
        </p>

        <div className="landing-rise landing-delay-2 mx-auto mt-10 max-w-xl">
          <DomainScanForm inputId="hero-domain-input" ctaName="hero_scan" />
          <p className="mt-4 text-sm text-text-secondary">
            Your first scan is free. No credit card. Results in a few minutes.
          </p>
          <Link
            href="/demo"
            onClick={() => handleCtaClick("hero_live_demo")}
            className="group mt-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-primary transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Or explore the live demo first
            <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>

      {/* The real product, from the demo workspace */}
      <div className="landing-rise landing-delay-3 mx-auto mt-12 max-w-6xl px-4 sm:px-6 md:mt-14">
        <Link
          href="/demo"
          onClick={() => handleCtaClick("hero_product_image")}
          aria-label="Open the live demo dashboard"
          className="group block overflow-hidden rounded-t-xl bg-bg-surface p-2 pb-0 transition-colors hover:bg-bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:p-3 sm:pb-0"
        >
          <Image
            src="/landing/dashboard-demo.png"
            alt="AnswerOS dashboard for a sample brand: AI visibility score of 62 out of 100, the five factors behind it, and a mention rate of 55% across 40 AI searches."
            width={2560}
            height={1580}
            priority
            sizes="(min-width: 1152px) 1128px, 100vw"
            className="landing-hero-shot h-auto w-full rounded-t-lg"
          />
        </Link>
      </div>
    </section>
  );
}
