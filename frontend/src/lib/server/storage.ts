import fs from "node:fs/promises";
import path from "node:path";

// Temporary local types based on Section 6 of Context.md.
// Replace with imports from @/lib/contracts once Person 1 publishes it.
export type DataSource = "live" | "sim";

export interface StoredReading {
  batchId: string;
  deviceId: string;
  seq: number;
  T: number;
  RH: number | null;
  dhtT: number | null;
  ts: number;
  source: DataSource;
}

export interface StoredWeight {
  batchId: string;
  grams: number;
  demoInput: boolean;
  ts: number;
}

export interface StoredAnchor {
  batchId: string;
  grams: number;
  moisture: number;
  ts: number;
}

export interface StoredBatch {
  id: string;
  source: DataSource;
  startedAt: number;
  readings: StoredReading[];
  weights: StoredWeight[];
  anchor: StoredAnchor | null;
}

interface DataStore {
  batches: StoredBatch[];
}

const DATA_DIR =
  path.basename(process.cwd()) === "frontend"
    ? path.join(process.cwd(), "data")
    : path.join(process.cwd(), "frontend", "data");

const STORE_FILE = path.join(DATA_DIR, "batches.json");

// Serialize writes so two concurrent requests cannot overwrite each other's updates.
let writeQueue: Promise<void> = Promise.resolve();

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readStoreUnsafe(): Promise<DataStore> {
  try {
    const raw = await fs.readFile(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<DataStore>;
    if (!parsed || !Array.isArray(parsed.batches)) {
      return { batches: [] };
    }
    return { batches: parsed.batches };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { batches: [] };
    }
    throw error;
  }
}

async function writeStoreUnsafe(store: DataStore): Promise<void> {
  await ensureDataDir();
  const tempFile = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(store, null, 2), "utf8");
  await fs.rename(tempFile, STORE_FILE);
}

function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(task);
  // Keep the queue alive even if one operation throws.
  writeQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

export class StorageError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function listBatches(): Promise<StoredBatch[]> {
  const store = await readStoreUnsafe();
  return store.batches;
}

export async function getBatchById(batchId: string): Promise<StoredBatch | null> {
  const store = await readStoreUnsafe();
  return store.batches.find((batch) => batch.id === batchId) ?? null;
}

export async function createBatch(input: {
  id: string;
  source: DataSource;
  startedAt: number;
}): Promise<StoredBatch> {
  return enqueueWrite(async () => {
    const store = await readStoreUnsafe();
    const existing = store.batches.find((batch) => batch.id === input.id);
    if (existing) {
      throw new StorageError(409, `Batch "${input.id}" already exists`);
    }

    const created: StoredBatch = {
      id: input.id,
      source: input.source,
      startedAt: input.startedAt,
      readings: [],
      weights: [],
      anchor: null,
    };

    store.batches.push(created);
    await writeStoreUnsafe(store);
    return created;
  });
}

export async function appendLiveReading(reading: StoredReading): Promise<StoredReading> {
  return enqueueWrite(async () => {
    const store = await readStoreUnsafe();
    const batch = store.batches.find((item) => item.id === reading.batchId);
    if (!batch) {
      throw new StorageError(404, `Batch "${reading.batchId}" not found`);
    }
    if (batch.source !== "live") {
      throw new StorageError(409, `Batch "${reading.batchId}" is not a live batch`);
    }

    const isDuplicate = batch.readings.some(
      (existing) => existing.deviceId === reading.deviceId && existing.seq === reading.seq
    );
    if (isDuplicate) {
      throw new StorageError(
        409,
        `Duplicate reading for device "${reading.deviceId}" seq ${reading.seq}`
      );
    }

    batch.readings.push(reading);
    await writeStoreUnsafe(store);
    return reading;
  });
}

export async function appendWeight(weight: StoredWeight): Promise<StoredWeight> {
  return enqueueWrite(async () => {
    const store = await readStoreUnsafe();
    const batch = store.batches.find((item) => item.id === weight.batchId);
    if (!batch) {
      throw new StorageError(404, `Batch "${weight.batchId}" not found`);
    }

    batch.weights.push(weight);
    await writeStoreUnsafe(store);
    return weight;
  });
}

export async function setAnchor(anchor: StoredAnchor): Promise<StoredAnchor> {
  return enqueueWrite(async () => {
    const store = await readStoreUnsafe();
    const batch = store.batches.find((item) => item.id === anchor.batchId);
    if (!batch) {
      throw new StorageError(404, `Batch "${anchor.batchId}" not found`);
    }

    batch.anchor = anchor;
    await writeStoreUnsafe(store);
    return anchor;
  });
}
