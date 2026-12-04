const WORKFLOW_STEPS = [
  {
    phase: "Ask",
    description: "Enter your website. AnswerOS drafts the buyer questions for your category, and you can edit or add your own.",
  },
  {
    phase: "Scan",
    description: "Each question is put to several AI assistants in the background. A typical scan finishes in two to four minutes.",
  },
  {
    phase: "Read",
    description: "See whether you were mentioned, in what position, with what tone, next to which competitors and sources.",
  },
  {
    phase: "Fix",
    description: "Work through recommendations built from the evidence: comparison pages, FAQ answers, clearer positioning.",
  },
  {
    phase: "Track",
    description: "Re-scan after you publish to see whether your visibility moved and who moved with you.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="scroll-mt-20 bg-bg-surface py-28 md:py-36"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="landing-reveal grid gap-6 lg:grid-cols-12 lg:items-end">
          <h2
            id="how-heading"
            className="text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-text-primary md:text-6xl lg:col-span-7"
          >
            From your website to a fix list
          </h2>
          <p className="text-lg leading-relaxed text-text-primary/90 lg:col-span-5">
            No setup, no tracking code. You give us a domain; we do the asking and the reading.
          </p>
        </div>

        <ol className="mt-16 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:mt-24 lg:grid-cols-5">
          {WORKFLOW_STEPS.map((step) => (
            <li key={step.phase} className="landing-reveal">
              <p className="text-3xl font-semibold tracking-[-0.02em] text-primary">{step.phase}</p>
              <p className="mt-4 text-base leading-relaxed text-text-primary/90">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
