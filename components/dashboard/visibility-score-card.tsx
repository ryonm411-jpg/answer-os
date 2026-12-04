"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ScoredScan } from "@/lib/scoring/calculator";
import { DeltaChip } from "./delta-chip";

const GAUGE_RADIUS = 44;
const GAUGE_CIRCUMFERENCE = 2 * Math.PI * GAUGE_RADIUS;

/** Gauge colour follows the danger → warning → success scale from ui-context. */
function getScoreStrokeClass(val: number): string {
  if (val >= 70) return "stroke-accent-success";
  if (val >= 40) return "stroke-accent-warning";
  return "stroke-accent-danger";
}

interface VisibilityScoreCardProps {
  score: ScoredScan | null;
  brandedScore?: ScoredScan | null;
  unbrandedScore?: ScoredScan | null;
  completedAt: string | null;
  /** Change in the all-searches score since the previous scan (shown on the "All searches" tab only). */
  scoreDelta?: number | null;
  activeTab?: "overall" | "branded" | "organic";
  onTabChange?: (tab: "overall" | "branded" | "organic") => void;
}

export function VisibilityScoreCard({
  score,
  brandedScore,
  unbrandedScore,
  completedAt,
  scoreDelta = null,
  activeTab: controlledTab,
  onTabChange,
}: VisibilityScoreCardProps) {
  const [localTab, setLocalTab] = useState<"overall" | "branded" | "organic">("overall");
  const activeTab = controlledTab ?? localTab;
  const handleTabChange = (val: "overall" | "branded" | "organic") => {
    if (onTabChange) {
      onTabChange(val);
    } else {
      setLocalTab(val);
    }
  };

  const currentScoreObj =
    activeTab === "branded"
      ? brandedScore ?? null
      : activeTab === "organic"
      ? unbrandedScore ?? null
      : score ?? null;

  const numericScore = currentScoreObj?.score ?? null;

  const getTabDescription = () => {
    if (numericScore === null) {
      return "Run a scan to see how often AI recommends your brand when customers search for products or services like yours.";
    }
    if (activeTab === "branded") {
      return "How AI responds when customers explicitly ask about your brand by name.";
    }
    if (activeTab === "organic") {
      return "How often AI recommends your brand when customers search without mentioning your name.";
    }
    return "How often AI mentions your brand, where you appear, how you compare to competitors, and the quality of sources citing you.";
  };

  const tabLabel = activeTab === "branded" ? "Brand searches" : activeTab === "organic" ? "General searches" : "All searches";

  return (
    <Card className="bg-card relative overflow-hidden flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
          AI Visibility Score
          <Tooltip>
            <TooltipTrigger aria-label="Score calculation info" className="text-muted-foreground hover:text-foreground">
              <Info className="h-4 w-4" />
            </TooltipTrigger>
            <TooltipContent className="max-w-xs text-xs">
              <p className="font-semibold mb-1">How is this calculated?</p>
              <p>Based on how often your brand is mentioned, where it appears, how positively AI describes it, how visible competitors are, and how authoritative the sources are.</p>
            </TooltipContent>
          </Tooltip>
        </CardTitle>

        <div className="flex items-center gap-2">
          <Tabs value={activeTab} onValueChange={(v) => handleTabChange(v as "overall" | "branded" | "organic")}>
            <TabsList className="h-7 p-0.5 bg-muted/60">
              <TabsTrigger value="overall" className="text-xs h-6 px-2">
                All searches
              </TabsTrigger>
              <TabsTrigger value="branded" className="text-xs h-6 px-2">
                Brand searches
              </TabsTrigger>
              <TabsTrigger value="organic" className="text-xs h-6 px-2">
                General searches
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {numericScore !== null && (
            <span className="text-xs font-medium text-muted-foreground hidden sm:inline">
              {completedAt ? `Scanned ${new Date(completedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "Scale: 0–100"}
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 items-center pt-2">
        <div className="flex items-center gap-6">
          {/* Big Score Display */}
          <div className="relative h-28 w-28 shrink-0">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="50" cy="50" r={GAUGE_RADIUS} fill="none" strokeWidth="6" className="stroke-secondary" />
              {numericScore !== null && (
                <circle
                  cx="50"
                  cy="50"
                  r={GAUGE_RADIUS}
                  fill="none"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={GAUGE_CIRCUMFERENCE}
                  strokeDashoffset={GAUGE_CIRCUMFERENCE * (1 - Math.min(Math.max(numericScore, 0), 100) / 100)}
                  className={`transition-[stroke-dashoffset] duration-700 ease-out ${getScoreStrokeClass(numericScore)}`}
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {numericScore !== null ? (
                <>
                  <span className="text-4xl font-semibold tracking-tight tabular-nums text-foreground">{numericScore}</span>
                  <span className="text-[10px] font-medium text-muted-foreground">of 100</span>
                </>
              ) : (
                <span className="text-xs font-medium text-muted-foreground">No score</span>
              )}
            </div>
          </div>

          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <div className="text-base font-medium text-foreground">
                {numericScore !== null ? tabLabel : "No score yet"}
              </div>
              {activeTab === "overall" && numericScore !== null && (
                <DeltaChip value={scoreDelta} unit="pts" />
              )}
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {getTabDescription()}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
