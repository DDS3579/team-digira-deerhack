import type {
  CopilotContext,
  Recommendation,
  RecommendationEvidence,
} from "@/lib/contracts/index";
import {
  detectInvalidReadings,
  detectRepeatedBand,
  detectSequenceGaps,
  detectStaleTelemetry,
  detectWeightAnomalies,
  getValidOrderedReadings,
} from "../domain/index";

function buildRec(
  ctx: CopilotContext,
  params: Omit<
    Recommendation,
    "id" | "batchId" | "requiresHumanConfirmation" | "status" | "createdAt" | "profileId" | "profileVersion"
  >,
): Recommendation {
  return {
    id: `rec-${ctx.batch.id}-${params.ruleId}-${ctx.nowTs}`,
    batchId: ctx.batch.id,
    requiresHumanConfirmation: true,
    status: "open",
    createdAt: ctx.nowTs,
    profileId: ctx.profile.id,
    profileVersion: ctx.profile.version,
    ...params,
  };
}

/** 1. Repeated valid DS18B20 readings above profile finishMaxC. */
export function evaluateOverProfileRule(ctx: CopilotContext): Recommendation | null {
  const detection = detectRepeatedBand(ctx.readings, ctx.profile, "over", 3);
  if (!detection.triggered) return null;

  const latest = detection.matchingReadings[detection.matchingReadings.length - 1];
  const evidence: RecommendationEvidence[] = detection.matchingReadings
    .slice(-3)
    .map((r) => ({
      label: `DS18B20 seq #${r.seq}`,
      value: `${r.T.toFixed(1)} °C`,
      readingTs: r.ts,
    }));

  return buildRec(ctx, {
    ruleId: "OVER_PROFILE_TEMP",
    severity: "critical",
    title: "Sustained temperature above configured profile",
    observation: `${detection.consecutiveCount} consecutive valid readings exceeded ${ctx.profile.bands.finishMaxC}°C (latest ${latest.T.toFixed(1)}°C) under ${ctx.profile.name} v${ctx.profile.version}.`,
    evidence,
    suggestedOperatorCheck:
      "Inspect the dryer bed, probe placement, and airflow/exhaust path according to your approved local SOP.",
    confidence: "high",
  });
}

/** 2. Repeated valid readings below mainMinC while batch is active. */
export function evaluateBelowProfileRule(ctx: CopilotContext): Recommendation | null {
  if (ctx.batch.status !== "active") return null;

  const valid = getValidOrderedReadings(ctx.readings);
  if (valid.length < 3) return null;

  const detection = detectRepeatedBand(valid, ctx.profile, "low", 3);
  if (!detection.triggered) return null;

  const latest = detection.matchingReadings[detection.matchingReadings.length - 1];
  const evidence: RecommendationEvidence[] = detection.matchingReadings
    .slice(-3)
    .map((r) => ({
      label: `DS18B20 seq #${r.seq}`,
      value: `${r.T.toFixed(1)} °C`,
      readingTs: r.ts,
    }));

  return buildRec(ctx, {
    ruleId: "BELOW_PROFILE_TEMP",
    severity: "warning",
    title: "Temperature below configured main curing band",
    observation: `${detection.consecutiveCount} consecutive valid readings are below ${ctx.profile.bands.mainMinC}°C (latest ${latest.T.toFixed(1)}°C) while the batch is active.`,
    evidence,
    suggestedOperatorCheck:
      "Inspect sensor placement and check process conditions according to your approved local SOP.",
    confidence: "medium",
  });
}

