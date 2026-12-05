"use client";

import { useMemo } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Droplet,
  Info,
  Scale,
  Thermometer,
  Wind,
} from "lucide-react";
import { Line, LineChart } from "recharts";
import { Badge } from "@/components/ui/badge";
import { BlurFade } from "@/components/ui/blur-fade";
import { BorderBeam } from "@/components/ui/border-beam";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { BandBadge } from "@/components/dashboard/SourceBadge";
import type { BatchMetrics, SensorReading, TemperatureBand } from "@/lib/contracts";
import type { ProcessProfile } from "@/lib/contracts/index";
import { DEMO_PROCESS_PROFILE } from "@/lib/client/mock-adapter";
import { cn } from "@/lib/utils";

interface SensorCardsProps {
  latestReading: SensorReading | null;
  readings?: readonly SensorReading[];
  metrics: BatchMetrics;
  profile?: ProcessProfile;
  sensorLabel?: string;
  onOpenLogSheet?: (tab: "weight" | "anchor") => void;
}

const SPARK_CONFIG = {
  temp: { label: "Temp", color: "var(--chart-line)" },
} satisfies ChartConfig;

function BandGauge({
  tempC,
  profile,
}: {
  tempC: number | null;
  profile: ProcessProfile;
}) {
  const { lowMaxC, mainMaxC, finishMaxC } = profile.bands;
  const maxScale = finishMaxC + 15; // e.g., 80°C for 65°C finishMaxC
  const lowPct = (lowMaxC / maxScale) * 100;
  const mainPct = ((mainMaxC - lowMaxC) / maxScale) * 100;
  const finalPct = ((finishMaxC - mainMaxC) / maxScale) * 100;
  const overPct = Math.max(0, 100 - lowPct - mainPct - finalPct);

  const markerPct =
    tempC !== null && Number.isFinite(tempC)
      ? Math.max(2, Math.min(98, (tempC / maxScale) * 100))
      : null;

  return (
    <div className="space-y-1.5">
      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-muted flex">
        <div
          style={{ width: `${lowPct}%` }}
          className="h-full bg-chart-low/75"
          title={`Low <${lowMaxC}°C`}
        />
        <div
          style={{ width: `${mainPct}%` }}
          className="h-full bg-chart-main"
          title={`Main ${lowMaxC}–${mainMaxC}°C`}
        />
        <div
          style={{ width: `${finalPct}%` }}
          className="h-full bg-chart-final"
          title={`Final ${mainMaxC}–${finishMaxC}°C`}
        />
        <div
          style={{ width: `${overPct}%` }}
          className="h-full bg-chart-over"
          title={`Over >${finishMaxC}°C`}
        />
        {markerPct !== null && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-foreground shadow-sm transition-all"
            style={{ left: `${markerPct}%` }}
          />
        )}
      </div>

      <div className="relative h-4 text-xs text-muted-foreground tabular-nums">
        <span className="absolute left-0">0°</span>
        <span className="absolute -translate-x-1/2" style={{ left: `${lowPct}%` }}>
          {lowMaxC}°
        </span>
        <span
          className="absolute -translate-x-1/2"
          style={{ left: `${lowPct + mainPct}%` }}
        >
          {mainMaxC}°
        </span>
        <span
          className="absolute -translate-x-1/2"
          style={{ left: `${lowPct + mainPct + finalPct}%` }}
        >
          {finishMaxC}°
        </span>
      </div>
    </div>
  );
}

