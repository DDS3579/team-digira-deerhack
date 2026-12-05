"use client";

import { useMemo, useState } from "react";
import { Thermometer } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { DataGap, SensorReading } from "@/lib/contracts";
import type { ProcessProfile } from "@/lib/contracts/index";
import { DEMO_PROCESS_PROFILE } from "@/lib/client/mock-adapter";

interface TemperatureChartProps {
  readings: readonly SensorReading[];
  gaps: readonly DataGap[];
  profile?: ProcessProfile;
}

type WindowKey = "1h" | "6h" | "24h" | "all";

const CHART_CONFIG = {
  T: {
    label: "Kiln temperature",
    color: "var(--chart-line)",
  },
} satisfies ChartConfig;

function formatHm(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function downsampleReadings(
  points: readonly SensorReading[],
  maxPoints = 300,
): Array<{ ts: number; T: number }> {
  if (points.length <= maxPoints) {
    return points.map((p) => ({ ts: p.ts, T: p.T }));
  }
  const bucketSize = Math.ceil(points.length / maxPoints);
  const out: Array<{ ts: number; T: number }> = [];
  for (let i = 0; i < points.length; i += bucketSize) {
    const slice = points.slice(i, i + bucketSize);
    const avgT = slice.reduce((acc, item) => acc + item.T, 0) / slice.length;
    const midTs = slice[Math.floor(slice.length / 2)].ts;
    out.push({ ts: midTs, T: Number(avgT.toFixed(1)) });
  }
  return out;
}

export function TemperatureChart({
  readings,
  gaps,
  profile = DEMO_PROCESS_PROFILE,
}: TemperatureChartProps) {
  const [windowKey, setWindowKey] = useState<WindowKey>("all");
  const { lowMaxC, mainMinC, mainMaxC, finishMaxC } = profile.bands;

  const { chartData, visibleGaps, yMax } = useMemo(() => {
    const ordered = [...readings]
      .filter((r) => Number.isFinite(r.T))
      .sort((a, b) => a.ts - b.ts);

    if (ordered.length === 0) {
      return { chartData: [], visibleGaps: [] as DataGap[], yMax: finishMaxC + 10 };
    }

    const latestTs = ordered[ordered.length - 1].ts;
    const windowMs: Record<WindowKey, number | null> = {
      "1h": 60 * 60 * 1000,
      "6h": 6 * 60 * 60 * 1000,
      "24h": 24 * 60 * 60 * 1000,
      all: null,
    };

    const cutoff = windowMs[windowKey];
    const filtered =
      cutoff !== null ? ordered.filter((r) => r.ts >= latestTs - cutoff) : ordered;

    const minTs = filtered[0]?.ts ?? latestTs;
    const visGaps = gaps.filter((g) => g.endTs >= minTs && g.startTs <= latestTs);

    let maxT = 0;
    for (const r of filtered) {
      if (r.T > maxT) maxT = r.T;
    }

    return {
      chartData: downsampleReadings(filtered, 300),
      visibleGaps: visGaps,
      yMax: Math.ceil(Math.max(finishMaxC + 10, maxT + 5)),
    };
  }, [readings, gaps, windowKey, finishMaxC]);

  const latestPoint = chartData[chartData.length - 1] ?? null;

  return (
    <Card className="rounded-xl border p-4 sm:p-5">
      <CardHeader className="p-0 pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base font-semibold">
                Temperature history
              </CardTitle>
              <Badge variant="neutral" className="tabular-nums">
                {readings.length} readings
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-muted-foreground">
                <span className="size-2 rounded-full bg-chart-low" />
                Low &lt;{lowMaxC}°C
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-muted-foreground">
                <span className="size-2 rounded-full bg-chart-main" />
                Main {mainMinC}–{mainMaxC}°C
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-muted-foreground">
                <span className="size-2 rounded-full bg-chart-final" />
                Final {mainMaxC}–{finishMaxC}°C
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-muted-foreground">
                <span className="size-2 rounded-full bg-chart-over" />
                Over &gt;{finishMaxC}°C
              </span>
            </div>
          </div>

          <CardAction>
            <ToggleGroup
              value={[windowKey]}
              onValueChange={(vals) => {
                const next = vals[0] as WindowKey | undefined;
                if (next) setWindowKey(next);
              }}
              size="sm"
              variant="outline"
            >
              <ToggleGroupItem value="1h">1h</ToggleGroupItem>
              <ToggleGroupItem value="6h">6h</ToggleGroupItem>
              <ToggleGroupItem value="24h">24h</ToggleGroupItem>
              <ToggleGroupItem value="all">All</ToggleGroupItem>
            </ToggleGroup>
          </CardAction>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {chartData.length === 0 ? (
          <Empty className="min-h-[240px] border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Thermometer className="size-5" />
              </EmptyMedia>
              <EmptyTitle>No readings in this window</EmptyTitle>
              <EmptyDescription>
                Start a batch, trigger the simulator, or connect your ESP32-S3 probe to plot kiln temperatures.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ChartContainer
            config={CHART_CONFIG}
            className="min-h-[220px] w-full sm:aspect-[16/7]"
          >
            <AreaChart
              data={chartData}
              margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="alaichiTempFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-T)" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="var(--color-T)" stopOpacity={0.01} />
                </linearGradient>
              </defs>

              <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />

              <ReferenceArea
                y1={0}
                y2={lowMaxC}
                fill="var(--chart-low)"
                fillOpacity={0.08}
                ifOverflow="extendDomain"
              />
              <ReferenceArea
                y1={mainMinC}
                y2={mainMaxC}
                fill="var(--chart-main)"
                fillOpacity={0.12}
                ifOverflow="extendDomain"
              />
              <ReferenceArea
                y1={mainMaxC}
                y2={finishMaxC}
                fill="var(--chart-final)"
                fillOpacity={0.09}
                ifOverflow="extendDomain"
              />
              <ReferenceArea
                y1={finishMaxC}
                y2={yMax}
                fill="var(--chart-over)"
                fillOpacity={0.08}
                ifOverflow="extendDomain"
              />

              {visibleGaps.map((gap) => (
                <ReferenceArea
                  key={`${gap.startTs}-${gap.endTs}`}
                  x1={gap.startTs}
                  x2={gap.endTs}
                  fill="var(--chart-gap)"
                  fillOpacity={0.2}
                  label={{
                    value: "No data",
                    position: "insideTop",
                    fontSize: 11,
                    fill: "var(--muted-foreground)",
                  }}
                />
              ))}

              <ReferenceLine
                y={mainMinC}
                stroke="var(--chart-main)"
                strokeOpacity={0.45}
                strokeWidth={1}
              />
              <ReferenceLine
                y={mainMaxC}
                stroke="var(--chart-main)"
                strokeOpacity={0.45}
                strokeWidth={1}
              />

              <XAxis
                dataKey="ts"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                tickFormatter={(val) => formatHm(Number(val))}
                tickLine={false}
                axisLine={false}
                minTickGap={36}
                tick={{ fontSize: 12 }}
              />
              <YAxis
                domain={[0, yMax]}
                width={34}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => `${val}°`}
                tick={{ fontSize: 12 }}
              />

              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, payload) => {
                      const ts = payload?.[0]?.payload?.ts;
                      return typeof ts === "number"
                        ? new Date(ts).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })
                        : "";
                    }}
                    formatter={(value) => [`${Number(value).toFixed(1)} °C`, "Temperature"]}
                  />
                }
              />

              <Area
                type="monotone"
                dataKey="T"
                stroke="var(--color-T)"
                strokeWidth={2}
                fill="url(#alaichiTempFill)"
                isAnimationActive={false}
              />

              {latestPoint && (
                <ReferenceDot
                  x={latestPoint.ts}
                  y={latestPoint.T}
                  r={4}
                  fill="var(--color-T)"
                  stroke="var(--card)"
                  strokeWidth={2}
                />
              )}
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
