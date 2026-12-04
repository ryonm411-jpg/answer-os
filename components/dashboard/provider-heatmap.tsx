"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Grid3x3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { normalizeEntityName } from "@/lib/utils/entity";
import { PROVIDER_ITEMS } from "@/lib/providers/display";
import type { ProviderMatrix } from "@/lib/scoring/provider-matrix";

interface ProviderHeatmapProps {
  matrix: ProviderMatrix;
}

/** Five shading steps on the primary accent, from faint to solid. */
function cellClass(value: number | null): string {
  if (value === null) return "bg-transparent text-muted-foreground";
  if (value >= 80) return "bg-primary/80 text-primary-foreground";
  if (value >= 60) return "bg-primary/60 text-primary-foreground";
  if (value >= 40) return "bg-primary/40 text-foreground";
  if (value >= 20) return "bg-primary/20 text-foreground";
  if (value > 0) return "bg-primary/10 text-foreground";
  return "bg-secondary/60 text-muted-foreground";
}

export function ProviderHeatmap({ matrix }: ProviderHeatmapProps) {
  const { providers, rows } = matrix;

  return (
    <Card className="bg-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-foreground">
          <span className="flex items-center gap-2">
            <Grid3x3 className="h-4 w-4 text-muted-foreground" />
            Visibility by AI Model
          </span>
          <p className="mt-0.5 text-xs font-normal text-muted-foreground">
            How often each AI model mentions each brand in the latest scan
          </p>
        </CardTitle>
      </CardHeader>

      <CardContent className="pt-2">
        {providers.length === 0 || rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-6 text-center border border-dashed border-border rounded-lg bg-secondary/20 my-2">
            <Grid3x3 className="h-6 w-6 text-muted-foreground/60 mb-2" />
            <p className="text-xs text-muted-foreground">
              No per-model results yet. Run a scan to compare visibility across AI models.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-1 text-xs">
              <thead>
                <tr className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="px-2 py-1.5 text-left font-medium">
                    Brand
                  </th>
                  {providers.map((p) => (
                    <th key={p} scope="col" className="px-2 py-1.5 text-center font-medium">
                      {PROVIDER_ITEMS[p]?.name ?? p}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.name}>
                    <th scope="row" className="px-2 py-1.5 text-left font-medium text-foreground">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate max-w-[140px]">{normalizeEntityName(row.name)}</span>
                        {row.isPrimary && (
                          <span className="rounded bg-primary/15 px-1.5 py-px text-[10px] font-medium text-primary">
                            You
                          </span>
                        )}
                      </span>
                    </th>
                    {row.cells.map((value, i) => (
                      <td
                        key={providers[i]}
                        className={cn(
                          "rounded-md px-2 py-2 text-center font-medium tabular-nums",
                          cellClass(value),
                          row.isPrimary && "ring-1 ring-inset ring-primary/40"
                        )}
                        title={
                          value === null
                            ? `No valid ${PROVIDER_ITEMS[providers[i]]?.name ?? providers[i]} checks`
                            : `${normalizeEntityName(row.name)} appears in ${value}% of ${PROVIDER_ITEMS[providers[i]]?.name ?? providers[i]} answers`
                        }
                      >
                        {value === null ? "—" : `${value}%`}
                      </td>
                    ))}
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
