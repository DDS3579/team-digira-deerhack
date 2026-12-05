import type { WeightRecord } from "@/lib/contracts/index";

export function sortWeightsByTime(
  weights: readonly WeightRecord[],
): WeightRecord[] {
  return [...weights].sort((a, b) => a.ts - b.ts);
}

/**
 * Calculate measured weight remaining percentage.
 * Returns null if either weight is missing, non-finite, or <= 0.
 */
export function calculateWeightRemaining(
  initialWeight: number | null | undefined,
  currentWeight: number | null | undefined,
): number | null {
  if (
    initialWeight === null ||
    initialWeight === undefined ||
    currentWeight === null ||
    currentWeight === undefined
  ) {
    return null;
  }
  if (
    !Number.isFinite(initialWeight) ||
    !Number.isFinite(currentWeight) ||
    initialWeight <= 0 ||
    currentWeight <= 0
  ) {
    return null;
  }
  return (currentWeight / initialWeight) * 100;
}

export interface ComparableWeightSummary {
  sampleId: string | null;
  initialWeightGrams: number | null;
  latestWeightGrams: number | null;
  weightRemainingPercent: number | null;
  comparableRecords: WeightRecord[];
  hasMismatchedSamples: boolean;
}

/**
 * Filter valid positive weight records to a single comparable sampleId
 * (defaults to the earliest valid weight's sampleId if not specified).
 */
export function summarizeComparableWeights(
  weights: readonly WeightRecord[],
  targetSampleId?: string,
): ComparableWeightSummary {
  const ordered = sortWeightsByTime(weights).filter(
    (w) => Number.isFinite(w.grams) && w.grams > 0 && w.sampleId.trim().length > 0,
  );

  if (ordered.length === 0) {
    return {
      sampleId: null,
      initialWeightGrams: null,
      latestWeightGrams: null,
      weightRemainingPercent: null,
      comparableRecords: [],
      hasMismatchedSamples: false,
    };
  }

  const sampleId = targetSampleId ?? ordered[0].sampleId;
  const comparableRecords = ordered.filter((w) => w.sampleId === sampleId);
  const hasMismatchedSamples = ordered.some((w) => w.sampleId !== sampleId);

  if (comparableRecords.length === 0) {
    return {
      sampleId,
      initialWeightGrams: null,
      latestWeightGrams: null,
      weightRemainingPercent: null,
      comparableRecords: [],
      hasMismatchedSamples,
    };
  }

  const initialWeightGrams = comparableRecords[0].grams;
  const latestWeightGrams = comparableRecords[comparableRecords.length - 1].grams;

  return {
    sampleId,
    initialWeightGrams,
    latestWeightGrams,
    weightRemainingPercent: calculateWeightRemaining(
      initialWeightGrams,
      latestWeightGrams,
    ),
    comparableRecords,
    hasMismatchedSamples,
  };
}
