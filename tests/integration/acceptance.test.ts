import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test, { after, before } from "node:test";

import { GET as getHealth } from "../../frontend/src/app/api/health/route";
import { POST as postReading } from "../../frontend/src/app/api/readings/route";
import {
  GET as getBatches,
  POST as postBatch,
} from "../../frontend/src/app/api/batches/route";
import {
  GET as getBatchById,
  PATCH as patchBatchById,
} from "../../frontend/src/app/api/batches/[id]/route";
import { POST as postWeight } from "../../frontend/src/app/api/weights/route";
import { POST as postAnchor } from "../../frontend/src/app/api/anchor/route";
import { POST as postEvent } from "../../frontend/src/app/api/batches/[id]/events/route";
import { POST as postCopilotRun } from "../../frontend/src/app/api/copilot/run/route";
import { POST as postAcknowledge } from "../../frontend/src/app/api/recommendations/[id]/acknowledge/route";
import { GET as getPassport } from "../../frontend/src/app/api/batches/[id]/passport/route";
import { GET as getDeviceHealth } from "../../frontend/src/app/api/devices/[id]/health/route";
import { POST as postSim } from "../../frontend/src/app/api/sim/route";
import { POST as postInspection } from "../../frontend/src/app/api/inspection/route";
import { POST as postLabEvidence } from "../../frontend/src/app/api/lab-evidence/route";

const TEST_DEVICE_KEY = "test-alaichi-device-key-2026";
const STORE_PATH = path.resolve(process.cwd(), "data", "store.json");
let originalStoreBackup: string | null = null;
let originalDeviceKey: string | undefined;

