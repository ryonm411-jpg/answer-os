"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Lightbulb, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { updateRecommendationCompleted } from "@/lib/api/recommendations";
import type { DashboardRecommendationItem } from "@/lib/db/dashboard";

interface RecommendationsListProps {
  recommendations: DashboardRecommendationItem[];
  /** Demo mode: toggles stay local and are never sent to the API. */
  readOnly?: boolean;
}

const PRIORITY_STYLES = {
  high: { label: "High priority", dot: "bg-accent-danger" },
  medium: { label: "Medium priority", dot: "bg-accent-warning" },
  low: { label: "Low priority", dot: "bg-muted-foreground" },
} as const;

function PriorityBadge({ priority }: { priority: number }) {
  const style = priority <= 1 ? PRIORITY_STYLES.high : priority === 2 ? PRIORITY_STYLES.medium : PRIORITY_STYLES.low;
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground/90">
      <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} aria-hidden="true" />
      {style.label}
    </span>
  );
}

export function RecommendationsList({ recommendations, readOnly = false }: RecommendationsListProps) {
  // Local completed state, seeded from server data, so toggles update instantly
  const [completedById, setCompletedById] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(recommendations.map((r) => [r.id, r.completed]))
  );
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const [errorById, setErrorById] = useState<Record<string, string>>({});

  const isCompleted = (id: string, fallback: boolean) => completedById[id] ?? fallback;
  const pendingCount = recommendations.filter((r) => !isCompleted(r.id, r.completed)).length;
  const doneCount = recommendations.length - pendingCount;

  const handleToggle = async (item: DashboardRecommendationItem) => {
    if (pendingIds.has(item.id)) return;

    const previous = isCompleted(item.id, item.completed);
    const next = !previous;

    setCompletedById((s) => ({ ...s, [item.id]: next }));
    setErrorById((s) => {
      const rest = { ...s };
      delete rest[item.id];
      return rest;
    });

    if (readOnly) return;

    setPendingIds((s) => new Set(s).add(item.id));
    try {
      await updateRecommendationCompleted(item.id, next);
    } catch (err) {
      // Roll back the optimistic update
      setCompletedById((s) => ({ ...s, [item.id]: previous }));
      setErrorById((s) => ({
        ...s,
        [item.id]: err instanceof Error ? err.message : "Failed to update",
      }));
    } finally {
      setPendingIds((s) => {
        const copy = new Set(s);
        copy.delete(item.id);
        return copy;
      });
    }
  };

  return (
    <Card className="bg-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-foreground flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-muted-foreground" />
            Actionable Recommendations
          </span>
          <span className="text-xs font-normal text-muted-foreground">
            {pendingCount} Pending
            {doneCount > 0 && <span className="text-accent-success"> · {doneCount} Done</span>}
          </span>
        </CardTitle>
      </CardHeader>

      <CardContent className="pt-2">
        {recommendations.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center border border-dashed border-border rounded-lg bg-secondary/20 my-2">
            <Lightbulb className="h-6 w-6 text-muted-foreground/60 mb-2" />
            <p className="text-xs text-muted-foreground">
              No recommendations queued. Complete additional scans to generate fresh optimization recommendations.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {recommendations.map((item) => {
              const done = isCompleted(item.id, item.completed);
              const saving = pendingIds.has(item.id);
              const error = errorById[item.id];

              return (
                <div
                  key={item.id}
                  className={cn(
                    "flex gap-3 p-4 rounded-lg border transition-colors",
                    done
                      ? "border-border/50 bg-transparent"
                      : "border-border/70 bg-secondary/30 hover:border-border-hover"
                  )}
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={done}
                    aria-label={done ? `Mark "${item.title}" as pending` : `Mark "${item.title}" as done`}
                    onClick={() => handleToggle(item)}
                    disabled={saving}
                    className={cn(
                      "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                      "disabled:cursor-wait disabled:opacity-60",
                      done
                        ? "border-accent-success bg-accent-success text-background"
                        : "border-border-hover hover:border-accent-success/70"
                    )}
                  >
                    {done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </button>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <PriorityBadge priority={item.priority} />
                      <span className="text-[11px] text-muted-foreground before:mr-2 before:content-['·']">
                        {item.category}
                      </span>
                      {item.estimatedImpact !== null && (
                        <Badge
                          className="ml-auto gap-1 border-transparent bg-accent-success/10 text-accent-success hover:bg-accent-success/15 text-[11px] font-medium tabular-nums"
                          title="Estimated visibility score improvement"
                        >
                          <TrendingUp className="h-3 w-3" />
                          +{item.estimatedImpact}% est. impact
                        </Badge>
                      )}
                    </div>

                    <div className={cn("space-y-1 transition-opacity", done && "opacity-60")}>
                      <h4
                        className={cn(
                          "text-sm font-medium text-foreground leading-snug",
                          done && "line-through decoration-muted-foreground"
                        )}
                      >
                        {item.title}
                      </h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    {error && (
                      <p className="text-xs text-destructive" role="alert">
                        {error}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
