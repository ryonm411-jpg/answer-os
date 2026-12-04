"use client";

import { Plus } from "lucide-react";

const FAQS = [
  {
    question: "What does AnswerOS actually scan?",
    answer:
      "AnswerOS scans buyer-intent queries across 6 AI providers (Google Gemini, Groq, NVIDIA NIM, OpenAI ChatGPT, Anthropic Claude, and Perplexity). Each scan evaluates whether your brand is mentioned, what position rank it holds, the sentiment tone, and which competing brands and web publications are cited.",
  },
  {
    question: "How does the free scan work?",
    answer:
      "Enter your website and create an account. AnswerOS reads your homepage, suggests your brand details and competitors for you to confirm, drafts buyer questions for your category, and runs your first scan on the free AI providers (Gemini, Groq, NVIDIA NIM). No credit card is needed.",
  },
  {
    question: "What exactly is AI visibility?",
    answer:
      "AI visibility measures how frequently and favorably your brand appears when prospective customers ask AI search engines and assistants for recommendations, comparisons, and solutions in your category.",
  },
  {
    question: "What do I get without paying?",
    answer:
      "On the Free Tier, you get full domain onboarding, prompt workspace access, and AI visibility scanning across 3 core providers (Gemini, Groq, NVIDIA NIM), plus visibility scoring, competitor mentions, and prioritized recommendations.",
  },
  {
    question: "How long does a scan take?",
    answer:
      "Scans run in the background so your browser never freezes. A typical scan across a full set of category prompts completes in approximately 2 to 4 minutes.",
  },
  {
    question: "Why can AI answers change between scans?",
    answer:
      "AI models generate responses probabilistically and continuously ingest updated web data, reviews, and citations. That's why recurring monitoring is essential to detect when your rank or competitor share shifts.",
  },
  {
    question: "How is the visibility score calculated?",
    answer:
      "Your 0–100 score is computed server-side using five weighted factors: Mention Rate (30%), Average Rank (25%), Sentiment (20%), Competitor Share (15%), and Source Authority (10%).",
  },
  {
    question: "Does AnswerOS guarantee that AI will recommend my brand?",
    answer:
      "No. No platform can control what AI models ultimately output. AnswerOS provides empirical diagnostic data, citation tracking, and evidence-based recommendations to help you create the content and schema that AI engines favor.",
  },
  {
    question: "How is my company data handled?",
    answer:
      "We only store your company domain, competitor domains, prompt sets, and scan metrics necessary to compute your dashboard. All analytics are strictly telemetry-only with zero personal data collection.",
  },
];

export function LandingFaq() {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-20 bg-bg-surface py-28 md:py-36">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16">
        <div className="landing-reveal lg:col-span-4">
          <h2
            id="faq-heading"
            className="text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-text-primary md:text-6xl lg:sticky lg:top-28"
          >
            Questions, answered
          </h2>
        </div>

        <div className="space-y-2 lg:col-span-8">
          {FAQS.map((faq) => (
            <details
              key={faq.question}
              className="landing-reveal group rounded-lg bg-background/60 px-6 py-5 transition-colors open:bg-background [&_summary::-webkit-details-marker]:hidden"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-medium text-text-primary transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm">
                {faq.question}
                <Plus className="h-5 w-5 shrink-0 text-text-secondary transition-transform duration-200 group-open:rotate-45" aria-hidden="true" />
              </summary>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-text-primary/90">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
