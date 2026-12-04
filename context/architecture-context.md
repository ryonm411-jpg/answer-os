# Architecture Context

## Stack

| Layer              | Technology                  | Role                                                  |
| ------------------ | --------------------------- | ----------------------------------------------------- |
| Framework          | Next.js 16 (App Router), React 19 | Full-stack: SSR, API routes, server components        |
| Language           | TypeScript (strict mode)    | Type safety across the entire codebase                |
| UI                 | Tailwind CSS v4 + shadcn/ui | Utility-first CSS, pre-built accessible components    |
| Icons              | Lucide React                | Stroke-based icon library                             |
| Auth               | Clerk (email + Google SSO)  | User authentication, session management               |
| Database           | Prisma + PostgreSQL (Neon)  | ORM + serverless Postgres with branching              |
| Background Jobs    | Trigger.dev                 | Async prompt scanning, report generation              |
| Cache              | Upstash Redis               | Scan result caching, rate limit counters              |
| AI Providers       | Vercel AI SDK over OpenAI, Anthropic, Gemini, Perplexity, DeepSeek, Groq, NVIDIA NIM, OpenRouter | LLM APIs for prompt scanning |
| Payments           | Stripe                      | Subscription checkout, billing portal                 |
| Email (planned)    | Resend                      | Weekly reports — not yet implemented                  |
| Analytics          | PostHog                     | Product analytics, signup tracking, feature usage     |
| Monitoring         | Sentry                      | Error tracking, performance monitoring                |
| Hosting            | Vercel                      | Deployment, preview environments, serverless functions|

## System Boundaries

- `app/` — Next.js App Router: pages, layouts, API route handlers
- `components/` — React components, organized by feature domain (landing, dashboard, onboarding, shared)
- `lib/` — Business logic, utilities, shared helpers
- `lib/providers/` — AI provider abstraction layer (`AIProvider` interface with `.ask(prompt)` method)
- `lib/db/` — Prisma client singleton, database query helpers, seed scripts
- `lib/scan/` — Scan prompt building, tolerant response parsing, citation extraction
- `lib/recommendations/` — Evidence-based recommendation generator
- `lib/stripe/` — Stripe client, plans, webhook handling
- `lib/analytics/`, `lib/monitoring/` — PostHog and Sentry wrappers
- `lib/jobs/` — Trigger.dev job definitions (scan execution, weekly report generation)
- `lib/scoring/` — Visibility score calculation algorithm and weight constants
- `lib/prompts/` — Curated prompt library and AI-driven prompt suggestion generator
- `lib/onboarding/` — Homepage metadata fetch (SSRF-guarded) and AI business-profile inference for onboarding
- `prisma/` — Schema and migrations (client generated to `generated/prisma`)

## Storage Model

- **PostgreSQL (Neon):** All relational data — users, companies, scans, scan results, prompts, competitors, recommendations, subscriptions. This is the source of truth for all persistent data.
- **Upstash Redis:** Ephemeral cache layer — scan result caching (24h default TTL), rate limit counters, temporary job state. Nothing in Redis is irreplaceable; all data can be reconstructed from PostgreSQL or re-scanned.

## Auth and Access Model

- Every user signs in via Clerk (email/password or Google SSO)
- Each user has exactly one company (1:1 relationship in MVP)
- Company resources (scans, results, recommendations) are owned by the user
- No shared access, teams, organizations, or RBAC in MVP
- Stripe webhooks are the source of truth for subscription status — never the client

## Invariants

1. Route handlers and server components do not run long-lived work — all AI scanning is delegated to Trigger.dev background jobs. Exceptions: single, time-capped AI calls for interactive setup (`/api/prompts/generate`, `/api/onboarding/analyze`, 20 s timeout)
2. AI provider calls always go through the abstraction layer (`lib/providers/`) — no direct API calls from route handlers or components
3. Scan results are always cached in Redis before being persisted to PostgreSQL — cache-first read path
4. The visibility score is always computed server-side — never calculated or exposed as client-side logic
5. Stripe webhooks are the sole authority for subscription status — the database row is updated only by the webhook handler
6. Domain validation is enforced at the API boundary before any scan is queued
7. Each scan is idempotent — re-running a scan overwrites previous results for the same company+prompt+provider combination
8. Server-side fetches of user-supplied hosts go through `lib/onboarding/fetch-homepage.ts`: public DNS only (private/loopback/link-local refused), every redirect re-validated, ports 80/443 only, 5 s timeout, 512 KB cap
