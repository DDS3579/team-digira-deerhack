import fs from "node:fs/promises";
import path from "node:path";
import { ApiError } from "@/lib/server/errors";
import type { BusinessSettings, BusinessStore } from "@/types/business";

export function defaultBusinessSettings(): BusinessSettings {
  return {
    businessName: "Alaichi Processing & Trade",
    baseCurrency: "NPR",
    defaultTargetMarginPercent: 20,
    manualRatesToBase: {
      NPR: 1,
    },
  };
}

export function emptyBusinessStore(): BusinessStore {
  return {
    version: 1,
    settings: defaultBusinessSettings(),
    records: [],
  };
}

function resolveBusinessDataDir(): string {
  const cwd = process.cwd();
  if (path.basename(cwd) === "frontend") {
    return path.join(cwd, "data", "business");
  }
  return path.join(cwd, "frontend", "data", "business");
}

const DATA_DIR = resolveBusinessDataDir();
const STORE_FILE = path.join(DATA_DIR, "store.json");

let writeQueue: Promise<unknown> = Promise.resolve();

async function readBusinessStoreUnsafe(): Promise<BusinessStore> {
  let raw: string;
  try {
    raw = await fs.readFile(STORE_FILE, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return emptyBusinessStore();
    }
    throw error;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<BusinessStore>;
    const defaults = emptyBusinessStore();
    return {
      version: 1,
      settings: {
        ...defaults.settings,
        ...(parsed.settings && typeof parsed.settings === "object" ? parsed.settings : {}),
      },
      records: Array.isArray(parsed.records) ? parsed.records : [],
    };
  } catch {
    throw new ApiError(
      500,
      "Business data store could not be parsed. Inspect frontend/data/business/store.json before continuing."
    );
  }
}

async function writeBusinessStoreUnsafe(store: BusinessStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${STORE_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(store, null, 2), "utf8");
  await fs.rename(tempFile, STORE_FILE);
}

export async function readBusinessStore(): Promise<BusinessStore> {
  await writeQueue.catch(() => undefined);
  return readBusinessStoreUnsafe();
}

export async function mutateBusinessStore<T>(
  mutator: (store: BusinessStore) => Promise<T> | T
): Promise<T> {
  const next = writeQueue.then(async () => {
    const store = await readBusinessStoreUnsafe();
    const result = await mutator(store);
    await writeBusinessStoreUnsafe(store);
    return result;
  });

  writeQueue = next.catch(() => undefined);
  return next;
}
