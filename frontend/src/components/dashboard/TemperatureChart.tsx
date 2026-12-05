"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { SensorReading } from "@/lib/contracts";
import { MAX_READING_GAP_MS, sortReadingsByTime } from "@/lib/physics";

interface ChartPoint {
  ts: number;
  timeLabel: string;
  T: number | null;
  RH: number | null;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function buildChartData(readings: readonly SensorReading[]): ChartPoint[] {
  const ordered = sortReadingsByTime(readings);
  const points: ChartPoint[] = [];

  for (let i = 0; i < ordered.length; i++) {
    const r = ordered[i];
    if (i > 0) {
      const prev = ordered[i - 1];
      if (r.ts - prev.ts > MAX_READING_GAP_MS) {
        // Insert a null point so Recharts breaks the line instead of interpolating across a gap.
        points.push({
          ts: prev.ts + 1,
          timeLabel: formatTime(prev.ts + 1),
          T: null,
          RH: null,
        });
      }
    }
    points.push({
      ts: r.ts,
      timeLabel: formatTime(r.ts),
      T: r.T,
      RH: r.RH,
    });
  }

  return points;
}

export function TemperatureChart({ readings }: { readings: readonly SensorReading[] }) {
  const data = buildChartData(readings);

  return (
    <Card className="bg-white">
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base font-semibold text-slate-900">
              Temperature History (DHT11)
            </CardTitle>
            <CardDescription className="text-xs">
              DHT11 scale capped at 50°C max: Low &lt;45°C (amber), Main 45–50°C (green). Gaps &gt;1 min are not interpolated.
            </CardDescription>
          </div>
          <span className="text-xs text-slate-500">{readings.length} readings</span>
        </div>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-lg border border-dashed text-sm text-slate-500">
            Waiting for DHT11 sensor readings…
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  minTickGap={28}
                />
                <YAxis
                  domain={[0, 50]}
                  unit="°C"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  width={44}
                />
                <Tooltip
                  formatter={(value) =>
                    typeof value === "number" ? [`${value.toFixed(1)} °C`, "DHT11"] : ["Gap", "Status"]
                  }
                />

                {/* Low band (<45°C) and Main band (45–50°C within DHT11 50°C limit) */}
                <ReferenceArea y1={0} y2={45} fill="#f59e0b" fillOpacity={0.05} />
                <ReferenceArea y1={45} y2={50} fill="#10b981" fillOpacity={0.14} />

                <ReferenceLine y={45} stroke="#10b981" strokeDasharray="4 4" />
                <ReferenceLine y={50} stroke="#64748b" strokeDasharray="2 2" />

                <Area
                  type="monotone"
                  dataKey="T"
                  stroke="#0f172a"
                  strokeWidth={2}
                  fill="#0f172a"
                  fillOpacity={0.08}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
