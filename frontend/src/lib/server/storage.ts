import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type {
  Batch,
  BatchEvent,
  InspectionRecord,
  LabEvidence,
  MoistureAnchor,
  Recommendation,
  SensorReading,
  WeightRecord,
} from "@/lib/contracts/index";
import { ApiError } from "./errors";

/**
 * Single local JSON store for the hackathon MVP.
 *
 * All entities live in one file so a write is atomic across them (for example a
 * weight record plus its batch event). Writes are serialized through a promise
 * queue and written with temp-file + rename so a crash cannot leave half a file.
 */
export interface AlaichiStore {
  version: 1;
  batches: Batch[];
  readings: SensorReading[];
  weights: WeightRecord[];
  anchors: MoistureAnchor[];
  events: BatchEvent[];
  recommendations: Recommendation[];
  inspections: InspectionRecord[];
  labEvidence: LabEvidence[];
  /** Counters that cannot be derived from accepted readings alone. */
  deviceStats: Record<string, { duplicateCount: number; rejectedCount: number }>;
}

function emptyStore(): AlaichiStore {
  return {
    version: 1,
    batches: [],
    readings: [],
    weights: [],
    anchors: [],
    events: [],
    recommendations: [],
    inspections: [],
    labEvidence: [],
    deviceStats: {},
  };
}

/**
 * Resolve the runtime data directory. Commands can be run from the repository
 * root or from `frontend/`, so handle both.
 */
function resolveDataDir(): string {
  const cwd = process.cwd();
  if (path.basename(cwd) === "frontend") {
    return path.join(cwd, "data");
  }
  return path.join(cwd, "frontend", "data");
}

const DATA_DIR = resolveDataDir();
const STORE_FILE = path.join(DATA_DIR, "store.json");

let writeQueue: Promise<unknown> = Promise.resolve();

async function readStoreUnsafe(): Promise<AlaichiStore> {
  let raw: string;
  try {
    raw = await fs.readFile(STORE_FILE, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return emptyStore();
    }
    throw error;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<AlaichiStore>;
    const store = emptyStore();
    return {
      ...store,
      ...parsed,
      // Guarantee the shapes services rely on even if an older file is missing keys.
      version: 1,
      batches: Array.isArray(parsed.batches) ? parsed.batches : [],
      readings: Array.isArray(parsed.readings) ? parsed.readings : [],
      weights: Array.isArray(parsed.weights) ? parsed.weights : [],
      anchors: Array.isArray(parsed.anchors) ? parsed.anchors : [],
      events: Array.isArray(parsed.events) ? parsed.events : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      inspections: Array.isArray(parsed.inspections) ? parsed.inspections : [],
      labEvidence: Array.isArray(parsed.labEvidence) ? parsed.labEvidence : [],
      deviceStats: parsed.deviceStats && typeof parsed.deviceStats === "object" ? parsed.deviceStats : {},
    };
  } catch {
    // Corrupt data must be reported, not silently replaced with an empty store.
    throw new ApiError(
      500,
      "Local data store could not be parsed. Inspect frontend/data/store.json before continuing."
    );
  }
}

async function writeStoreUnsafe(store: AlaichiStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(store, null, 2), "utf8");
  await fs.rename(tempFile, STORE_FILE);
}

/**
 * Read the store after all queued writes have committed. Never call this from
 * inside `mutateStore` — use the store passed to the mutator instead.
 */
export async function readStore(): Promise<AlaichiStore> {
  await writeQueue.catch(() => undefined);
  return readStoreUnsafe();
}

/**
 * Read-modify-write the store under the write queue. The mutator may throw to
 * abort without touching the file (for example on a 409 conflict).
 */
export function mutateStore<T>(mutator: (store: AlaichiStore) => T | Promise<T>): Promise<T> {
  const run = writeQueue.then(async () => {
    const store = await readStoreUnsafe();
    const result = await mutator(store);
    await writeStoreUnsafe(store);
    return result;
  });

  // Keep the queue alive even when an operation fails.
  writeQueue = run.then(
    () => undefined,
    () => undefined
  );

  return run;
}

export function newId(prefix: string): string {
  return `${prefix}_${randomUUID()}`;
}

export function getDataDirectory(): string {
  return DATA_DIR;
}
