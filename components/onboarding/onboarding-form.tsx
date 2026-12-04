"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { normalizeDomain, validateDomain } from "@/lib/utils/domain";
import { createCompany } from "@/lib/api/domain";
import { analyzeDomain } from "@/lib/api/onboarding";
import { MAX_COMPETITORS, type ProfileSource } from "@/lib/onboarding/profile";
import posthog from "posthog-js";
import { EVENTS } from "@/lib/analytics/events";
import { AlertCircle, ArrowRight, CheckCircle2, Edit3, Globe, Plus, Sparkles, Users, X } from "lucide-react";

interface CompetitorDraft {
  name: string;
  domain: string;
  isAutoDiscovered: boolean;
}

/** Status pill and copy for step 2, by where the details came from. */
const SOURCE_COPY: Record<ProfileSource, { label: string; heading: string; body: string; tone: "success" | "warning" }> = {
  ai: {
    label: "AI-suggested from your homepage",
    heading: "Does this look right?",
    body: "We read your homepage and drafted these details. Check them before continuing; they shape the AI search questions we test.",
    tone: "success",
  },
  homepage: {
    label: "Read from your homepage",
    heading: "Fill in the gaps",
    body: "We read your homepage title and description. Add anything missing so we can generate relevant AI search questions.",
    tone: "warning",
  },
  none: {
    label: "We couldn't read your site",
    heading: "Tell us about your business",
    body: "We couldn't read this website automatically. Add a few details so we can generate relevant AI search questions.",
    tone: "warning",
  },
};

