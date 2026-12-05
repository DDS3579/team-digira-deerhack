import assert from "node:assert/strict";
import test from "node:test";
import type {
  MoistureAnchor,
  SensorReading,
  WeightRecord,
} from "@/lib/contracts/index";
import {
  assessDataCoverage,
  calculateAnchoredMoisture,
  calculateTemperatureExposure,
  calculateUnanchoredMoistureRange,
  calculateWeightRemaining,
  classifyTemperature,
  computeBatchMetrics,
  DEMO_CARDAMOM_PROFILE,
  detectInvalidReadings,
  detectRepeatedBand,
  detectSequenceGaps,
  detectStaleTelemetry,
  detectTemperatureJumps,
  detectWeightAnomalies,
} from "../index";

function makeReading(
  seq: number,
  ts: number,
  T: number,
  overrides: Partial<SensorReading> = {},
): SensorReading {
  return {
    batchId: "B-DOMAIN-TEST",
    deviceId: "alaichi-01",
    seq,
    T,
    RH: 62.5,
    dhtT: 33.0,
    ts,
    receivedAt: ts,
    source: "live",
    valid: true,
    ...overrides,
  };
}

function makeWeight(
  id: string,
  ts: number,
  grams: number,
  sampleId = "SAMPLE-1",
): WeightRecord {
  return {
    id,
    batchId: "B-DOMAIN-TEST",
    ts,
    grams,
    sampleId,
    demoInput: true,
    source: "manual_entry",
  };
}

function makeAnchor(
  ts: number,
  grams: number,
  moistureFraction: number,
  sampleId = "SAMPLE-1",
): MoistureAnchor {
  return {
    id: "ANCHOR-1",
    batchId: "B-DOMAIN-TEST",
    ts,
    grams,
    moistureFraction,
    sampleId,
    meterLabel: "Test Pin Meter",
    source: "manual_entry",
  };
}

test("classifyTemperature handles exact profile boundaries without overlap", () => {
  assert.equal(classifyTemperature(44.99, DEMO_CARDAMOM_PROFILE), "low");
  assert.equal(classifyTemperature(45.0, DEMO_CARDAMOM_PROFILE), "main");
  assert.equal(classifyTemperature(55.0, DEMO_CARDAMOM_PROFILE), "main");
  assert.equal(classifyTemperature(55.01, DEMO_CARDAMOM_PROFILE), "finish");
  assert.equal(classifyTemperature(65.0, DEMO_CARDAMOM_PROFILE), "finish");
  assert.equal(classifyTemperature(65.01, DEMO_CARDAMOM_PROFILE), "over");
});

test("calculateTemperatureExposure handles 1 reading and 2 readings at 10s interval", () => {
  const base = 1_700_000_000_000;
  const one = calculateTemperatureExposure(
    [makeReading(1, base, 50)],
    DEMO_CARDAMOM_PROFILE,
  );
  assert.equal(one.durations.mainMinutes, 0);
  assert.equal(one.durations.monitoredMinutes, 0);
  assert.equal(one.durations.minTempC, 50);
  assert.equal(one.durations.maxTempC, 50);

  const two = calculateTemperatureExposure(
    [makeReading(1, base, 50), makeReading(2, base + 10_000, 52)],
    DEMO_CARDAMOM_PROFILE,
  );
  assert.equal(two.durations.mainMinutes, 10 / 60);
  assert.equal(two.durations.monitoredMinutes, 10 / 60);
  assert.equal(two.durations.gapMinutes, 0);
});

test("calculateTemperatureExposure treats exact maxGapSeconds (60s) as monitored and 61s as gap", () => {
  const base = 1_700_000_000_000;
  const readings = [
    makeReading(1, base, 50),
    makeReading(2, base + 60_000, 58), // exactly 60s -> mainMinutes += 1
    makeReading(3, base + 121_000, 66), // 61s -> gapMinutes += 61/60, finishMinutes = 0
  ];
  const res = calculateTemperatureExposure(readings, DEMO_CARDAMOM_PROFILE);
  assert.equal(res.durations.mainMinutes, 1);
  assert.equal(res.durations.finishMinutes, 0);
  assert.equal(res.durations.gapMinutes, 61 / 60);
  assert.equal(res.gaps.length, 1);
  assert.equal(res.durations.longestGapMinutes, 61 / 60);
});

test("missing RH while temperature is valid does not discard reading", () => {
  const base = 1_700_000_000_000;
  const readings = [
    makeReading(1, base, 48, { RH: null, dhtT: null }),
    makeReading(2, base + 30_000, 49, { RH: null, dhtT: null }),
  ];
  const res = calculateTemperatureExposure(readings, DEMO_CARDAMOM_PROFILE);
  assert.equal(res.coverage.validReadingCount, 2);
  assert.equal(res.durations.mainMinutes, 0.5);
});