function jsonRequest(
  url: string,
  method: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Request {
  return new Request(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

before(async () => {
  originalDeviceKey = process.env.DEVICE_API_KEY;
  process.env.DEVICE_API_KEY = TEST_DEVICE_KEY;
  try {
    originalStoreBackup = await fs.readFile(STORE_PATH, "utf8");
  } catch {
    originalStoreBackup = null;
  }
  await fs.rm(STORE_PATH, { force: true });
});

after(async () => {
  if (originalDeviceKey === undefined) {
    delete process.env.DEVICE_API_KEY;
  } else {
    process.env.DEVICE_API_KEY = originalDeviceKey;
  }
  if (originalStoreBackup !== null) {
    await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
    await fs.writeFile(STORE_PATH, originalStoreBackup, "utf8");
  } else {
    await fs.rm(STORE_PATH, { force: true });
  }
});

test("End-to-end acceptance story: batch lifecycle, live reading, copilot, anchor, completion, passport", async () => {
  // 1. Health check
  const healthRes = await getHealth();
  assert.equal(healthRes.status, 200);
  const healthJson = await healthRes.json();
  assert.equal(healthJson.ok, true);

  // 2. Create & start batch
  const createRes = await postBatch(
    jsonRequest("http://localhost/api/batches", "POST", {
      id: "B-ACCEPT-01",
      source: "live",
      startImmediately: true,
      originDistrict: "Ilam",
      cooperativeName: "Ilam Co-op",
    }),
  );
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.equal(created.batch.id, "B-ACCEPT-01");
  assert.equal(created.batch.status, "active");

  // 3. Submit live readings (including RH: null)
  const r1Res = await postReading(
    jsonRequest(
      "http://localhost/api/readings",
      "POST",
      {
        batchId: "B-ACCEPT-01",
        deviceId: "alaichi-01",
        seq: 1,
        T: 66.5,
        RH: null,
        dhtT: null,
      },
      { "X-Device-Key": TEST_DEVICE_KEY },
    ),
  );
  assert.equal(r1Res.status, 201);
  const r1 = await r1Res.json();
  assert.equal(r1.reading.source, "live");
  assert.equal(r1.reading.valid, true);
  assert.equal(typeof r1.reading.ts, "number");

  for (const seq of [2, 3]) {
    const res = await postReading(
      jsonRequest(
        "http://localhost/api/readings",
        "POST",
        {
          batchId: "B-ACCEPT-01",
          deviceId: "alaichi-01",
          seq,
          T: 67.2,
          RH: 55.0,
          dhtT: 32.0,
        },
        { "X-Device-Key": TEST_DEVICE_KEY },
      ),
    );
    assert.equal(res.status, 201);
  }

  // 4. Simulation batch stays separate with source: "sim"
  const simRes = await postSim(
    jsonRequest("http://localhost/api/sim", "POST", { batchId: "B-SIM-01" }),
  );
  assert.equal(simRes.status, 201);
  const simJson = await simRes.json();
  assert.equal(simJson.batch.batch.source, "sim");

  const listRes = await getBatches();
  const listJson = await listRes.json();
  assert.equal(listJson.batches.length, 2);

  // 5. Device health
  const devRes = await getDeviceHealth(
    new Request("http://localhost/api/devices/alaichi-01/health"),
    { params: Promise.resolve({ id: "alaichi-01" }) },
  );
  assert.equal(devRes.status, 200);
  const devJson = await devRes.json();
  assert.equal(devJson.health.deviceId, "alaichi-01");
  assert.equal(devJson.health.status, "online");

  // 6. Run Copilot (over-profile + missing moisture + demo profile) & verify no duplicates on 2nd run
  const copilot1 = await postCopilotRun(
    jsonRequest("http://localhost/api/copilot/run", "POST", {
      batchId: "B-ACCEPT-01",
    }),
  );
  assert.equal(copilot1.status, 200);
  const c1Json = await copilot1.json();
  assert.ok(c1Json.result.newRecommendations.length >= 2);
  const overRec = c1Json.result.activeRecommendations.find(
    (r: { ruleId: string }) => r.ruleId === "OVER_PROFILE_TEMP",
  );
  assert.ok(overRec);

  const copilot2 = await postCopilotRun(
    jsonRequest("http://localhost/api/copilot/run", "POST", {
      batchId: "B-ACCEPT-01",
    }),
  );
  const c2Json = await copilot2.json();
  assert.equal(c2Json.result.newRecommendations.length, 0);

  // 7. Acknowledge recommendation
  const ackRes = await postAcknowledge(
    jsonRequest(
      `http://localhost/api/recommendations/${overRec.id}/acknowledge`,
      "POST",
      { actor: "Operator-A", actionNote: "Inspected probe & airflow" },
    ),
    { params: Promise.resolve({ id: overRec.id }) },
  );
  assert.equal(ackRes.status, 200);
  const ackJson = await ackRes.json();
  assert.equal(ackJson.recommendation.status, "acknowledged");

  // 8. Record weights and moisture anchor with matching sampleId
  const w1Res = await postWeight(
    jsonRequest("http://localhost/api/weights", "POST", {
      batchId: "B-ACCEPT-01",
      grams: 1000,
      sampleId: "SAMPLE-1",
      demoInput: true,
    }),
  );
  assert.equal(w1Res.status, 201);

  const w2Res = await postWeight(
    jsonRequest("http://localhost/api/weights", "POST", {
      batchId: "B-ACCEPT-01",
      grams: 500,
      sampleId: "SAMPLE-1",
      demoInput: true,
    }),
  );
  assert.equal(w2Res.status, 201);

  const anchorRes = await postAnchor(
    jsonRequest("http://localhost/api/anchor", "POST", {
      batchId: "B-ACCEPT-01",
      grams: 1000,
      moistureFraction: 0.8,
      sampleId: "SAMPLE-1",
      meterLabel: "Pin Meter #1",
    }),
  );
  assert.equal(anchorRes.status, 201);

  // 9. Operator note, inspection, lab evidence
  const evtRes = await postEvent(
    jsonRequest("http://localhost/api/batches/B-ACCEPT-01/events", "POST", {
      type: "operator_note",
      actor: "Operator-A",
      payload: { note: "Turned cardamom trays" },
    }),
    { params: Promise.resolve({ id: "B-ACCEPT-01" }) },
  );
  assert.equal(evtRes.status, 201);

  const inspRes = await postInspection(
    jsonRequest("http://localhost/api/inspection", "POST", {
      batchId: "B-ACCEPT-01",
      actor: "Supervisor",
      sampleId: "SAMPLE-1",
      observations: ["Uniform dark brown"],
    }),
  );
  assert.equal(inspRes.status, 201);

  const labRes = await postLabEvidence(
    jsonRequest("http://localhost/api/lab-evidence", "POST", {
      batchId: "B-ACCEPT-01",
      labName: "DFTQC Lab",
      reportReference: "RPT-2026-01",
      tests: [{ name: "Volatile Oil", value: 2.1, unit: "% v/w" }],
    }),
  );
  assert.equal(labRes.status, 201);

  // 10. Complete batch & inspect detail + passport
  const completeRes = await patchBatchById(
    jsonRequest("http://localhost/api/batches/B-ACCEPT-01", "PATCH", {
      status: "completed",
    }),
    { params: Promise.resolve({ id: "B-ACCEPT-01" }) },
  );
  assert.equal(completeRes.status, 200);

  const detailRes = await getBatchById(
    new Request("http://localhost/api/batches/B-ACCEPT-01"),
    { params: Promise.resolve({ id: "B-ACCEPT-01" }) },
  );
  assert.equal(detailRes.status, 200);
  const detailJson = await detailRes.json();
  assert.equal(detailJson.batch.metrics.weightRemainingPercent, 50);
  assert.equal(detailJson.batch.metrics.moistureEstimate.kind, "anchored");

  const passRes = await getPassport(
    new Request("http://localhost/api/batches/B-ACCEPT-01/passport"),
    { params: Promise.resolve({ id: "B-ACCEPT-01" }) },
  );
  assert.equal(passRes.status, 200);
  const passJson = await passRes.json();
  assert.equal(
    passJson.passport.disclaimer,
    "Decision-support and traceability record. Not a food-safety test, export certificate, or quality certification.",
  );
  assert.ok(passJson.passport.evidenceStatuses.includes("MOISTURE_MEASURED"));
  assert.ok(passJson.passport.evidenceStatuses.includes("LAB_REPORT_ATTACHED"));
});

test("Failure tests: auth, invalid JSON, unknown batch, duplicate seq, sentinel temp", async () => {
  // Missing/invalid device key -> 401
  const unauthRes = await postReading(
    jsonRequest("http://localhost/api/readings", "POST", {
      batchId: "B-ACCEPT-01",
      deviceId: "alaichi-01",
      seq: 99,
      T: 50,
      RH: 60,
      dhtT: 30,
    }),
  );
  assert.equal(unauthRes.status, 401);

  // Invalid JSON -> 400
  const badJsonRes = await postReading(
    new Request("http://localhost/api/readings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Device-Key": TEST_DEVICE_KEY,
      },
      body: "{not-json",
    }),
  );
  assert.equal(badJsonRes.status, 400);

  // Unknown batch -> 404
  const unknownRes = await postReading(
    jsonRequest(
      "http://localhost/api/readings",
      "POST",
      {
        batchId: "B-DOES-NOT-EXIST",
        deviceId: "alaichi-01",
        seq: 1,
        T: 50,
        RH: 60,
        dhtT: 30,
      },
      { "X-Device-Key": TEST_DEVICE_KEY },
    ),
  );
  assert.equal(unknownRes.status, 404);

  // Duplicate (deviceId, batchId, seq) -> 409
  const dupRes = await postReading(
    jsonRequest(
      "http://localhost/api/readings",
      "POST",
      {
        batchId: "B-ACCEPT-01",
        deviceId: "alaichi-01",
        seq: 1,
        T: 50,
        RH: 60,
        dhtT: 30,
      },
      { "X-Device-Key": TEST_DEVICE_KEY },
    ),
  );
  assert.equal(dupRes.status, 409);

  // Sentinel DS18B20 value (-127 / 85.0) -> 400
  const sentinelRes = await postReading(
    jsonRequest(
      "http://localhost/api/readings",
      "POST",
      {
        batchId: "B-ACCEPT-01",
        deviceId: "alaichi-01",
        seq: 100,
        T: -127,
        RH: null,
        dhtT: null,
      },
      { "X-Device-Key": TEST_DEVICE_KEY },
    ),
  );
  assert.equal(sentinelRes.status, 400);
});
