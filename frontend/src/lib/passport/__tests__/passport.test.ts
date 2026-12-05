import assert from "node:assert/strict";
import test from "node:test";
import type { BatchAggregate } from "@/lib/contracts/index";
import { computeBatchMetrics, DEMO_CARDAMOM_PROFILE } from "../../domain/index";
import {
  buildBatchPassport,
  buildLotLineageSummary,
  getEvidenceStatuses,
  PASSPORT_DISCLAIMER,
} from "../index";

function makeAggregate(overrides: Partial<BatchAggregate> = {}): BatchAggregate {
  const base = 1_700_000_000_000;
  return {
    batch: {
      id: "B-PASS-01",
      status: "completed",
      source: "live",
      createdAt: base,
      startedAt: base + 1000,
      completedAt: base + 60_000,
      originDistrict: "Ilam",
      cooperativeName: "Ilam Cardamom Co-op",
      dryerId: "DRYER-01",
      processProfileId: DEMO_CARDAMOM_PROFILE.id,
    },
    profile: DEMO_CARDAMOM_PROFILE,
    readings: [
      {
        batchId: "B-PASS-01",
        deviceId: "alaichi-01",
        seq: 1,
        T: 49.5,
        RH: 65,
        dhtT: 33,
        ts: base + 10_000,
        receivedAt: base + 10_000,
        source: "live",
        valid: true,
      },
      {
        batchId: "B-PASS-01",
        deviceId: "alaichi-01",
        seq: 2,
        T: 51.0,
        RH: 62,
        dhtT: 33.5,
        ts: base + 20_000,
        receivedAt: base + 20_000,
        source: "live",
        valid: true,
      },
    ],
    weights: [
      {
        id: "w1",
        batchId: "B-PASS-01",
        ts: base + 10_000,
        grams: 1000,
        sampleId: "SAMPLE-1",
        demoInput: false,
        source: "manual_entry",
      },
    ],
    anchors: [
      {
        id: "a1",
        batchId: "B-PASS-01",
        ts: base + 15_000,
        grams: 1000,
        moistureFraction: 0.8,
        sampleId: "SAMPLE-1",
        meterLabel: "Pin Meter #1",
        source: "manual_entry",
      },
    ],
    events: [],
    inspections: [],
    labEvidence: [],
    ...overrides,
  };
}

test("getEvidenceStatuses returns explicit non-certifying statuses and missing warnings", () => {
  const agg = makeAggregate({ anchors: [], inspections: [], labEvidence: [] });
  const metrics = computeBatchMetrics(agg.readings, agg.weights, null, agg.profile);
  const res = getEvidenceStatuses(agg, agg.profile, metrics);

  assert.ok(res.statuses.includes("PROCESS_LOG_RECORDED"));
  assert.ok(res.statuses.includes("MOISTURE_ESTIMATED_ONLY"));
  assert.ok(res.statuses.includes("REVIEW_REQUIRED"));
  assert.ok(res.missingEvidenceWarnings.some((w) => w.includes("moisture-meter anchor")));
});

test("buildLotLineageSummary preserves parent and child IDs from merge/split events", () => {
  const agg = makeAggregate({
    batch: {
      ...makeAggregate().batch,
      parentBatchIds: ["B-FARM-1"],
    },
    events: [
      {
        id: "e1",
        batchId: "B-PASS-01",
        type: "lot_merged",
        ts: 1_700_000_005_000,
        actor: "Coop",
        payload: { parentBatchIds: ["B-FARM-2"] },
      },
      {
        id: "e2",
        batchId: "B-PASS-01",
        type: "lot_split",
        ts: 1_700_000_050_000,
        actor: "Coop",
        payload: { childBatchIds: ["B-BAG-A", "B-BAG-B"] },
      },
    ],
  });

  const lineage = buildLotLineageSummary(agg);
  assert.deepEqual(lineage.parentBatchIds, ["B-FARM-1", "B-FARM-2"]);
  assert.deepEqual(lineage.childBatchIds, ["B-BAG-A", "B-BAG-B"]);
  assert.equal(lineage.lineageEvents.length, 2);
});

test("buildBatchPassport assembles full evidence bundle with exact disclaimer", () => {
  const agg = makeAggregate();
  const metrics = computeBatchMetrics(agg.readings, agg.weights, agg.anchors[0], agg.profile);
  const passport = buildBatchPassport(agg, agg.profile, metrics, [], 1_700_000_100_000);

  assert.equal(passport.batchId, "B-PASS-01");
  assert.equal(passport.disclaimer, PASSPORT_DISCLAIMER);
  assert.equal(passport.passportUrl, "/card/B-PASS-01");
  assert.deepEqual(passport.deviceIds, ["alaichi-01"]);
  assert.ok(passport.evidenceStatuses.includes("MOISTURE_MEASURED"));
});