test("out-of-order and duplicate (deviceId, batchId, seq) readings are handled deterministically", () => {
  const base = 1_700_000_000_000;
  const readings = [
    makeReading(2, base + 30_000, 50),
    makeReading(1, base, 46),
    makeReading(2, base + 30_000, 99), // duplicate seq, must be ignored
  ];
  const res = calculateTemperatureExposure(readings, DEMO_CARDAMOM_PROFILE);
  assert.equal(res.coverage.validReadingCount, 2);
  assert.equal(res.durations.mainMinutes, 0.5);
  assert.equal(res.durations.maxTempC, 50);
});

test("assessDataCoverage returns null when expectedDurationMs is missing, and pct when shorter", () => {
  const base = 1_700_000_000_000;
  const readings = [
    makeReading(1, base, 48),
    makeReading(2, base + 30_000, 50),
  ];

  const noExpected = assessDataCoverage(readings, undefined, 10, 60);
  assert.equal(noExpected.coveragePercent, null);
  assert.equal(noExpected.validReadingCount, 2);

  const shorter = assessDataCoverage(readings, 120_000, 10, 60);
  assert.equal(shorter.coveragePercent, 25);
});

test("weight and moisture calculations reject invalid weights, mismatched sampleIds, and impossible moisture", () => {
  assert.equal(calculateWeightRemaining(1000, 400), 40);
  assert.equal(calculateWeightRemaining(0, 400), null);
  assert.equal(calculateWeightRemaining(1000, -5), null);

  const anchor = makeAnchor(1_700_000_000_000, 1000, 0.8, "SAMPLE-1");

  // Same sampleId, valid weight (dryMass = 200g; current = 400g -> 50% moisture)
  const validAnchored = calculateAnchoredMoisture(anchor, 400, "SAMPLE-1");
  assert.equal(validAnchored.kind, "anchored");
  if (validAnchored.kind === "anchored") {
    assert.ok(Math.abs(validAnchored.dryMassGrams - 200) < 1e-9);
    assert.ok(Math.abs((validAnchored.currentMoistureFraction ?? 0) - 0.5) < 1e-9);
  }

  // Different sampleId -> unavailable
  const mismatch = calculateAnchoredMoisture(anchor, 400, "SAMPLE-2");
  assert.equal(mismatch.kind, "unavailable");

  // Impossible moisture (currentWeight 150g < dryMass 200g) -> unavailable
  const impossible = calculateAnchoredMoisture(anchor, 150, "SAMPLE-1");
  assert.equal(impossible.kind, "unavailable");

  // Unanchored range
  const range = calculateUnanchoredMoistureRange(1000, 500);
  assert.equal(range.kind, "estimated_range");
  assert.equal(range.label, "ESTIMATED — NO METER ANCHOR");
  assert.ok(range.estimatedMoistureMinFraction !== null);
});

test("pure alert primitives detect repeated bands, jumps, invalid readings, seq gaps, stale data, and weight anomalies", () => {
  const base = 1_700_000_000_000;
  const readings = [
    makeReading(1, base, 66),
    makeReading(2, base + 10_000, 67),
    makeReading(4, base + 20_000, 68), // seq gap 2->4
    makeReading(5, base + 30_000, 30), // 38°C jump
    makeReading(6, base + 40_000, -127, { valid: false }),
  ];

  const over = detectRepeatedBand(readings.slice(0, 3), DEMO_CARDAMOM_PROFILE, "over", 3);
  assert.equal(over.triggered, true);

  const jumps = detectTemperatureJumps(readings, 15);
  assert.equal(jumps.length, 1);

  const invalid = detectInvalidReadings(readings);
  assert.equal(invalid.invalidCount, 1);

  const seqGaps = detectSequenceGaps(readings);
  assert.equal(seqGaps.length, 1);
  assert.equal(seqGaps[0].missingCount, 1);

  const stale = detectStaleTelemetry(readings, base + 200_000, 60);
  assert.equal(stale.isStale, true);

  const weights = [
    makeWeight("w1", base, 500, "SAMPLE-1"),
    makeWeight("w2", base + 10_000, 650, "SAMPLE-1"), // sharp increase
    makeWeight("w3", base + 20_000, 400, "SAMPLE-2"), // mismatched sample
  ];
  const wAnom = detectWeightAnomalies(weights);
  assert.equal(wAnom.hasMismatchedSamples, true);
  assert.equal(wAnom.hasSharpIncrease, true);
});

test("computeBatchMetrics integrates domain calculations and carries profile version", () => {
  const base = 1_700_000_000_000;
  const readings = [
    makeReading(1, base, 48),
    makeReading(2, base + 10_000, 50),
  ];
  const weights = [makeWeight("w1", base, 1000), makeWeight("w2", base + 10_000, 500)];
  const anchor = makeAnchor(base, 1000, 0.8);

  const metrics = computeBatchMetrics(readings, weights, anchor, DEMO_CARDAMOM_PROFILE);
  assert.equal(metrics.profileId, DEMO_CARDAMOM_PROFILE.id);
  assert.equal(metrics.profileVersion, DEMO_CARDAMOM_PROFILE.version);
  assert.equal(metrics.currentBand, "main");
  assert.equal(metrics.weightRemainingPercent, 50);
  assert.equal(metrics.moistureEstimate.kind, "anchored");
});
