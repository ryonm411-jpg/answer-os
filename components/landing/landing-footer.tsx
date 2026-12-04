import Link from "next/link";

const PRODUCT_LINKS = [
  { href: "#product", label: "Product" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/cookies", label: "Cookies" },
  { href: "/subprocessors", label: "Subprocessors" },
];

const linkClass =
  "rounded-sm text-text-secondary transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

export function LandingFooter() {
  return (
    <footer className="overflow-hidden bg-bg-surface pt-16 text-sm">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-3">
          <p className="max-w-xs text-base leading-relaxed text-text-primary/90">
            See how AI assistants recommend your brand, and what to change so they recommend it more.
          </p>
          <nav aria-label="Product" className="flex flex-col gap-3">
            {PRODUCT_LINKS.map((l) => (
              <a key={l.href} href={l.href} className={linkClass}>
                {l.label}
              </a>
            ))}
            <Link href="/demo" className={linkClass}>
              Live demo
            </Link>
          </nav>
          <nav aria-label="Account and legal" className="flex flex-col gap-3">
            <Link href="/sign-in" className={linkClass}>
              Sign in
            </Link>
            {LEGAL_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className={linkClass}>
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <p className="mt-16 text-text-muted">© {new Date().getFullYear()} AnswerOS Inc. All rights reserved.</p>
      </div>

      {/* The name returns at full width */}
      <p
        aria-hidden="true"
        className="mt-6 select-none whitespace-nowrap text-center text-[21vw] font-semibold leading-[0.78] tracking-[-0.06em] text-border"
      >
        AnswerOS
      </p>
    </footer>
  );
}
