import assert from "node:assert/strict";
import test from "node:test";
import type { CopilotContext, SensorReading } from "@/lib/contracts/index";
import { computeBatchMetrics, DEMO_CARDAMOM_PROFILE } from "../../domain/index";
import { acknowledgeRecommendation, runProcessCopilot } from "../index";

function makeReading(
  seq: number,
  ts: number,
  T: number,
  overrides: Partial<SensorReading> = {},
): SensorReading {
  return {
    batchId: "B-COPILOT",
    deviceId: "alaichi-01",
    seq,
    T,
    RH: 60,
    dhtT: 32,
    ts,
    receivedAt: ts,
    source: "live",
    valid: true,
    ...overrides,
  };
}

function makeBaseContext(
  readings: SensorReading[],
  nowTs: number,
  overrides: Partial<CopilotContext> = {},
): CopilotContext {
  const weights = overrides.weights ?? [
    {
      id: "w1",
      batchId: "B-COPILOT",
      ts: nowTs - 60_000,
      grams: 1000,
      sampleId: "SAMPLE-1",
      demoInput: false,
      source: "manual_entry",
    },
  ];
  const anchors = overrides.anchors ?? [
    {
      id: "a1",
      batchId: "B-COPILOT",
      ts: nowTs - 60_000,
      grams: 1000,
      moistureFraction: 0.8,
      sampleId: "SAMPLE-1",
      source: "manual_entry",
    },
  ];
  const profile = overrides.profile ?? DEMO_CARDAMOM_PROFILE;
  const metrics = computeBatchMetrics(readings, weights, anchors[0] ?? null, profile);

  return {
    batch: {
      id: "B-COPILOT",
      status: "active",
      source: "live",
      createdAt: nowTs - 120_000,
      startedAt: nowTs - 120_000,
      completedAt: null,
      processProfileId: profile.id,
    },
    profile,
    readings,
    metrics,
    deviceHealth: null,
    weights,
    anchors,
    events: [
      {
        id: "e1",
        batchId: "B-COPILOT",
        type: "batch_started",
        ts: nowTs - 120_000,
        actor: "Operator",
        payload: {},
      },
    ],
    existingRecommendations: [],
    nowTs,
    ...overrides,
  };
}

test("normal fresh readings under demo profile emit only DEMO_PROFILE_ACTIVE", () => {
  const now = 1_700_000_100_000;
  const readings = [
    makeReading(1, now - 20_000, 48),
    makeReading(2, now - 10_000, 50),
    makeReading(3, now - 5_000, 51),
  ];
  const res = runProcessCopilot(makeBaseContext(readings, now));
  assert.equal(res.newRecommendations.length, 1);
  assert.equal(res.newRecommendations[0].ruleId, "DEMO_PROFILE_ACTIVE");
});

test("over-profile repeated readings produce critical recommendation with evidence", () => {
  const now = 1_700_000_100_000;
  const readings = [
    makeReading(1, now - 20_000, 66.2),
    makeReading(2, now - 10_000, 67.5),
    makeReading(3, now - 5_000, 68.1),
  ];
  const res = runProcessCopilot(makeBaseContext(readings, now));
  const over = res.newRecommendations.find((r) => r.ruleId === "OVER_PROFILE_TEMP");
  assert.ok(over);
  assert.equal(over.severity, "critical");
  assert.equal(over.requiresHumanConfirmation, true);
  assert.equal(over.evidence.length, 3);
});

test("isolated single spike does not trigger sustained over-profile rule", () => {
  const now = 1_700_000_100_000;
  const readings = [
    makeReading(1, now - 20_000, 50),
    makeReading(2, now - 10_000, 68), // single spike
    makeReading(3, now - 5_000, 51),
  ];
  const res = runProcessCopilot(makeBaseContext(readings, now));
  const over = res.newRecommendations.find((r) => r.ruleId === "OVER_PROFILE_TEMP");
  assert.equal(over, undefined);
});

test("stale device triggers TELEMETRY_STALE", () => {
  const now = 1_700_000_200_000;
  const readings = [makeReading(1, now - 90_000, 50)]; // 90s > 60s threshold
  const res = runProcessCopilot(makeBaseContext(readings, now));
  const stale = res.newRecommendations.find((r) => r.ruleId === "TELEMETRY_STALE");
  assert.ok(stale);
  assert.equal(stale.severity, "warning");
});

test("missing RH alone does not trigger primary sensor unavailable", () => {
  const now = 1_700_000_100_000;
  const readings = [makeReading(1, now - 5_000, 50, { RH: null, dhtT: null })];
  const res = runProcessCopilot(makeBaseContext(readings, now));
  const missing = res.newRecommendations.find(
    (r) => r.ruleId === "PRIMARY_SENSOR_UNAVAILABLE",
  );
  assert.equal(missing, undefined);
});

test("missing or invalid primary temperature triggers PRIMARY_SENSOR_UNAVAILABLE", () => {
  const now = 1_700_000_100_000;
  const readings = [makeReading(1, now - 5_000, -127, { valid: false })];
  const res = runProcessCopilot(makeBaseContext(readings, now));
  const missing = res.newRecommendations.find(
    (r) => r.ruleId === "PRIMARY_SENSOR_UNAVAILABLE",
  );
  assert.ok(missing);
  assert.equal(missing.severity, "critical");
});

test("missing moisture anchor triggers MOISTURE_NOT_VERIFIED without fabricated numbers", () => {
  const now = 1_700_000_100_000;
  const readings = [makeReading(1, now - 5_000, 50)];
  const res = runProcessCopilot(makeBaseContext(readings, now, { anchors: [] }));
  const m = res.newRecommendations.find((r) => r.ruleId === "MOISTURE_NOT_VERIFIED");
  assert.ok(m);
  assert.match(m.title, /not.*verified/i);
});

test("repeated copilot runs do not duplicate already-open recommendations", () => {
  const now = 1_700_000_100_000;
  const readings = [
    makeReading(1, now - 20_000, 67),
    makeReading(2, now - 10_000, 68),
    makeReading(3, now - 5_000, 69),
  ];
  const first = runProcessCopilot(makeBaseContext(readings, now));
  assert.ok(first.newRecommendations.length >= 2);

  const second = runProcessCopilot(
    makeBaseContext(readings, now + 5_000, {
      existingRecommendations: first.activeRecommendations,
    }),
  );
  assert.equal(second.newRecommendations.length, 0);
});

test("acknowledgeRecommendation creates operator response events without claiming physical fix", () => {
  const cmd = acknowledgeRecommendation(
    "rec-1",
    "Ram",
    "Inspected probe mounting",
    "B-COPILOT",
  );
  assert.equal(cmd.status, "acknowledged");
  assert.equal(cmd.events.length, 2);
  assert.equal(cmd.events[0].type, "alert_acknowledged");
  assert.equal(cmd.events[1].type, "operator_action_recorded");
});
