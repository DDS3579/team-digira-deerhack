import assert from "node:assert/strict";
import test from "node:test";
import type { AnchorEntry, SensorReading, WeightEntry } from "../src/lib/contracts";
import {
  calculateBandDurationsAndGaps,
  calculateMoistureEstimate,
  calculateWeightRemainingPercent,
  classifyTemperatureBand,
  computeBatchMetrics,
  deriveAlertEvents,
} from "../src/lib/physics";
import { generateSimulatedBatch } from "../src/lib/simulator";

function makeReading(
  seq: number,
  ts: number,
  T: number,
  RH: number | null = 60,
  dhtT: number | null = 32,
): SensorReading {
  return {
    batchId: "B-TEST",
    deviceId: "alaichi-test",
    seq,
    T,
    RH,
    dhtT,
    ts,
    source: "live",
  };
}

test("classifyTemperatureBand handles exact 45, 55, and 65°C boundaries", () => {
  assert.equal(classifyTemperatureBand(44.9), "low");
  assert.equal(classifyTemperatureBand(45), "main");
  assert.equal(classifyTemperatureBand(55), "main");
  assert.equal(classifyTemperatureBand(55.01), "final");
  assert.equal(classifyTemperatureBand(65), "final");
  assert.equal(classifyTemperatureBand(65.01), "over");
});

test("calculateBandDurationsAndGaps orders readings and excludes >1 min gaps", () => {
  const base = 1_700_000_000_000;
  // Intentionally out of order
  const readings: SensorReading[] = [
    makeReading(4, base + 210_000, 66), // after 120s gap: not integrated further
    makeReading(2, base + 60_000, 50), // held for 30s -> 0.5 min main
    makeReading(1, base, 40), // held for 60s (<= 1 min) -> 1.0 min low
    makeReading(3, base + 90_000, 60), // gap of 120s to reading 4 -> 2.0 min gap, 0 final
  ];

  const { durations, gaps } = calculateBandDurationsAndGaps(readings);

  assert.equal(durations.lowMinutes, 1);
  assert.equal(durations.mainMinutes, 0.5);
  assert.equal(durations.finalMinutes, 0);
  assert.equal(durations.overMinutes, 0);
  assert.equal(durations.gapMinutes, 2);
  assert.equal(durations.maxTempC, 66);
  assert.equal(gaps.length, 1);
  assert.equal(gaps[0].durationMinutes, 2);
});

test("deriveAlertEvents requires 3 consecutive readings and ignores low band before warming past 45°C", () => {
  const base = 1_700_000_000_000;
  const readings: SensorReading[] = [
    // Cold start: 4 readings < 45°C should NOT trigger a low-band alert
    makeReading(1, base + 10_000, 28),
    makeReading(2, base + 20_000, 32),
    makeReading(3, base + 30_000, 38),
    makeReading(4, base + 40_000, 42),
    // Warm up into main (3 consecutive) -> triggers main alert
    makeReading(5, base + 50_000, 46),
    makeReading(6, base + 60_000, 48),
    makeReading(7, base + 70_000, 50),
    // Single spike into over -> should NOT trigger alert
    makeReading(8, base + 80_000, 67),
    // Back to main
    makeReading(9, base + 90_000, 52),
    // 3 consecutive over -> triggers over alert
    makeReading(10, base + 100_000, 66),
    makeReading(11, base + 110_000, 67),
    makeReading(12, base + 120_000, 68),
    // Drop below 45°C AFTER warming -> 3 consecutive triggers low alert
    makeReading(13, base + 130_000, 43),
    makeReading(14, base + 140_000, 41),
    makeReading(15, base + 150_000, 40),
  ];

  const alerts = deriveAlertEvents(readings);
  assert.equal(alerts.length, 3);
  assert.equal(alerts[0].band, "main");
  assert.equal(alerts[0].seq, 7);
  assert.equal(alerts[1].band, "over");
  assert.equal(alerts[1].seq, 12);
  assert.equal(alerts[2].band, "low");
  assert.equal(alerts[2].seq, 15);
});

