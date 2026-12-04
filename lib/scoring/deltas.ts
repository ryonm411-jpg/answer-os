import type { ScoredScan } from "./calculator";

export interface ScanDeltas {
  /** Change in visibility score (0–100 points). null when either scan has no score. */
  scorePoints: number | null;
  /** Change in mention rate, in percentage points. null when either scan has no valid checks. */
  mentionRatePoints: number | null;
}

/** Mention rate as a whole percentage, or null when nothing valid was checked. */
export function mentionRatePercent(scan: ScoredScan | null): number | null {
  if (!scan || scan.summary.validResults === 0) return null;
  return Math.round((scan.summary.mentions / scan.summary.validResults) * 100);
}

/** Compares the latest scan with the one before it. */
export function computeScanDeltas(
  current: ScoredScan | null,
  previous: ScoredScan | null
): ScanDeltas {
  const scorePoints =
    current?.score != null && previous?.score != null ? current.score - previous.score : null;

  const currentRate = mentionRatePercent(current);
  const previousRate = mentionRatePercent(previous);
  const mentionRatePoints =
    currentRate !== null && previousRate !== null ? currentRate - previousRate : null;

  return { scorePoints, mentionRatePoints };
}
