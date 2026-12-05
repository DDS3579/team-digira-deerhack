"use client";

import { Droplets, Scale, Thermometer, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BorderBeam } from "@/components/ui/border-beam";
import { NumberTicker } from "@/components/ui/number-ticker";
import { BandBadge } from "./SourceBadge";
import type { BatchMetrics, DataSource, SensorReading } from "@/lib/contracts";
import { cn } from "@/lib/utils";

interface SensorCardsProps {
  source: DataSource;
  latestReading: SensorReading | null;
  metrics: BatchMetrics;
}

function formatPercent(fraction: number | null): string {
  if (fraction === null) return "Unavailable";
  return `${(fraction * 100).toFixed(1)}%`;
}

function getDht11GaugePosition(tempC: number | null): number {
  if (tempC === null) return 0;
  // DHT11 rated range shown from 0°C to 50°C max
  const clamped = Math.max(0, Math.min(50, tempC));
  return (clamped / 50) * 100;
}

export function SensorCards({ source, latestReading, metrics }: SensorCardsProps) {
  const tempC = latestReading ? latestReading.T : null;
  const rh = latestReading ? latestReading.RH : null;
  const isOverTemp = metrics.currentBand === "over";

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* 1. DHT11 Temperature + Gauge (0–50°C) */}
      <Card
        className={cn(
          "relative overflow-hidden bg-white",
          isOverTemp && "border-red-400 ring-1 ring-red-400",
        )}
      >
        {source === "live" && (
          <BorderBeam
            size={120}
            duration={8}
            colorFrom={isOverTemp ? "#ef4444" : "#10b981"}
            colorTo={isOverTemp ? "#f97316" : "#f59e0b"}
          />
        )}
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-slate-600">
            DHT11 Temperature
          </CardTitle>
          <Thermometer className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-3xl font-bold tracking-tight text-slate-900">
              {tempC !== null ? (
                <>
                  <NumberTicker value={tempC} decimalPlaces={1} />
                  <span className="ml-1 text-lg font-medium text-slate-500">°C</span>
                </>
              ) : (
                <span className="text-xl text-slate-400">No reading</span>
              )}
            </div>
            <BandBadge band={metrics.currentBand} />
          </div>

          {/* DHT11 temperature gauge (0°C to 50°C max) */}
          <div className="space-y-1">
            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-100 flex">
              {/* 0..25°C (50% of 50°C) */}
              <div className="h-full bg-amber-300" style={{ width: "50%" }} />
              {/* 25..27°C (4% of 50°C) */}
              <div className="h-full bg-emerald-500" style={{ width: "4%" }} />
              {/* 27..29°C (4% of 50°C) */}
              <div className="h-full bg-amber-500" style={{ width: "4%" }} />
              {/* 29..50°C (42% of 50°C) */}
              <div className="h-full bg-red-500" style={{ width: "42%" }} />
              {tempC !== null && (
                <div
                  className="absolute top-0 bottom-0 w-1 bg-slate-950 shadow"
                  style={{ left: `calc(${getDht11GaugePosition(tempC)}% - 2px)` }}
                />
              )}
            </div>
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>0°C</span>
              <span>25–27°C (Main)</span>
              <span>&gt;29°C (Over)</span>
              <span>50°C Max</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. DHT11 Relative Humidity */}
      <Card className="bg-white">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-slate-600">
            DHT11 Humidity
          </CardTitle>
          <Droplets className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              {rh !== null ? (
                <div className="text-3xl font-bold tracking-tight text-slate-900">
                  <NumberTicker value={rh} decimalPlaces={1} />
                  <span className="ml-0.5 text-lg font-medium text-slate-500">%</span>
                </div>
              ) : (
                <Badge variant="outline" className="mt-1 border-amber-300 bg-amber-50 text-amber-800">
                  Unavailable
                </Badge>
              )}
            </div>
            <Badge variant="secondary" className="text-[10px]">
              AIR RH
            </Badge>
          </div>
          <p className="text-[11px] text-slate-500">
            DHT11 measures surrounding air humidity (max 50°C), not internal pod moisture.
          </p>
        </CardContent>
      </Card>

      {/* 3. Measured Weight Remaining */}
      <Card className="bg-white">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-slate-600">
            Weight Remaining
          </CardTitle>
          <Scale className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-3xl font-bold tracking-tight text-slate-900">
              {metrics.weightRemainingPercent !== null ? (
                <>
                  <NumberTicker
                    value={metrics.weightRemainingPercent}
                    decimalPlaces={1}
                  />
                  <span className="ml-0.5 text-lg font-medium text-slate-500">%</span>
                </>
              ) : (
                <span className="text-xl text-slate-400">No weights</span>
              )}
            </div>
            <Badge variant="secondary" className="text-[10px]">
              MEASURED SCALE
            </Badge>
          </div>
          <div className="text-xs text-slate-600">
            {metrics.initialWeightGrams !== null && metrics.latestWeightGrams !== null
              ? `${metrics.latestWeightGrams.toFixed(1)} g of ${metrics.initialWeightGrams.toFixed(1)} g initial`
              : "Record initial and current batch weights below."}
          </div>
        </CardContent>
      </Card>

      {/* 4. Moisture Estimate (Anchored vs Unanchored Range) */}
      <Card className="bg-white">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-slate-600">
            Moisture Estimate
          </CardTitle>
          <AlertTriangle className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent className="space-y-2">
          {metrics.moistureEstimate.kind === "anchored" ? (
            <>
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-2xl font-bold text-slate-900">
                  {formatPercent(metrics.moistureEstimate.currentMoistureFraction)}
                </div>
                <Badge className="bg-sky-100 text-sky-900 hover:bg-sky-100 text-[10px]">
                  METER ANCHORED
                </Badge>
              </div>
              <p className="text-xs text-slate-600">
                11% target weight:{" "}
                <span className="font-semibold">
                  {metrics.moistureEstimate.targetWeightAt11PercentGrams.toFixed(1)} g
                </span>
              </p>
              {metrics.moistureEstimate.currentMoistureFraction === null && (
                <p className="text-[11px] text-amber-700">
                  Current weight is missing or below derived dry mass (
                  {metrics.moistureEstimate.dryMassGrams.toFixed(1)} g).
                </p>
              )}
            </>
          ) : metrics.moistureEstimate.kind === "estimated_range" ? (
            <>
              <Badge
                variant="outline"
                className="border-amber-300 bg-amber-50 text-amber-900 text-[10px]"
              >
                {metrics.moistureEstimate.label}
              </Badge>
              {metrics.moistureEstimate.estimatedMoistureMinFraction !== null &&
              metrics.moistureEstimate.estimatedMoistureMaxFraction !== null ? (
                <div className="text-xl font-bold text-slate-900">
                  {(metrics.moistureEstimate.estimatedMoistureMinFraction * 100).toFixed(0)}–
                  {(metrics.moistureEstimate.estimatedMoistureMaxFraction * 100).toFixed(0)}%
                </div>
              ) : (
                <div className="text-sm font-medium text-slate-500">
                  Assumed start: 75–85%
                </div>
              )}
              <p className="text-xs text-slate-600">
                {metrics.moistureEstimate.targetWeightAt11PercentMinGrams !== null &&
                metrics.moistureEstimate.targetWeightAt11PercentMaxGrams !== null
                  ? `11% target: ${metrics.moistureEstimate.targetWeightAt11PercentMinGrams.toFixed(0)}–${metrics.moistureEstimate.targetWeightAt11PercentMaxGrams.toFixed(0)} g`
                  : "Enter weights or a meter anchor for target weight."}
              </p>
            </>
          ) : (
            <div className="text-xs text-red-700">
              {metrics.moistureEstimate.reason}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