export function OnboardingForm() {
  const router = useRouter();

  // 1 = Website input, 2 = Confirm details + competitors + optional notes
  const [step, setStep] = React.useState<1 | 2>(1);
  const [domain, setDomain] = React.useState("");
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const [source, setSource] = React.useState<ProfileSource>("none");
  const [analyzeNote, setAnalyzeNote] = React.useState("");

  // Profile data
  const [brandName, setBrandName] = React.useState("");
  const [whatYouSell, setWhatYouSell] = React.useState("");
  const [whoItIsFor, setWhoItIsFor] = React.useState("");
  const [isEditing, setIsEditing] = React.useState(false);
  const [additionalNotes, setAdditionalNotes] = React.useState("");

  // Competitors
  const [competitors, setCompetitors] = React.useState<CompetitorDraft[]>([]);
  const [competitorInput, setCompetitorInput] = React.useState("");
  const [competitorError, setCompetitorError] = React.useState("");

  const [error, setError] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);

  React.useEffect(() => {
    try {
      const stored = sessionStorage.getItem("prefill_domain");
      if (stored) {
        // sessionStorage is browser-only, so the prefill has to happen after hydration.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDomain(stored);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeDomain(domain);
    const validationError = validateDomain(normalized);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setAnalyzeNote("");
    setIsAnalyzing(true);

    let nextSource: ProfileSource = "none";
    let profile = { brandName: "", whatYouSell: "", whoItIsFor: "", competitors: [] as { name: string; domain: string }[] };
    try {
      const result = await analyzeDomain(normalized);
      nextSource = result.source;
      profile = result.profile;
    } catch (err) {
      // Analysis is a convenience: fall through to manual entry with the reason shown
      setAnalyzeNote(err instanceof Error ? err.message : "Could not analyze this website.");
    }

    setSource(nextSource);
    setBrandName(profile.brandName || normalized.split(".")[0].replace(/^./, (c) => c.toUpperCase()));
    setWhatYouSell(profile.whatYouSell);
    setWhoItIsFor(profile.whoItIsFor);
    setCompetitors(profile.competitors.map((c) => ({ ...c, isAutoDiscovered: true })));
    // Open the editor straight away when anything important is missing
    setIsEditing(nextSource !== "ai" || !profile.whatYouSell || !profile.whoItIsFor);
    setIsAnalyzing(false);
    setStep(2);
  };

  const handleAddCompetitor = () => {
    const normalized = normalizeDomain(competitorInput);
    const validationError = validateDomain(normalized);
    if (validationError) {
      setCompetitorError(validationError);
      return;
    }
    if (normalized === normalizeDomain(domain)) {
      setCompetitorError("That's your own website.");
      return;
    }
    if (competitors.some((c) => c.domain === normalized)) {
      setCompetitorError("Already added.");
      return;
    }
    if (competitors.length >= MAX_COMPETITORS) {
      setCompetitorError(`You can add up to ${MAX_COMPETITORS} competitors.`);
      return;
    }
    setCompetitors((list) => [...list, { name: normalized, domain: normalized, isAutoDiscovered: false }]);
    setCompetitorInput("");
    setCompetitorError("");
  };

  async function handleFinalSubmit() {
    if (isLoading) return;

    const normalized = normalizeDomain(domain);
    const validationError = validateDomain(normalized);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setIsLoading(true);

    // Combine what they sell, who it's for, and additional notes into the product description for the prompt generator
    const combinedDescription = [
      whatYouSell ? `What we offer: ${whatYouSell}` : "",
      whoItIsFor ? `Target audience: ${whoItIsFor}` : "",
      additionalNotes ? `Additional context: ${additionalNotes}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await createCompany(normalized, {
        productDescription: combinedDescription || undefined,
        name: brandName.trim() || undefined,
        competitors,
      });

      posthog.capture(EVENTS.ONBOARDING_COMPLETED, {
        profile_source: source,
        competitor_count: competitors.length,
      });

      // Kick off AI prompt generation with full context (non-blocking)
      fetch("/api/prompts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productDescription: combinedDescription || undefined,
          count: 8,
        }),
      }).catch(() => {});

      // Success — navigate to AI searches or dashboard
      router.push("/prompts");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.";
      setError(message);
      setIsLoading(false);
    }
  }

  const copy = SOURCE_COPY[source];

  return (
    <div className="rounded-xl border border-border bg-card p-6 sm:p-8 shadow-sm max-w-xl mx-auto">
      {step === 1 ? (
        <form onSubmit={handleAnalyze} noValidate className="space-y-6">
          {/* Step 1 Header */}
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary">
              <Globe className="h-3.5 w-3.5" />
              <span>Step 1 of 2</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              What&apos;s your website?
            </h1>
            <p className="text-sm text-muted-foreground">
              AnswerOS will read your homepage and suggest your business details and competitors.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="domain" className="text-sm font-medium">
              Website or domain
            </Label>
            <Input
              id="domain"
              type="text"
              placeholder="yourcompany.com"
              value={domain}
              onChange={(e) => {
                setDomain(e.target.value);
                if (error) setError("");
              }}
              disabled={isAnalyzing}
              autoComplete="off"
              autoFocus
              className="h-11 text-base bg-secondary/30"
              aria-describedby={error ? "domain-error" : undefined}
              aria-invalid={!!error}
            />
            {error && (
              <p id="domain-error" className="text-sm text-destructive font-medium">
                {error}
              </p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full h-11 text-base font-semibold flex items-center justify-center gap-2"
            disabled={isAnalyzing || !domain.trim()}
          >
            {isAnalyzing ? (
              <>
                <Sparkles className="h-4 w-4 animate-spin text-primary-foreground" />
                <span>Reading your website…</span>
              </>
            ) : (
              <>
                <span>Analyze My Business</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>
      ) : (
        <div className="space-y-6">
          {/* Step 2 Header */}
          <div className="space-y-2">
            <div
              className={
                copy.tone === "success"
                  ? "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent-success/10 border border-accent-success/20 text-xs font-semibold text-accent-success"
                  : "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent-warning/10 border border-accent-warning/20 text-xs font-semibold text-accent-warning"
              }
            >
              {copy.tone === "success" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
              <span>{copy.label}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{copy.heading}</h1>
            <p className="text-sm text-muted-foreground">
              {copy.body}{" "}
              <span className="font-semibold text-foreground">{normalizeDomain(domain)}</span>
            </p>
            {analyzeNote && <p className="text-xs text-muted-foreground">{analyzeNote}</p>}
          </div>

          {/* Inferred Details Box */}
          <div className="rounded-lg border border-border/80 bg-secondary/30 p-4 space-y-4">
            {!isEditing ? (
              <div className="space-y-3.5 text-sm">
                <div>
                  <span className="text-xs uppercase font-semibold text-muted-foreground tracking-wider block mb-0.5">
                    Brand
                  </span>
                  <p className="font-semibold text-foreground text-base">{brandName}</p>
                </div>
                <div>
                  <span className="text-xs uppercase font-semibold text-muted-foreground tracking-wider block mb-0.5">
                    What you sell
                  </span>
                  <p className="text-muted-foreground leading-relaxed">{whatYouSell}</p>
                </div>
                <div>
                  <span className="text-xs uppercase font-semibold text-muted-foreground tracking-wider block mb-0.5">
                    Who it&apos;s for
                  </span>
                  <p className="text-muted-foreground leading-relaxed">{whoItIsFor}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <Label htmlFor="edit-brand" className="text-xs font-semibold text-muted-foreground uppercase">
                    Brand name
                  </Label>
                  <Input
                    id="edit-brand"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className="mt-1 h-9 bg-card text-sm"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-what" className="text-xs font-semibold text-muted-foreground uppercase">
                    What you sell
                  </Label>
                  <Input
                    id="edit-what"
                    value={whatYouSell}
                    placeholder="e.g. CRM software with built-in email sequences"
                    onChange={(e) => setWhatYouSell(e.target.value)}
                    className="mt-1 h-9 bg-card text-sm"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-who" className="text-xs font-semibold text-muted-foreground uppercase">
                    Who it&apos;s for
                  </Label>
                  <Input
                    id="edit-who"
                    value={whoItIsFor}
                    placeholder="e.g. Sales teams at early-stage B2B startups"
                    onChange={(e) => setWhoItIsFor(e.target.value)}
                    className="mt-1 h-9 bg-card text-sm"
                  />
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-border/60 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setIsEditing(!isEditing)}
                className="text-xs font-medium text-primary hover:underline flex items-center gap-1.5"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>{isEditing ? "Done editing" : "Edit details"}</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Change website
              </button>
            </div>
          </div>

          {/* Competitors */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="competitor" className="text-sm font-medium text-foreground flex items-center gap-1.5">
                <Users className="h-4 w-4 text-primary" />
                Competitors to track
              </Label>
              <span className="text-xs text-muted-foreground">
                {competitors.length}/{MAX_COMPETITORS} · Optional
              </span>
            </div>

            {competitors.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {competitors.map((c) => (
                  <li
                    key={c.domain}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/40 py-1 pl-2.5 pr-1 text-xs"
                  >
                    <span className="font-medium text-foreground">{c.name}</span>
                    {c.name !== c.domain && <span className="text-muted-foreground">{c.domain}</span>}
                    {c.isAutoDiscovered && (
                      <Sparkles className="h-3 w-3 text-primary" aria-label="Suggested" />
                    )}
                    <button
                      type="button"
                      onClick={() => setCompetitors((list) => list.filter((x) => x.domain !== c.domain))}
                      className="rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                      aria-label={`Remove ${c.name}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {competitors.length < MAX_COMPETITORS && (
              <div className="flex gap-2">
                <Input
                  id="competitor"
                  value={competitorInput}
                  placeholder="competitor.com"
                  onChange={(e) => {
                    setCompetitorInput(e.target.value);
                    if (competitorError) setCompetitorError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCompetitor();
                    }
                  }}
                  autoComplete="off"
                  className="h-9 bg-secondary/30 text-sm"
                  aria-invalid={!!competitorError}
                  aria-describedby={competitorError ? "competitor-error" : undefined}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddCompetitor}
                  disabled={!competitorInput.trim()}
                  className="h-9 gap-1"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>
            )}
            {competitorError && (
              <p id="competitor-error" className="text-xs text-destructive font-medium">
                {competitorError}
              </p>
            )}
            <p className="text-[12px] text-muted-foreground">
              {competitors.some((c) => c.isAutoDiscovered)
                ? "Suggested by AI from your website. Remove any that aren't real competitors."
                : "Add the brands you compete with most often."}
            </p>
          </div>

          {/* Optional Notes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="notes" className="text-sm font-medium text-foreground">
                Anything else we should know?
              </Label>
              <span className="text-xs text-muted-foreground">Optional</span>
            </div>
            <Textarea
              id="notes"
              rows={2}
              placeholder="Optional — add specific products, markets, or details to help us understand your business."
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              className="resize-none bg-secondary/30 text-sm"
            />
            <p className="text-[12px] text-muted-foreground">
              This helps AnswerOS generate more relevant AI search questions.
            </p>
          </div>

          {error && (
            <p className="text-sm text-destructive font-medium">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="space-y-2">
            <Button
              type="button"
              onClick={handleFinalSubmit}
              disabled={isLoading || !brandName.trim()}
              className="w-full h-11 text-base font-semibold flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Sparkles className="h-4 w-4 animate-spin text-primary-foreground" />
                  <span>Setting up your searches…</span>
                </>
              ) : (
                <>
                  <span>Yes, continue →</span>
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
