import type {
  MoistureAnchor,
  MoistureEstimate,
  UnanchoredMoistureEstimate,
} from "@/lib/contracts/index";

export const TARGET_STORAGE_MOISTURE_FRACTION = 0.11;
export const DEFAULT_ASSUMED_INITIAL_MOISTURE_MIN = 0.75;
export const DEFAULT_ASSUMED_INITIAL_MOISTURE_MAX = 0.85;

/**
 * Calculate mass-balance moisture estimate from a handheld meter anchor.
 * Valid ONLY when currentWeight refers to the same representative sampleId,
 * inputs are positive/valid, and the derived moisture is physically plausible (0 <= m < 1).
 */
export function calculateAnchoredMoisture(
  anchor: MoistureAnchor | null | undefined,
  currentWeight: number | null | undefined,
  currentSampleId: string | null | undefined,
): MoistureEstimate {
  if (!anchor) {
    return {
      kind: "unavailable",
      reason: "No handheld moisture-meter anchor recorded.",
      label: "UNAVAILABLE",
    };
  }

  if (
    !Number.isFinite(anchor.grams) ||
    anchor.grams <= 0 ||
    !Number.isFinite(anchor.moistureFraction) ||
    anchor.moistureFraction < 0 ||
    anchor.moistureFraction >= 1
  ) {
    return {
      kind: "unavailable",
      reason: "Moisture anchor has invalid weight or moisture fraction.",
      label: "UNAVAILABLE",
    };
  }

  if (!currentSampleId || anchor.sampleId !== currentSampleId) {
    return {
      kind: "unavailable",
      reason: `Not enough comparable measurements: anchor sample (${anchor.sampleId}) differs from current weight sample (${currentSampleId ?? "none"}).`,
      label: "UNAVAILABLE",
    };
  }

  if (
    currentWeight === null ||
    currentWeight === undefined ||
    !Number.isFinite(currentWeight) ||
    currentWeight <= 0
  ) {
    return {
      kind: "unavailable",
      reason: "Current comparable sample weight is missing or invalid.",
      label: "UNAVAILABLE",
    };
  }

  const dryMassGrams = anchor.grams * (1 - anchor.moistureFraction);
  const derivedMoisture = 1 - dryMassGrams / currentWeight;

  if (!Number.isFinite(derivedMoisture) || derivedMoisture < 0 || derivedMoisture >= 1) {
    return {
      kind: "unavailable",
      reason: `Derived moisture (${(derivedMoisture * 100).toFixed(1)}%) is physically invalid for dry mass ${dryMassGrams.toFixed(1)} g and current weight ${currentWeight.toFixed(1)} g.`,
      label: "UNAVAILABLE",
    };
  }

  const targetWeightAt11PercentGrams =
    dryMassGrams / (1 - TARGET_STORAGE_MOISTURE_FRACTION);

  return {
    kind: "anchored",
    sampleId: anchor.sampleId,
    dryMassGrams,
    currentMoistureFraction: derivedMoisture,
    targetWeightAt11PercentGrams,
    anchorGrams: anchor.grams,
    anchorMoistureFraction: anchor.moistureFraction,
    anchorTs: anchor.ts,
    label: "ESTIMATED",
  };
}

/**
 * Assumption-based moisture range when no handheld meter anchor exists.
 * Requires explicit initial and current comparable weights.
 */
export function calculateUnanchoredMoistureRange(
  initialWeightGrams: number | null,
  currentWeightGrams: number | null,
  assumedMin = DEFAULT_ASSUMED_INITIAL_MOISTURE_MIN,
  assumedMax = DEFAULT_ASSUMED_INITIAL_MOISTURE_MAX,
): UnanchoredMoistureEstimate {
  if (
    initialWeightGrams === null ||
    currentWeightGrams === null ||
    !Number.isFinite(initialWeightGrams) ||
    !Number.isFinite(currentWeightGrams) ||
    initialWeightGrams <= 0 ||
    currentWeightGrams <= 0
  ) {
    return {
      kind: "estimated_range",
      assumedInitialMoistureMin: 0.75,
      assumedInitialMoistureMax: 0.85,
      estimatedDryMassMinGrams: null,
      estimatedDryMassMaxGrams: null,
      estimatedMoistureMinFraction: null,
      estimatedMoistureMaxFraction: null,
      targetWeightAt11PercentMinGrams: null,
      targetWeightAt11PercentMaxGrams: null,
      label: "ESTIMATED — NO METER ANCHOR",
    };
  }

  // Higher initial moisture -> lower dry mass -> lower current moisture at same current weight.
  const dryMassMin = initialWeightGrams * (1 - assumedMax);
  const dryMassMax = initialWeightGrams * (1 - assumedMin);

  const rawMinMoisture = 1 - dryMassMax / currentWeightGrams;
  const rawMaxMoisture = 1 - dryMassMin / currentWeightGrams;

  const validRange =
    Number.isFinite(rawMinMoisture) &&
    Number.isFinite(rawMaxMoisture) &&
    rawMinMoisture >= 0 &&
    rawMaxMoisture < 1;

  return {
    kind: "estimated_range",
    assumedInitialMoistureMin: 0.75,
    assumedInitialMoistureMax: 0.85,
    estimatedDryMassMinGrams: dryMassMin,
    estimatedDryMassMaxGrams: dryMassMax,
    estimatedMoistureMinFraction: validRange ? rawMinMoisture : null,
    estimatedMoistureMaxFraction: validRange ? rawMaxMoisture : null,
    targetWeightAt11PercentMinGrams: dryMassMin / (1 - TARGET_STORAGE_MOISTURE_FRACTION),
    targetWeightAt11PercentMaxGrams: dryMassMax / (1 - TARGET_STORAGE_MOISTURE_FRACTION),
    label: "ESTIMATED — NO METER ANCHOR",
  };
}
