"use client";

import { AlertTriangle, Droplets, Scale, Thermometer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BandBadge } from "./SourceBadge";
import type { BatchMetrics, DataSource, SensorReading } from "@/lib/contracts";
import { cn } from "@/lib/utils";

interface SensorCardsProps {
  source: DataSource;
  latestReading: SensorReading | null;
  metrics: BatchMetrics;
  sensorLocation?: string;
}

function formatPercent(fraction: number | null): string {
  if (fraction === null) return "Unavailable";
  return `${(fraction * 100).toFixed(1)}%`;
}

function getTempGaugePosition(tempC: number | null): number {
  if (tempC === null) return 0;
  // Gauge spans 0°C to 80°C for DS18B20 curing range
  const clamped = Math.max(0, Math.min(80, tempC));
  return (clamped / 80) * 100;
}

export function SensorCards({
  source,
  latestReading,
  metrics,
  sensorLocation,
}: SensorCardsProps) {
  const tempC = latestReading ? latestReading.T : null;
  const rh = latestReading ? latestReading.RH : null;
  const dhtT = latestReading ? latestReading.dhtT : null;
  const isOverTemp = metrics.currentBand === "over";

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* 1. Primary DS18B20 Temperature */}
      <Card
        className={cn(
          "relative overflow-hidden bg-white",
          isOverTemp && "border-red-400 ring-1 ring-red-400",
        )}
      >
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-sm font-medium text-slate-600">
              DS18B20 Temperature
            </CardTitle>
            <p className="text-[11px] text-slate-400">
              {sensorLocation ?? "Primary probe location"} · {source === "live" ? "LIVE" : "SIM"}
            </p>
          </div>
          <Thermometer className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-3xl font-bold tracking-tight text-slate-900">
              {tempC !== null ? (
                <>
                  {tempC.toFixed(1)}
                  <span className="ml-1 text-lg font-medium text-slate-500">°C</span>
                </>
              ) : (
                <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-900">
                  Unavailable
                </Badge>
              )}
            </div>
            <BandBadge band={metrics.currentBand} />
          </div>

          {/* Configured process profile gauge (0°C to 80°C) */}
          <div className="space-y-1">
            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-100 flex">
              {/* 0..45°C (56.25%) */}
              <div className="h-full bg-amber-300" style={{ width: "56.25%" }} />
              {/* 45..55°C (12.5%) */}
              <div className="h-full bg-emerald-500" style={{ width: "12.5%" }} />
              {/* 55..65°C (12.5%) */}
              <div className="h-full bg-amber-500" style={{ width: "12.5%" }} />
              {/* 65..80°C (18.75%) */}
              <div className="h-full bg-red-500" style={{ width: "18.75%" }} />
              {tempC !== null && (
                <div
                  className="absolute top-0 bottom-0 w-1 bg-slate-950 shadow"
                  style={{ left: `calc(${getTempGaugePosition(tempC)}% - 2px)` }}
                />
              )}
            </div>
            <div className="flex justify-between text-[10px] text-slate-500">
              <span>0°C</span>
              <span>45–55°C</span>
              <span>65°C</span>
              <span>80°C</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. DHT22 Relative Humidity & Secondary Temp */}
      <Card className="bg-white">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-sm font-medium text-slate-600">
              DHT22 Air RH &amp; Temp
            </CardTitle>
            <p className="text-[11px] text-slate-400">Cooler sampling point</p>
          </div>
          <Droplets className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              {rh !== null ? (
                <div className="text-3xl font-bold tracking-tight text-slate-900">
                  {rh.toFixed(1)}
                  <span className="ml-0.5 text-lg font-medium text-slate-500">%</span>
                </div>
              ) : (
                <Badge
                  variant="outline"
                  className="mt-1 border-amber-300 bg-amber-50 text-amber-800"
                >
                  Unavailable
                </Badge>
              )}
            </div>
            <Badge variant="secondary" className="text-[10px]">
              AIR RH
            </Badge>
          </div>
          <p className="text-xs text-slate-600">
            Secondary temp:{" "}
            <span className="font-medium">
              {dhtT !== null ? `${dhtT.toFixed(1)} °C` : "Unavailable"}
            </span>
          </p>
          <p className="text-[11px] text-slate-500">
            Air RH is diagnostic only; it does not measure cardamom pod moisture.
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
                  {metrics.weightRemainingPercent.toFixed(1)}
                  <span className="ml-0.5 text-lg font-medium text-slate-500">%</span>
                </>
              ) : (
                <span className="text-lg font-medium text-slate-400">Unavailable</span>
              )}
            </div>
            <Badge variant="secondary" className="text-[10px]">
              MEASURED SCALE
            </Badge>
          </div>
          <div className="text-xs text-slate-600">
            {metrics.initialWeightGrams !== null && metrics.latestWeightGrams !== null
              ? `${metrics.latestWeightGrams.toFixed(1)} g of ${metrics.initialWeightGrams.toFixed(1)} g initial`
              : "Record comparable initial and current weights."}
          </div>
        </CardContent>
      </Card>

      {/* 4. Moisture Estimate (Anchored vs Unanchored Range) */}
      <Card className="bg-white">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-slate-600">
            Moisture Status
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
                  ESTIMATED (ANCHORED)
                </Badge>
              </div>
              <p className="text-xs text-slate-600">
                Meter anchor:{" "}
                <span className="font-semibold">
                  {(metrics.moistureEstimate.anchorMoistureFraction * 100).toFixed(1)}%
                </span>{" "}
                (MEASURED) · 11% target:{" "}
                <span className="font-semibold">
                  {metrics.moistureEstimate.targetWeightAt11PercentGrams.toFixed(1)} g
                </span>
              </p>
              {metrics.moistureEstimate.currentMoistureFraction === null && (
                <p className="text-[11px] text-amber-700">
                  Current weight is missing, mismatched, or below derived dry mass (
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
                  : "Enter comparable weights or a meter anchor."}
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