test("calculateWeightRemainingPercent computes measured percentage", () => {
  assert.equal(calculateWeightRemainingPercent(1000, 450), 45);
  assert.equal(calculateWeightRemainingPercent(null, 450), null);
  assert.equal(calculateWeightRemainingPercent(0, 450), null);
});

function assertClose(actual: number | null, expected: number, eps = 1e-9): void {
  assert.notEqual(actual, null);
  assert.ok(
    Math.abs((actual as number) - expected) <= eps,
    `Expected ${actual} to be within ${eps} of ${expected}`,
  );
}

test("calculateMoistureEstimate uses anchor formula and returns null for invalid moisture", () => {
  const anchor: AnchorEntry = {
    batchId: "B-TEST",
    grams: 1000,
    moisture: 0.8,
    ts: 1_700_000_000_000,
  };

  // dryMass = 1000 * (1 - 0.80) = 200g
  // At 400g current weight: currentMoisture = 1 - (200 / 400) = 0.50
  // targetWeightAt11Percent = 200 / 0.89 ≈ 224.719g
  const valid = calculateMoistureEstimate(1000, 400, anchor);
  assert.equal(valid.kind, "anchored");
  if (valid.kind === "anchored") {
    assertClose(valid.dryMassGrams, 200);
    assertClose(valid.currentMoistureFraction, 0.5);
    assertClose(valid.targetWeightAt11PercentGrams, 200 / 0.89, 1e-6);
  }

  // Current weight 150g < dryMass 200g => negative moisture => must return null, not negative
  const negativeMoisture = calculateMoistureEstimate(1000, 150, anchor);
  assert.equal(negativeMoisture.kind, "anchored");
  if (negativeMoisture.kind === "anchored") {
    assert.equal(negativeMoisture.currentMoistureFraction, null);
  }
});

test("calculateMoistureEstimate without anchor returns clearly labelled 75–85% range", () => {
  const estimate = calculateMoistureEstimate(1000, 500, null);
  assert.equal(estimate.kind, "estimated_range");
  if (estimate.kind === "estimated_range") {
    assert.equal(estimate.label, "ESTIMATED — NO METER ANCHOR");
    assert.equal(estimate.assumedInitialMoistureMin, 0.75);
    assert.equal(estimate.assumedInitialMoistureMax, 0.85);
    assertClose(estimate.estimatedDryMassMinGrams, 150);
    assertClose(estimate.estimatedDryMassMaxGrams, 250);
    // At 500g: 1 - 250/500 = 0.50, 1 - 150/500 = 0.70
    assertClose(estimate.estimatedMoistureMinFraction, 0.5);
    assertClose(estimate.estimatedMoistureMaxFraction, 0.7);
  }
});

test("computeBatchMetrics integrates weights, anchor, readings, and alerts", () => {
  const base = 1_700_000_000_000;
  const readings = [
    makeReading(1, base, 50, null, null),
    makeReading(2, base + 30_000, 52, 65, 34),
  ];
  const weights: WeightEntry[] = [
    { batchId: "B-TEST", grams: 1000, demoInput: true, ts: base },
    { batchId: "B-TEST", grams: 500, demoInput: true, ts: base + 30_000 },
  ];

  const metrics = computeBatchMetrics(readings, weights, null);
  assert.equal(metrics.currentBand, "main");
  assert.equal(metrics.currentBandStatus, "green");
  assert.equal(metrics.durations.mainMinutes, 0.5);
  assert.equal(metrics.weightRemainingPercent, 50);
  assert.equal(metrics.moistureEstimate.kind, "estimated_range");
});

test("generateSimulatedBatch produces deterministic sim-only batch within DHT11 50°C limit", () => {
  const sim = generateSimulatedBatch();
  assert.equal(sim.batch.source, "sim");
  assert.ok(sim.readings.length > 100);
  assert.ok(sim.readings.every((r) => r.source === "sim"));
  assert.ok(sim.readings.every((r) => r.T <= 50));
  assert.ok(sim.metrics.durations.gapMinutes > 1);
  assert.ok(sim.metrics.alerts.some((a) => a.band === "main"));
});
