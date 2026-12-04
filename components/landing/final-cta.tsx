import { DomainScanForm } from "@/components/landing/domain-scan-form";

export function FinalCta() {
  return (
    <section aria-labelledby="final-cta-heading" className="bg-background py-28 md:py-40">
      <div className="mx-auto grid max-w-6xl items-end gap-12 px-4 sm:px-6 lg:grid-cols-12">
        <div className="landing-reveal lg:col-span-6">
          <h2
            id="final-cta-heading"
            className="text-5xl font-semibold leading-[1.02] tracking-[-0.035em] text-text-primary md:text-7xl"
          >
            Ask what AI thinks of you
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-text-primary/90">
            Your buyers are already asking. Find out who AI names when they do, and what it would take to be the
            answer.
          </p>
        </div>
        <div className="landing-reveal lg:col-span-6">
          <DomainScanForm inputId="final-cta-input" ctaName="final_cta_scan" />
          <p className="mt-4 text-sm text-text-secondary">Free first scan. No credit card.</p>
        </div>
      </div>
    </section>
  );
}
