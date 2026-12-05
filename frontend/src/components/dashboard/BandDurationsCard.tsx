import { Clock, WifiOff } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { BandDurations, DataGap } from "@/lib/contracts";

function formatMinutes(min: number): string {
  if (min < 60) {
    return `${min.toFixed(1)} min`;
  }
  const hours = Math.floor(min / 60);
  const rem = min % 60;
  return `${hours}h ${rem.toFixed(0)}m`;
}

export function BandDurationsCard({
  durations,
  gaps,
}: {
  durations: BandDurations;
  gaps: readonly DataGap[];
}) {
  const totalTracked =
    durations.lowMinutes +
    durations.mainMinutes +
    durations.finalMinutes +
    durations.overMinutes +
    durations.gapMinutes;

  const pct = (value: number) =>
    totalTracked > 0 ? `${((value / totalTracked) * 100).toFixed(1)}%` : "0%";

  return (
    <Card className="bg-white">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base font-semibold text-slate-900">
          Band Durations &amp; Data Gaps
        </CardTitle>
        <Clock className="h-4 w-4 text-slate-400" />
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Proportional tracker bar */}
        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 flex">
          <div className="bg-amber-300" style={{ width: pct(durations.lowMinutes) }} title="Low" />
          <div className="bg-emerald-500" style={{ width: pct(durations.mainMinutes) }} title="Main" />
          <div className="bg-amber-500" style={{ width: pct(durations.finalMinutes) }} title="Final" />
          <div className="bg-red-500" style={{ width: pct(durations.overMinutes) }} title="Over" />
          <div className="bg-slate-400" style={{ width: pct(durations.gapMinutes) }} title="Data Gaps" />
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-lg border bg-emerald-50/50 p-2.5">
            <div className="text-xs text-emerald-800">Main (45–55°C)</div>
            <div className="font-semibold text-slate-900">
              {formatMinutes(durations.mainMinutes)}
            </div>
          </div>
          <div className="rounded-lg border bg-amber-50/50 p-2.5">
            <div className="text-xs text-amber-800">Final (55–65°C)</div>
            <div className="font-semibold text-slate-900">
              {formatMinutes(durations.finalMinutes)}
            </div>
          </div>
          <div className="rounded-lg border bg-red-50/50 p-2.5">
            <div className="text-xs text-red-800">Over (&gt;65°C)</div>
            <div className="font-semibold text-slate-900">
              {formatMinutes(durations.overMinutes)}
            </div>
          </div>
          <div className="rounded-lg border bg-slate-50 p-2.5">
            <div className="text-xs text-slate-600">Low (&lt;45°C)</div>
            <div className="font-semibold text-slate-900">
              {formatMinutes(durations.lowMinutes)}
            </div>
          </div>
          <div className="rounded-lg border bg-slate-50 p-2.5">
            <div className="flex items-center gap-1 text-xs text-slate-600">
              <WifiOff className="h-3 w-3" />
              Data Gaps (&gt;1m)
            </div>
            <div className="font-semibold text-slate-900">
              {formatMinutes(durations.gapMinutes)} ({gaps.length})
            </div>
          </div>
          <div className="rounded-lg border bg-slate-50 p-2.5">
            <div className="text-xs text-slate-600">Max Observed</div>
            <div className="font-semibold text-slate-900">
              {durations.maxTempC !== null ? `${durations.maxTempC.toFixed(1)}°C` : "—"}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