/** 3. Primary DS18B20 sensor unavailable or invalid (never substitute DHT22). */
export function evaluatePrimarySensorUnavailableRule(
  ctx: CopilotContext,
): Recommendation | null {
  const valid = getValidOrderedReadings(ctx.readings);
  const invalidSummary = detectInvalidReadings(ctx.readings);

  if (valid.length === 0) {
    return buildRec(ctx, {
      ruleId: "PRIMARY_SENSOR_UNAVAILABLE",
      severity: "critical",
      title: "Primary temperature sensor unavailable",
      observation:
        "No valid DS18B20 primary temperature readings are available for this batch. DHT22 is not substituted for primary curing temperature.",
      evidence: [
        { label: "Valid DS18B20 readings", value: "0" },
        { label: "Invalid readings", value: String(invalidSummary.invalidCount) },
      ],
      suggestedOperatorCheck:
        "Inspect DS18B20 probe wiring, pull-up resistor, and power before relying on process monitoring.",
      confidence: "high",
    });
  }

  const latestRaw = ctx.readings[ctx.readings.length - 1];
  if (latestRaw && (!latestRaw.valid || !Number.isFinite(latestRaw.T))) {
    return buildRec(ctx, {
      ruleId: "PRIMARY_SENSOR_UNAVAILABLE",
      severity: "warning",
      title: "Latest primary temperature reading invalid",
      observation: `Latest packet (seq #${latestRaw.seq}) had an invalid DS18B20 reading. Process interpretation is limited until a valid reading arrives.`,
      evidence: [
        { label: "Invalid readings", value: String(invalidSummary.invalidCount), readingTs: latestRaw.ts },
      ],
      suggestedOperatorCheck:
        "Pause process interpretation and inspect the DS18B20 probe connection.",
      confidence: "high",
    });
  }

  return null;
}

/** 4. Telemetry stale beyond configured threshold. */
export function evaluateTelemetryStaleRule(ctx: CopilotContext): Recommendation | null {
  if (ctx.batch.status === "completed") return null;

  const valid = getValidOrderedReadings(ctx.readings);
  if (valid.length === 0) return null;

  const stale = detectStaleTelemetry(
    valid,
    ctx.nowTs,
    ctx.profile.staleAfterSeconds,
  );
  if (!stale.isStale || stale.ageSeconds === null) return null;

  return buildRec(ctx, {
    ruleId: "TELEMETRY_STALE",
    severity: "warning",
    title: "Device telemetry is stale",
    observation: `Last accepted DS18B20 reading was ${Math.round(stale.ageSeconds)}s ago, exceeding the ${ctx.profile.staleAfterSeconds}s freshness threshold.`,
    evidence: [
      {
        label: "Last valid reading age",
        value: `${Math.round(stale.ageSeconds)} s`,
        readingTs: stale.lastReadingTs ?? undefined,
      },
    ],
    suggestedOperatorCheck:
      "Check ESP32-S3 power, Wi-Fi or USB serial connection, and sensor wiring.",
    confidence: "high",
  });
}

/** 5. Timestamp or sequence gaps detected. */
export function evaluateDataGapsRule(ctx: CopilotContext): Recommendation | null {
  const gapMinutes = ctx.metrics.durations.gapMinutes;
  const seqGaps = detectSequenceGaps(ctx.readings);

  if (gapMinutes <= 0 && seqGaps.length === 0) return null;

  const evidence: RecommendationEvidence[] = [];
  if (gapMinutes > 0) {
    evidence.push({
      label: "Excluded gap duration",
      value: `${gapMinutes.toFixed(1)} min`,
    });
  }
  if (seqGaps.length > 0) {
    const missingTotal = seqGaps.reduce((sum, g) => sum + g.missingCount, 0);
    evidence.push({
      label: "Missing sequence packets",
      value: `${missingTotal} across ${seqGaps.length} gap(s)`,
    });
  }

  return buildRec(ctx, {
    ruleId: "DATA_GAPS_DETECTED",
    severity: gapMinutes >= 5 ? "warning" : "info",
    title: "Telemetry gaps excluded from process exposure",
    observation: `${gapMinutes.toFixed(1)} minutes of missing telemetry were recorded as gaps and excluded from compliant band exposure.`,
    evidence,
    suggestedOperatorCheck:
      "Review device connectivity and power stability; do not treat unmonitored intervals as compliant drying time.",
    confidence: "high",
  });
}

