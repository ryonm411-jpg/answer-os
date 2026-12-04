"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, ChevronRight, Info } from "lucide-react";
import type { ScoreSummary } from "@/lib/scoring/calculator";
import type { LatestScanSummary } from "@/lib/db/dashboard";
import { FailedChecksModal } from "@/components/dashboard/failed-checks-modal";
import { Button } from "@/components/ui/button";
import { DeltaChip } from "./delta-chip";

interface MentionsOverviewProps {
  summary: ScoreSummary | null;
  latestScan: LatestScanSummary | null;
  /** Change in mention rate (percentage points) since the previous scan. */
  mentionRateDelta?: number | null;
}

export function MentionsOverview({ summary, latestScan, mentionRateDelta = null }: MentionsOverviewProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const validChecks = summary?.validResults ?? latestScan?.validChecks ?? 0;
  const totalChecks = summary?.results ?? latestScan?.totalChecks ?? 0;
  const mentions = summary?.mentions ?? 0;
  const errors = summary?.errors ?? latestScan?.errorChecks ?? 0;
  const mentionRatePercent = validChecks > 0 ? Math.round((mentions / validChecks) * 100) : 0;
  const scanId = latestScan?.id ?? "latest";

  const providers =
    latestScan?.activeProviders && latestScan.activeProviders.length > 0
      ? latestScan.activeProviders
      : [
          { name: "ChatGPT", model: "OpenAI" },
          { name: "Claude", model: "Anthropic" },
          { name: "Gemini", model: "Google" },
          { name: "Perplexity", model: "Sonar" },
        ];

  const engineCount = providers.length;

  return (
    <>
      <Card className="bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-foreground flex items-center justify-between">
            <span>Scan Coverage</span>
            <span className="text-xs font-normal text-muted-foreground">
              {engineCount} AI {engineCount === 1 ? "provider" : "providers"}
            </span>
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4 pt-2">
          {/* Plain-English Summary */}
          <div className="text-sm">
            {totalChecks > 0 ? (
              <p className="text-muted-foreground leading-relaxed">
                AI mentioned <strong className="font-medium text-foreground">{mentions} time{mentions !== 1 ? "s" : ""}</strong> across{" "}
                <strong className="font-medium text-foreground">{validChecks} of {totalChecks}</strong> completed search checks.
                {mentionRatePercent > 0 && (
                  <span className="text-muted-foreground">
                    {" "}That&apos;s a <strong className="text-foreground">{mentionRatePercent}%</strong> mention rate.
                  </span>
                )}
                {errors > 0 && (
                  <span className="text-muted-foreground">
                    {" "}{errors} check{errors !== 1 ? "s" : ""} encountered errors and were excluded.
                  </span>
                )}
              </p>
            ) : (
              <p className="text-muted-foreground">
                Run a scan to see how often AI recommends your brand across customer searches.
              </p>
            )}
          </div>

          {/* KPI strip — hairline-divided cells instead of nested boxes */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px overflow-hidden rounded-lg border border-border/70 bg-border/70">
            <div className="bg-card px-4 py-3.5 space-y-1.5">
              <span className="block text-xs text-muted-foreground">Searches completed</span>
              <div className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                {validChecks}
                <span className="text-sm font-normal text-muted-foreground ml-1">/ {totalChecks}</span>
              </div>
            </div>

            <div className="bg-card px-4 py-3.5 space-y-1.5">
              <span className="block text-xs text-muted-foreground">Times mentioned</span>
              <div className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">{mentions}</div>
            </div>

            <div className="bg-card px-4 py-3.5 space-y-1.5">
              <span className="block text-xs text-muted-foreground">Mention rate</span>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                  {validChecks > 0 ? `${mentionRatePercent}%` : "—"}
                </span>
                {validChecks > 0 && <DeltaChip value={mentionRateDelta} unit="pp" />}
              </div>
            </div>

            <button
              type="button"
              disabled={errors === 0}
              onClick={() => setModalOpen(true)}
              className="group flex flex-col justify-start bg-card px-4 py-3.5 gap-1.5 text-left transition-colors enabled:hover:bg-secondary disabled:cursor-default"
            >
              <span className="flex items-center justify-between text-xs text-muted-foreground">
                Errors
                {errors > 0 && (
                  <span className="flex items-center text-[11px] group-hover:text-foreground">
                    View <ChevronRight className="h-3 w-3 ml-0.5" />
                  </span>
                )}
              </span>
              <span className={`block text-2xl font-semibold tracking-tight tabular-nums ${errors > 0 ? "text-accent-warning" : "text-foreground"}`}>
                {errors}
              </span>
            </button>
          </div>

          {/* Health alert with retry */}
          {errors > 0 && (
            <div className="flex items-start justify-between gap-2.5 rounded-lg border border-border/80 bg-secondary/20 p-3 text-xs text-muted-foreground" role="alert">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-muted-foreground/80 shrink-0 mt-0.5" />
                <div>
                  <span className="font-medium text-foreground/90">
                    {validChecks} of {totalChecks} checks completed successfully — {errors} encountered errors
                  </span>
                  <p className="mt-0.5 text-muted-foreground/80 leading-normal">
                    Errors are excluded from your visibility score. You can retry failed checks or review what caused them.
                  </p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setModalOpen(true)}
                  className="border-border/80 text-muted-foreground hover:text-foreground hover:bg-secondary text-xs h-7 gap-1"
                >
                  <Info className="h-3 w-3" />
                  View errors
                </Button>
              </div>
            </div>
          )}

          {/* AI Provider List */}
          <div className="pt-1 border-t border-border/60">
            <span className="text-xs text-muted-foreground mb-2 block">AI providers monitored</span>
            <div className="flex flex-wrap items-center gap-2">
              {providers.map((p) => (
                <div
                  key={p.name}
                  className="inline-flex items-center gap-1.5 rounded-md bg-secondary px-2 py-1 text-xs text-foreground"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-accent-success" aria-hidden="true" />
                  <span>{p.name}</span>
                  <span className="text-[10px] text-muted-foreground">({p.model})</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <FailedChecksModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        scanId={scanId}
      />
    </>
  );
}