export function SensorCards({
  latestReading,
  readings = [],
  metrics,
  profile = DEMO_PROCESS_PROFILE,
  sensorLabel = "DS18B20 · primary probe",
  onOpenLogSheet,
}: SensorCardsProps) {
  const temp = latestReading?.T ?? null;
  const rh = latestReading?.RH ?? null;
  const tDht = latestReading?.dhtT ?? null;
  const band: TemperatureBand | null = metrics.currentBand;
  const isOver = band === "over";

  const sparkData = useMemo(() => {
    if (readings.length === 0) return [];
    const latestTs = readings[readings.length - 1]?.ts ?? 0;
    const cutoff = latestTs - 30 * 60 * 1000;
    const recent = readings.filter((r) => r.ts >= cutoff && Number.isFinite(r.T));
    const slice = recent.length >= 2 ? recent : readings.slice(-15);
    return slice.map((r) => ({ ts: r.ts, temp: r.T }));
  }, [readings]);

  const trendDelta = useMemo(() => {
    if (readings.length < 2) return null;
    const last = readings[readings.length - 1];
    const targetTs = last.ts - 5 * 60 * 1000;
    let ref = readings[0];
    for (let i = readings.length - 2; i >= 0; i--) {
      if (readings[i].ts <= targetTs) {
        ref = readings[i];
        break;
      }
    }
    const mins = Math.max(1, (last.ts - ref.ts) / 60_000);
    const deltaPer5m = ((last.T - ref.T) / mins) * 5;
    return Number(deltaPer5m.toFixed(1));
  }, [readings]);

  const hasWeight =
    metrics.latestWeightGrams !== null &&
    metrics.initialWeightGrams !== null &&
    metrics.weightRemainingPercent !== null;

  const moisture = metrics.moistureEstimate;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {/* 1. Kiln Temperature */}
      <BlurFade delay={0.03} inView>
        <Card
          role={isOver ? "status" : undefined}
          aria-live={isOver ? "polite" : "polite"}
          className={cn(
            "@container relative h-full overflow-hidden rounded-xl border p-4 sm:p-5",
            isOver && "border-status-danger ring-2 ring-status-danger/30",
          )}
        >
          {isOver && (
            <BorderBeam
              size={140}
              duration={6}
              colorFrom="#ef4444"
              colorTo="#f97316"
            />
          )}
          <CardHeader className="flex flex-row items-start justify-between gap-2 p-0 pb-3">
            <div className="min-w-0">
              <CardTitle className="text-sm font-medium text-foreground">
                Kiln temperature
              </CardTitle>
              <CardDescription className="hidden text-xs @xs:block">
                {sensorLabel}
              </CardDescription>
            </div>
            <Thermometer
              className={cn(
                "size-4 shrink-0",
                isOver ? "text-status-danger" : "text-muted-foreground",
              )}
            />
          </CardHeader>

          <CardContent className="space-y-3 p-0">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1 tabular-nums">
                {temp !== null ? (
                  <>
                    <span className="text-3xl font-semibold tracking-tight sm:text-4xl">
                      <NumberTicker value={temp} decimalPlaces={1} />
                    </span>
                    <span className="text-sm text-muted-foreground">°C</span>
                  </>
                ) : (
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <span className="cursor-help text-3xl font-semibold text-muted-foreground sm:text-4xl">
                          —
                        </span>
                      }
                    />
                    <TooltipContent>No reading</TooltipContent>
                  </Tooltip>
                )}
              </div>

              {sparkData.length >= 2 && (
                <div className="hidden h-9 w-20 @xs:block">
                  <ChartContainer config={SPARK_CONFIG} className="h-9 w-20">
                    <LineChart data={sparkData}>
                      <Line
                        type="monotone"
                        dataKey="temp"
                        stroke="var(--color-temp)"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ChartContainer>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <BandBadge band={band} profile={profile} />
              {trendDelta !== null && (
                <Badge variant="outline" className="hidden tabular-nums @xs:inline-flex">
                  {trendDelta > 0.1 ? (
                    <ArrowUpRight className="size-3.5 text-status-warn" />
                  ) : trendDelta < -0.1 ? (
                    <ArrowDownRight className="size-3.5 text-status-info" />
                  ) : (
                    <ArrowRight className="size-3.5 text-muted-foreground" />
                  )}
                  {trendDelta > 0 ? `+${trendDelta}` : trendDelta}°C / 5m
                </Badge>
              )}
            </div>

            <div className="hidden @xs:block">
              <BandGauge tempC={temp} profile={profile} />
            </div>
          </CardContent>
        </Card>
      </BlurFade>

      {/* 2. Air Humidity */}
      <BlurFade delay={0.07} inView>
        <Card className="@container h-full rounded-xl border p-4 sm:p-5">
          <CardHeader className="flex flex-row items-start justify-between gap-2 p-0 pb-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <CardTitle className="text-sm font-medium text-foreground">
                  Air humidity
                </CardTitle>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        className="hidden text-muted-foreground hover:text-foreground @xs:inline-flex"
                        aria-label="Air humidity note"
                      >
                        <Info className="size-3.5" />
                      </button>
                    }
                  />
                  <TooltipContent>
                    Air RH is diagnostic only; it does not measure pod moisture.
                  </TooltipContent>
                </Tooltip>
              </div>
              <CardDescription className="hidden text-xs @xs:block">
                DHT22 · ambient air
              </CardDescription>
            </div>
            <Wind className="size-4 shrink-0 text-muted-foreground" />
          </CardHeader>

          <CardContent className="space-y-3 p-0">
            <div className="flex items-baseline gap-1 tabular-nums" aria-live="polite">
              {rh !== null ? (
                <>
                  <span className="text-3xl font-semibold tracking-tight sm:text-4xl">
                    <NumberTicker value={rh} decimalPlaces={1} />
                  </span>
                  <span className="text-sm text-muted-foreground">% RH</span>
                </>
              ) : (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <span className="cursor-help text-3xl font-semibold text-muted-foreground sm:text-4xl">
                        —
                      </span>
                    }
                  />
                  <TooltipContent>No reading from DHT22</TooltipContent>
                </Tooltip>
              )}
            </div>

            <div className="hidden space-y-1.5 border-t pt-2.5 text-xs @xs:block">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Secondary temp</span>
                <span className="font-medium tabular-nums">
                  {tDht !== null ? `${tDht.toFixed(1)} °C` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Role</span>
                <span className="text-muted-foreground">Diagnostic only</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </BlurFade>

      {/* 3. Weight Remaining */}
      <BlurFade delay={0.11} inView>
        <Card className="@container h-full rounded-xl border p-4 sm:p-5">
          <CardHeader className="flex flex-row items-start justify-between gap-2 p-0 pb-3">
            <div className="min-w-0">
              <CardTitle className="text-sm font-medium text-foreground">
                Weight remaining
              </CardTitle>
              <CardDescription className="hidden text-xs @xs:block">
                Scale batch mass
              </CardDescription>
            </div>
            <Scale className="size-4 shrink-0 text-muted-foreground" />
          </CardHeader>

          <CardContent className="space-y-3 p-0">
            <div className="flex items-baseline gap-1 tabular-nums" aria-live="polite">
              {hasWeight ? (
                <>
                  <span className="text-3xl font-semibold tracking-tight sm:text-4xl">
                    <NumberTicker
                      value={metrics.weightRemainingPercent ?? 0}
                      decimalPlaces={1}
                    />
                  </span>
                  <span className="text-sm text-muted-foreground">%</span>
                </>
              ) : (
                <span className="text-3xl font-semibold text-muted-foreground sm:text-4xl">
                  —
                </span>
              )}
            </div>

            {hasWeight ? (
              <div className="hidden space-y-2 @xs:block">
                <Progress
                  value={Math.max(0, Math.min(100, metrics.weightRemainingPercent ?? 0))}
                  className="h-2"
                />
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="text-muted-foreground">Mass change</span>
                  <span className="font-medium">
                    {metrics.initialWeightGrams?.toFixed(1)} g →{" "}
                    {metrics.latestWeightGrams?.toFixed(1)} g
                  </span>
                </div>
              </div>
            ) : (
              <div className="hidden @xs:block">
                {onOpenLogSheet ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="-ml-2 h-8 text-xs text-primary"
                    onClick={() => onOpenLogSheet("weight")}
                  >
                    Record weight
                  </Button>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No weight logged yet
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </BlurFade>

      {/* 4. Moisture */}
      <BlurFade delay={0.15} inView>
        <Card className="@container h-full rounded-xl border p-4 sm:p-5">
          <CardHeader className="flex flex-row items-start justify-between gap-2 p-0 pb-3">
            <div className="min-w-0">
              <CardTitle className="text-sm font-medium text-foreground">
                Pod moisture
              </CardTitle>
              <CardDescription className="hidden text-xs @xs:block">
                Target ~11% dry basis
              </CardDescription>
            </div>
            <Droplet className="size-4 shrink-0 text-muted-foreground" />
          </CardHeader>

          <CardContent className="space-y-3 p-0">
            {moisture.kind === "anchored" ? (
              <>
                <div className="flex items-baseline gap-1 tabular-nums" aria-live="polite">
                  {moisture.currentMoistureFraction !== null ? (
                    <>
                      <span className="text-3xl font-semibold tracking-tight sm:text-4xl">
                        <NumberTicker
                          value={moisture.currentMoistureFraction * 100}
                          decimalPlaces={1}
                        />
                      </span>
                      <span className="text-sm text-muted-foreground">%</span>
                    </>
                  ) : (
                    <span className="text-3xl font-semibold text-muted-foreground sm:text-4xl">
                      —
                    </span>
                  )}
                </div>
                <Badge variant="ok" dot>
                  Meter anchored
                </Badge>
                <div className="hidden space-y-1 border-t pt-2.5 text-xs tabular-nums @xs:block">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Anchor</span>
                    <span className="font-medium">
                      {(moisture.anchorMoistureFraction * 100).toFixed(1)}% ({moisture.anchorGrams.toFixed(0)} g)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">11% target weight</span>
                    <span className="font-medium">
                      {moisture.targetWeightAt11PercentGrams.toFixed(0)} g
                    </span>
                  </div>
                </div>
              </>
            ) : moisture.kind === "estimated_range" ? (
              <>
                <div className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
                  {moisture.estimatedMoistureMinFraction !== null &&
                  moisture.estimatedMoistureMaxFraction !== null
                    ? `${(moisture.estimatedMoistureMinFraction * 100).toFixed(0)}–${(moisture.estimatedMoistureMaxFraction * 100).toFixed(0)}`
                    : "—"}
                  <span className="ml-1 text-sm font-normal text-muted-foreground">
                    %
                  </span>
                </div>
                <Badge variant="warn" dot>
                  Estimated range
                </Badge>
                <div className="hidden space-y-1 border-t pt-2.5 text-xs tabular-nums @xs:block">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Assumption</span>
                    <span className="font-medium">75–85% initial</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">11% target weight</span>
                    <span className="font-medium">
                      {moisture.targetWeightAt11PercentMinGrams !== null &&
                      moisture.targetWeightAt11PercentMaxGrams !== null
                        ? `${moisture.targetWeightAt11PercentMinGrams.toFixed(0)}–${moisture.targetWeightAt11PercentMaxGrams.toFixed(0)} g`
                        : "—"}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="text-3xl font-semibold text-muted-foreground sm:text-4xl">
                  —
                </div>
                <Badge variant="neutral" dot>
                  Unavailable
                </Badge>
                <div className="hidden @xs:block">
                  {onOpenLogSheet ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="-ml-2 h-8 text-xs text-primary"
                      onClick={() => onOpenLogSheet("anchor")}
                    >
                      Record meter anchor
                    </Button>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Log weight or meter anchor
                    </p>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </BlurFade>
    </div>
  );
}