/** 6. Weight sample mismatch or sharp anomalous weight jump. */
export function evaluateWeightInconsistencyRule(
  ctx: CopilotContext,
): Recommendation | null {
  const anchor = ctx.anchors[0] ?? null;
  const anomaly = detectWeightAnomalies(ctx.weights, anchor);

  if (!anomaly.hasMismatchedSamples && !anomaly.hasSharpIncrease) {
    return null;
  }

  const evidence: RecommendationEvidence[] = [
    {
      label: "Distinct sample IDs",
      value: anomaly.distinctSampleIds.join(", "),
    },
  ];
  if (anomaly.hasSharpIncrease) {
    evidence.push({
      label: "Weight trend",
      value: "Sharp increase (>15%) within same sample ID",
    });
  }

  return buildRec(ctx, {
    ruleId: "WEIGHT_INCONSISTENCY",
    severity: "warning",
    title: "Weight entries require sample verification",
    observation: anomaly.hasMismatchedSamples
      ? "Weight or moisture anchor records reference different sample IDs, so mass-balance moisture cannot be reliably calculated."
      : "A weight entry increased sharply compared to the previous measurement for the same sample.",
    evidence,
    suggestedOperatorCheck:
      "Confirm the sample ID, scale zeroing, and recorded grams; do not infer drying completion from weight alone.",
    confidence: "high",
  });
}

/** 7. Moisture meter anchor missing. */
export function evaluateMoistureMissingRule(ctx: CopilotContext): Recommendation | null {
  if (ctx.anchors.length > 0) return null;

  return buildRec(ctx, {
    ruleId: "MOISTURE_NOT_VERIFIED",
    severity: "warning",
    title: "Moisture is not directly verified",
    observation:
      "No handheld moisture-meter anchor has been recorded for this batch. Any displayed moisture range is an assumption-based estimate only.",
    evidence: [{ label: "Moisture-meter anchor", value: "None recorded" }],
    suggestedOperatorCheck:
      "Weigh a representative sample and enter a calibrated handheld moisture-meter reading before relying on moisture estimates.",
    confidence: "high",
  });
}

/** 8. Process profile is demo-only. */
export function evaluateDemoProfileRule(ctx: CopilotContext): Recommendation | null {
  if (ctx.profile.status !== "demo_only") return null;

  return buildRec(ctx, {
    ruleId: "DEMO_PROFILE_ACTIVE",
    severity: "info",
    title: "Illustrative demo process profile in use",
    observation: `Profile "${ctx.profile.name}" (v${ctx.profile.version}) is marked demo_only and is not a field-validated or universal standard.`,
    evidence: [
      { label: "Profile status", value: "demo_only" },
      { label: "Bands", value: `${ctx.profile.bands.mainMinC}–${ctx.profile.bands.mainMaxC}°C main / ${ctx.profile.bands.finishMaxC}°C finish` },
    ],
    suggestedOperatorCheck:
      "Validate target bands with local curing practitioners for your specific dryer before production reliance.",
    confidence: "high",
  });
}

/** 9. Missing batch evidence checklist items (records missing, not failed tests). */
export function evaluateEvidenceIncompleteRule(
  ctx: CopilotContext,
): Recommendation | null {
  const missing: string[] = [];
  if (ctx.weights.length === 0) missing.push("batch/sample weight");
  if (ctx.anchors.length === 0) missing.push("moisture-meter anchor");
  if (ctx.events.length === 0) missing.push("operator activity notes");

  if (missing.length === 0) return null;

  return buildRec(ctx, {
    ruleId: "EVIDENCE_INCOMPLETE",
    severity: "info",
    title: "Batch evidence checklist has unrecorded items",
    observation: `The following optional or recommended records are not yet attached: ${missing.join(", ")}.`,
    evidence: missing.map((item) => ({ label: "Missing record", value: item })),
    suggestedOperatorCheck:
      "Review missing records before exporting the batch passport; missing records indicate incomplete documentation, not a failed quality test.",
    confidence: "medium",
  });
}
