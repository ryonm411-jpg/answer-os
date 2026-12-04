import Image from "next/image";
import { cn } from "@/lib/utils";

interface TourRow {
  id: string;
  title: string;
  body: string;
  points: string[];
  image: { src: string; width: number; height: number; alt: string };
}

const ROWS: TourRow[] = [
  {
    id: "rankings",
    title: "See who AI recommends instead",
    body: "Every scan ranks you against the brands AI names in the same answers, so you see exactly who is taking your spot.",
    points: [
      "Visibility, share of voice, sentiment and average position for each brand",
      "Change since your last scan on every row",
      "Competitors found automatically from the answers themselves",
    ],
    image: {
      src: "/landing/rankings.png",
      width: 2480,
      height: 809,
      alt: "Competitor rankings table: Northwind CRM 75%, PipelinePro 68%, the sample brand 55% marked You, Contoso Sales 43%, Fabrikam Deals 30%.",
    },
  },
  {
    id: "models",
    title: "Find the models that skip you",
    body: "One assistant can name you while another never does. The model grid shows where each brand shows up.",
    points: [
      "Mention rate per brand for each AI model",
      "Your row highlighted so gaps stand out",
      "Gemini, Groq and NVIDIA on Free; ChatGPT, Claude and Perplexity on Pro",
    ],
    image: {
      src: "/landing/heatmap.png",
      width: 1240,
      height: 684,
      alt: "Grid of mention rates by brand and AI model, for ChatGPT, Claude, Gemini and Perplexity.",
    },
  },
  {
    id: "fixes",
    title: "Get a fix list, not a report",
    body: "Recommendations come from what the scan saw: which competitor was cited, in how many questions, and what to publish about it.",
    points: [
      "Ranked by priority, grouped by type of fix",
      "Comparison pages, FAQ answers, positioning",
      "Tick each one off as you ship it",
    ],
    image: {
      src: "/landing/recommendations.png",
      width: 2480,
      height: 820,
      alt: "Recommendation cards, such as creating a comparison page against Northwind CRM, which was cited in 13 AI answers where the sample brand was missing.",
    },
  },
  {
    id: "tracking",
    title: "Check that your fixes worked",
    body: "Re-scan after you publish and watch your visibility move against competitors over time.",
    points: [
      "Visibility trend for you and your competitors",
      "Score and mention rate change since the last scan",
      "Full trend history and recurring scans on Pro",
    ],
    image: {
      src: "/landing/trend.png",
      width: 1240,
      height: 766,
      alt: "Line chart of visibility over five weeks; the sample brand rises from about 30% to 55%.",
    },
  },
];

export function ProductTour() {
  return (
    <section
      id="product"
      aria-labelledby="product-heading"
      className="scroll-mt-20 bg-background pb-28 pt-24 md:pb-40 md:pt-32"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="landing-reveal">
          <h2
            id="product-heading"
            className="max-w-3xl text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-text-primary md:text-6xl"
          >
            Everything your first scan shows you
          </h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-text-primary/90">
            These are real screens from the demo workspace, filled with sample
            data and scored by the same engine your scans use.
          </p>
        </div>

        <div className="mt-20 space-y-28 md:mt-28 md:space-y-40">
          {ROWS.map((row, i) => {
            const imageFirst = i % 2 === 1;
            const wide = row.image.width / row.image.height > 2;
            return (
              <article
                key={row.id}
                id={row.id}
                className={cn(
                  "grid items-center gap-10 scroll-mt-24",
                  wide ? "lg:grid-cols-12" : "lg:grid-cols-2 lg:gap-16",
                )}
              >
                <div
                  className={cn(
                    "landing-reveal",
                    wide ? "lg:col-span-4" : "",
                    imageFirst && "lg:order-2",
                  )}
                >
                  <h3 className="text-3xl font-semibold leading-tight tracking-[-0.02em] text-text-primary">
                    {row.title}
                  </h3>
                  <p className="mt-4 text-lg leading-relaxed text-text-primary/90">
                    {row.body}
                  </p>
                  <ul className="mt-6 space-y-3 text-base text-text-secondary">
                    {row.points.map((point) => (
                      <li key={point} className="flex gap-3">
                        <span
                          className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                          aria-hidden="true"
                        />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>

                <figure
                  className={cn(
                    "landing-reveal",
                    wide ? "lg:col-span-8" : "",
                    imageFirst && "lg:order-1",
                  )}
                >
                  <div className="overflow-hidden rounded-xl bg-bg-surface p-2 sm:p-3">
                    <Image
                      src={row.image.src}
                      alt={row.image.alt}
                      width={row.image.width}
                      height={row.image.height}
                      sizes={
                        wide
                          ? "(min-width: 1024px) 740px, 100vw"
                          : "(min-width: 1024px) 540px, 100vw"
                      }
                      className="h-auto w-full rounded-lg"
                    />
                  </div>
                </figure>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
