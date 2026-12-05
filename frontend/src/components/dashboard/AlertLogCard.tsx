import { Bell } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BandBadge } from "./SourceBadge";
import type { AlertEvent } from "@/lib/contracts";

export function AlertLogCard({ alerts }: { alerts: readonly AlertEvent[] }) {
  const recentFirst = [...alerts].reverse();

  return (
    <Card className="bg-white">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base font-semibold text-slate-900">
          Alert Log
        </CardTitle>
        <Bell className="h-4 w-4 text-slate-400" />
      </CardHeader>
      <CardContent>
        {recentFirst.length === 0 ? (
          <p className="text-sm text-slate-500">
            No band-transition alerts yet (requires 3 consecutive readings in a new band).
          </p>
        ) : (
          <ul className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {recentFirst.map((alert, idx) => (
              <li
                key={`${alert.ts}-${alert.seq}-${idx}`}
                className="flex flex-col gap-1 rounded-lg border p-2.5 text-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <BandBadge band={alert.band} />
                    <span className="text-xs text-slate-500">
                      {new Date(alert.ts).toLocaleTimeString()} · seq #{alert.seq}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">{alert.message}</p>
                </div>
                <span className="text-xs font-semibold text-slate-900">
                  {alert.temperatureC.toFixed(1)}°C
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
