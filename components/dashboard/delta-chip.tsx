import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface DeltaChipProps {
  /** Change since the previous scan; null hides the chip. */
  value: number | null;
  /** Unit after the number, e.g. "pts" or "pp". */
  unit: string;
  className?: string;
}

/** Small change indicator: green up, red down, muted when flat. */
export function DeltaChip({ value, unit, className }: DeltaChipProps) {
  if (value === null) return null;

  const direction = value > 0 ? "up" : value < 0 ? "down" : "flat";
  const Icon = direction === "up" ? ArrowUpRight : direction === "down" ? ArrowDownRight : Minus;
  const label =
    direction === "flat"
      ? "No change since last scan"
      : `${direction === "up" ? "Up" : "Down"} ${Math.abs(value)} ${unit} since last scan`;

  return (
    <span
      title={label}
      aria-label={label}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
        direction === "up" && "border-accent-success/30 bg-accent-success/10 text-accent-success",
        direction === "down" && "border-accent-danger/30 bg-accent-danger/10 text-accent-danger",
        direction === "flat" && "border-border bg-secondary/40 text-muted-foreground",
        className
      )}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {direction === "flat" ? "0" : `${value > 0 ? "+" : "−"}${Math.abs(value)}`}
      <span className="font-normal opacity-80">{unit}</span>
    </span>
  );
}
