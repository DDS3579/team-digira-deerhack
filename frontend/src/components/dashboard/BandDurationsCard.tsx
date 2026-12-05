"use client";

import { useMemo } from "react";
import { Clock } from "lucide-react";
import { Cell, Label as RechartsLabel, Pie, PieChart } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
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
import type { BandDurations } from "@/lib/contracts";
import type { ProcessProfile } from "@/lib/contracts/index";
import { DEMO_PROCESS_PROFILE } from "@/lib/client/mock-adapter";

interface BandDurationsCardProps {
  durations: BandDurations;
  profile?: ProcessProfile;
}

function formatDurationMin(minutes: number): string {
  const totalSec = Math.round(minutes * 60);
  if (totalSec < 60) return `${totalSec}s`;
  const totalMin = Math.round(minutes);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hours === 0) return `${mins}m`;
  return `${hours}h ${mins}m`;
}

const CHART_CONFIG = {
  low: { label: "Low", color: "var(--chart-low)" },
  main: { label: "Main", color: "var(--chart-main)" },
  final: { label: "Final", color: "var(--chart-final)" },
  over: { label: "Over", color: "var(--chart-over)" },
  gaps: { label: "Gaps", color: "var(--chart-gap)" },
} satisfies ChartConfig;

export function BandDurationsCard({
  durations,
  profile = DEMO_PROCESS_PROFILE,
}: BandDurationsCardProps) {
  const { lowMaxC, mainMinC, mainMaxC, finishMaxC } = profile.bands;

  const totalMinutes =
    durations.lowMinutes +
    durations.mainMinutes +
    durations.finalMinutes +
    durations.overMinutes +
    durations.gapMinutes;

  const segments = useMemo(
    () => [
      {
        key: "low",
        label: `Low (<${lowMaxC}°C)`,
        minutes: durations.lowMinutes,
        color: "var(--chart-low)",
        dotClass: "bg-chart-low",
      },
      {
        key: "main",
        label: `Main (${mainMinC}–${mainMaxC}°C)`,
        minutes: durations.mainMinutes,
        color: "var(--chart-main)",
        dotClass: "bg-chart-main",
      },
      {
        key: "final",
        label: `Final (${mainMaxC}–${finishMaxC}°C)`,
        minutes: durations.finalMinutes,
        color: "var(--chart-final)",
        dotClass: "bg-chart-final",
      },
      {
        key: "over",
        label: `Over (>${finishMaxC}°C)`,
        minutes: durations.overMinutes,
        color: "var(--chart-over)",
        dotClass: "bg-chart-over",
      },
      {
        key: "gaps",
        label: "Data gaps",
        minutes: durations.gapMinutes,
        color: "var(--chart-gap)",
        dotClass: "bg-chart-gap",
      },
    ],
    [durations, lowMaxC, mainMinC, mainMaxC, finishMaxC],
  );

  const nonZero = segments.filter((s) => s.minutes > 0);

  return (
    <Card className="h-full rounded-xl border p-4 sm:p-5">
      <CardHeader className="flex flex-row items-start justify-between gap-2 p-0 pb-4">
        <div>
          <CardTitle className="text-base font-semibold">
            Exposure &amp; gap summary
          </CardTitle>
          <CardDescription className="text-xs">
            Time in each configured profile band. Gaps &gt;60s are excluded from bands.
          </CardDescription>
        </div>
        {durations.maxTempC !== null && (
          <div className="shrink-0 text-right tabular-nums">
            <div className="text-xs text-muted-foreground">Peak temp</div>
            <div className="text-sm font-semibold">
              {durations.maxTempC.toFixed(1)} °C
            </div>
          </div>
        )}
      </CardHeader>

      <CardContent className="p-0">
        {totalMinutes === 0 ? (
          <Empty className="min-h-[200px] border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Clock className="size-5" />
              </EmptyMedia>
              <EmptyTitle>No tracked exposure yet</EmptyTitle>
              <EmptyDescription>
                Durations appear once two or more valid readings are recorded.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="grid items-center gap-6 sm:grid-cols-[200px_1fr]">
            <ChartContainer
              config={CHART_CONFIG}
              className="mx-auto aspect-square h-[190px] w-[190px]"
            >
              <PieChart>
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(val, name) => [
                        formatDurationMin(Number(val)),
                        String(name),
                      ]}
                    />
                  }
                />
                <Pie
                  data={nonZero}
                  dataKey="minutes"
                  nameKey="label"
                  innerRadius={56}
                  outerRadius={82}
                  strokeWidth={2}
                  isAnimationActive={false}
                >
                  {nonZero.map((seg) => (
                    <Cell key={seg.key} fill={seg.color} />
                  ))}
                  <RechartsLabel
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                          <text
                            x={viewBox.cx}
                            y={viewBox.cy}
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            <tspan
                              x={viewBox.cx}
                              y={(viewBox.cy ?? 0) - 6}
                              className="fill-foreground text-lg font-semibold tabular-nums"
                            >
                              {formatDurationMin(totalMinutes)}
                            </tspan>
                            <tspan
                              x={viewBox.cx}
                              y={(viewBox.cy ?? 0) + 14}
                              className="fill-muted-foreground text-xs"
                            >
                              tracked
                            </tspan>
                          </text>
                        );
                      }
                      return null;
                    }}
                  />
                </Pie>
              </PieChart>
            </ChartContainer>

            <div className="grid gap-2 sm:grid-cols-2">
              {segments.map((seg) => {
                const pct =
                  totalMinutes > 0
                    ? Math.round((seg.minutes / totalMinutes) * 100)
                    : 0;
                return (
                  <div
                    key={seg.key}
                    className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`size-2.5 shrink-0 rounded-full ${seg.dotClass}`}
                      />
                      <span className="truncate font-medium text-foreground">
                        {seg.label}
                      </span>
                    </div>
                    <div className="ml-2 shrink-0 tabular-nums text-right">
                      <span className="font-semibold text-foreground">
                        {formatDurationMin(seg.minutes)}
                      </span>
                      <span className="ml-1.5 text-muted-foreground">
                        {pct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
