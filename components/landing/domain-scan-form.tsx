"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight } from "lucide-react";
import { normalizeDomain, validateDomain } from "@/lib/utils/domain";
import { trackClientEvent } from "@/lib/analytics/posthog-client";
import { EVENTS } from "@/lib/analytics/events";
import { cn } from "@/lib/utils";

interface DomainScanFormProps {
  /** Unique id for the input (two forms share the page). */
  inputId: string;
  /** Analytics label for the CTA click. */
  ctaName: string;
  className?: string;
}

/**
 * Takes a website and sends the visitor to sign-up with it prefilled.
 * No preview result is shown here: the first real scan runs after sign-up.
 */
export function DomainScanForm({ inputId, ctaName, className }: DomainScanFormProps) {
  const router = useRouter();
  const [value, setValue] = React.useState("");
  const [error, setError] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeDomain(value);
    const validationError = validateDomain(normalized);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    try {
      sessionStorage.setItem("prefill_domain", normalized);
    } catch {
      // Storage can be blocked; the query string still carries the domain
    }
    trackClientEvent(EVENTS.LANDING_CTA_CLICKED, { cta: ctaName });
    router.push(`/sign-up?domain=${encodeURIComponent(normalized)}`);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className={cn("w-full", className)}>
      <div className="flex flex-col gap-2 rounded-lg bg-bg-elevated p-1.5 sm:flex-row sm:items-center">
        <label htmlFor={inputId} className="sr-only">
          Your company website
        </label>
        <input
          id={inputId}
          type="text"
          inputMode="url"
          autoComplete="url"
          spellCheck={false}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError("");
          }}
          placeholder="yourcompany.com"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className="h-12 flex-1 rounded-md bg-transparent px-4 text-base text-text-primary placeholder:text-text-muted outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        />
        <button
          type="submit"
          className="group inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-primary px-6 text-base font-semibold text-bg-base transition-[background-color,transform] duration-150 hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Run my free scan
          <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
        </button>
      </div>
      {error && (
        <p id={`${inputId}-error`} role="alert" className="mt-3 flex items-center gap-2 text-sm text-accent-danger">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
    </form>
  );
}
