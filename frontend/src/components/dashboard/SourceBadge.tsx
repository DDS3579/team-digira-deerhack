import { Badge } from "@/components/ui/badge";
import type { DataSource, TemperatureBand } from "@/lib/contracts";
import type {
  BatchStatus,
  DeviceHealthStatus,
  ProcessBand,
  ProcessProfileStatus,
} from "@/lib/contracts/index";
import { cn } from "@/lib/utils";

export function SourceBadge({ source }: { source: DataSource }) {
  if (source === "live") {
    return (
      <Badge className="bg-emerald-600 text-white hover:bg-emerald-600 font-semibold tracking-wide">
        <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-white" />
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

const BAND_LABELS: Record<TemperatureBand | ProcessBand, string> = {
  low: "Low (<25°C)",
  main: "Main (25–27°C)",
  final: "Final (27–29°C)",
  finish: "Finish (27–29°C)",
  over: "Over-Profile (>29°C)",
};

const BAND_STYLES: Record<TemperatureBand | ProcessBand, string> = {
  low: "border-amber-300 bg-amber-50 text-amber-900",
  main: "border-emerald-300 bg-emerald-50 text-emerald-900",
  final: "border-amber-400 bg-amber-100 text-amber-950",
  finish: "border-amber-400 bg-amber-100 text-amber-950",
  over: "border-red-400 bg-red-600 text-white",
};

export function BandBadge({ band }: { band: TemperatureBand | ProcessBand | null }) {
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

export function BatchStatusBadge({ status }: { status: BatchStatus }) {
  if (status === "active") {
    return (
      <Badge className="bg-sky-600 text-white hover:bg-sky-600 font-medium">
        Active
      </Badge>
    );
  }
  if (status === "completed") {
    return (
      <Badge variant="outline" className="border-slate-300 bg-slate-100 text-slate-800 font-medium">
        Completed
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="border-slate-300 bg-white text-slate-600 font-medium">
      Draft
    </Badge>
  );
}

export function ProfileStatusBadge({ status }: { status: ProcessProfileStatus }) {
  if (status === "validated") {
    return (
      <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-800 text-[10px]">
        VALIDATED PROFILE
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="border-amber-400 bg-amber-50 text-amber-900 text-[10px]">
      DEMO PROFILE
    </Badge>
  );
}

export function DeviceStateBadge({
  status,
  ageSeconds,
}: {
  status: DeviceHealthStatus;
  ageSeconds: number | null;
}) {
  const ageText = ageSeconds !== null ? ` · ${Math.round(ageSeconds)}s ago` : "";
  if (status === "online") {
    return (
      <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-800">
        Online{ageText}
      </Badge>
    );
  }
  if (status === "delayed") {
    return (
      <Badge variant="outline" className="border-amber-400 bg-amber-50 text-amber-900">
        Delayed{ageText}
      </Badge>
    );
  }
  if (status === "offline") {
    return (
      <Badge variant="outline" className="border-red-300 bg-red-50 text-red-800">
        Offline{ageText}
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="border-slate-300 bg-slate-50 text-slate-600">
      Never seen
    </Badge>
  );
}
