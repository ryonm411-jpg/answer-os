"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Info, ExternalLink } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { CompetitorLeaderboardRow } from "@/lib/db/dashboard";
import { normalizeEntityName } from "@/lib/utils/entity";
import { cn } from "@/lib/utils";
import { DeltaChip } from "./delta-chip";

interface CompetitorLeaderboardProps {
  competitors: CompetitorLeaderboardRow[];
  hasScanData: boolean;
}

export function CompetitorLeaderboard({
  competitors,
  hasScanData,
}: CompetitorLeaderboardProps) {
  const [showAll, setShowAll] = useState(false);

  // Collapsed view keeps the top 7 plus your own row if it ranks lower
  const displayedCompetitors = showAll
    ? competitors
    : competitors.filter((row, i) => i < 7 || row.isPrimary);

  return (
    <Card className="bg-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-foreground flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              Competitor Rankings
            </span>
            <p className="text-xs font-normal text-muted-foreground">
              Your brand vs competitors in the latest scan
            </p>
          </div>

          {hasScanData && competitors.length > 7 && (
            <button
              type="button"
              onClick={() => setShowAll(!showAll)}
              className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              <span>{showAll ? "Show Top 7" : "Show All"}</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="pt-2">
        {!hasScanData ? (
          <div className="flex flex-col items-center justify-center p-6 text-center border border-dashed border-border rounded-lg bg-secondary/20 my-2">
            <Users className="h-6 w-6 text-muted-foreground/60 mb-2" />
            <p className="text-xs text-muted-foreground">
              No scan data available yet. Run a scan to measure competitor visibility and rankings.
            </p>
          </div>
        ) : competitors.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-6 text-center border border-dashed border-border rounded-lg bg-secondary/20 my-2">
            <Users className="h-6 w-6 text-muted-foreground/60 mb-2" />
            <p className="text-xs text-muted-foreground">
              No brand mentions detected in the latest scan.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border/70">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-border/70 bg-secondary/50 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="py-2 px-3 w-8">
                    #
                  </th>
                  <th scope="col" className="py-2 px-3">
                    Brand
                  </th>
                  <th scope="col" className="py-2 px-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <span>Visibility</span>
                      <Tooltip>
                        <TooltipTrigger className="inline-flex items-center text-muted-foreground hover:text-foreground">
                          <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs max-w-xs">
                          Percentage of valid scan responses mentioning this brand.
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </th>
                  <th scope="col" className="py-2 px-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <span>Change</span>
                      <Tooltip>
                        <TooltipTrigger className="inline-flex items-center text-muted-foreground hover:text-foreground">
                          <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs max-w-xs">
                          Visibility change in percentage points since the previous scan.
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </th>
                  <th scope="col" className="py-2 px-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <span>SOV</span>
                      <Tooltip>
                        <TooltipTrigger className="inline-flex items-center text-muted-foreground hover:text-foreground">
                          <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs max-w-xs">
                          Share of voice: this brand&apos;s share of all brand mentions across AI answers.
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </th>
                  <th scope="col" className="py-2 px-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <span>Sentiment</span>
                      <Tooltip>
                        <TooltipTrigger className="inline-flex items-center text-muted-foreground hover:text-foreground">
                          <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs max-w-xs">
                          Average tone/sentiment score (0–100 scale) of brand mentions across AI models.
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </th>
                  <th scope="col" className="py-2 px-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <span>Avg. position</span>
                      <Tooltip>
                        <TooltipTrigger className="inline-flex items-center text-muted-foreground hover:text-foreground">
                          <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs max-w-xs">
                          Average position in the recommendation list when mentioned (lower is better — position 1 means mentioned first).
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {displayedCompetitors.map((row) => (
                  <tr
                    key={row.name}
                    className={cn(
                      "transition-colors",
                      row.isPrimary ? "bg-primary/[0.06] shadow-[inset_2px_0_0_var(--accent-primary)] hover:bg-primary/10" : "hover:bg-secondary/40"
                    )}
                  >
                    {/* Rank */}
                    <td className="py-3 px-3 tabular-nums text-muted-foreground">
                      {row.rank}
                    </td>

                    {/* Brand Logo / Name */}
                    <td className="py-3 px-3 font-medium text-foreground">
                      <div className="flex items-center gap-2">
                        {/* Placeholder logo icon / favicon */}
                        <div className="h-6 w-6 rounded-md bg-secondary flex items-center justify-center text-[11px] font-medium text-muted-foreground shrink-0">
                          {normalizeEntityName(row.name).charAt(0).toUpperCase()}
                        </div>
                        <span className="truncate max-w-[140px]">
                          {normalizeEntityName(row.name)}
                        </span>
                        {row.isPrimary && (
                          <span className="rounded bg-primary/15 px-1.5 py-px text-[10px] font-medium text-primary">
                            You
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Visibility Percentage */}
                    <td className="py-3 px-3 text-right tabular-nums font-medium text-foreground">
                      {row.visibilityPercent}%
                    </td>

                    {/* Change since previous scan */}
                    <td className="py-3 px-3 text-right">
                      {row.visibilityChange === null ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <DeltaChip value={row.visibilityChange} unit="pp" />
                      )}
                    </td>

                    {/* Share of voice */}
                    <td className="py-3 px-3 text-right tabular-nums text-muted-foreground">
                      {row.shareOfVoice}%
                    </td>

                    {/* Sentiment Score Badge */}
                    <td className="py-3 px-3 text-right tabular-nums">
                      <span className="inline-flex items-center justify-end gap-1.5 text-foreground">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            row.sentimentScore >= 75
                              ? "bg-accent-success"
                              : row.sentimentScore >= 50
                              ? "bg-accent-warning"
                              : "bg-accent-danger"
                          )}
                        />
                        {row.sentimentScore}
                      </span>
                    </td>

                    {/* Position */}
                    <td className="py-3 px-3 text-right tabular-nums text-muted-foreground">
                      {row.averagePosition.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
