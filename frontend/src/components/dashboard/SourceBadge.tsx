import { Badge } from "@/components/ui/badge";
import type { DataSource, TemperatureBand } from "@/lib/contracts";
import { cn } from "@/lib/utils";

export function SourceBadge({ source }: { source: DataSource }) {
  if (source === "live") {
    return (
      <Badge className="bg-emerald-600 text-white hover:bg-emerald-600 font-semibold tracking-wide">
        <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-white animate-pulse" />
        LIVE
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="border-amber-400 bg-amber-50 text-amber-900 font-semibold tracking-wide"
    >
      SIMULATION
    </Badge>
  );
}

const BAND_LABELS: Record<TemperatureBand, string> = {
  low: "Low (<45°C)",
  main: "Main (45–55°C)",
  final: "Final (55–65°C)",
  over: "Over-Temp (>65°C)",
};

const BAND_STYLES: Record<TemperatureBand, string> = {
  low: "border-amber-300 bg-amber-50 text-amber-900",
  main: "border-emerald-300 bg-emerald-50 text-emerald-900",
  final: "border-amber-400 bg-amber-100 text-amber-950",
  over: "border-red-400 bg-red-600 text-white",
};

export function BandBadge({ band }: { band: TemperatureBand | null }) {
  if (!band) {
    return (
      <Badge variant="outline" className="text-slate-500">
        No reading
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className={cn("font-medium", BAND_STYLES[band])}>
      {BAND_LABELS[band]}
    </Badge>
  );
}
