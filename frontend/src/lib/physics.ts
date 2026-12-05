import type {
  AlertEvent,
  AnchorEntry,
  BandDurations,
  BandStatus,
  BatchMetrics,
  DataGap,
  MoistureEstimate,
  SensorReading,
  TemperatureBand,
  WeightEntry,
} from "./contracts";

export const LOW_BAND_MAX_C = 45;
export const MAIN_BAND_MAX_C = 55;
export const FINAL_BAND_MAX_C = 65;

export const MAX_READING_GAP_MS = 60_000; // 1 minute
export const ALERT_CONSECUTIVE_COUNT = 3;
export const TARGET_MOISTURE_FRACTION = 0.11;
export const ASSUMED_INITIAL_MOISTURE_MIN = 0.75;
export const ASSUMED_INITIAL_MOISTURE_MAX = 0.85;

/**
 * Classify a DS18B20 temperature (°C) into one of the four proposed bands.
 * - Low: T < 45
 * - Main: 45 <= T <= 55
 * - Final: 55 < T <= 65
 * - Over: T > 65
 */
export function classifyTemperatureBand(tempC: number): TemperatureBand {
  if (tempC < LOW_BAND_MAX_C) {
    return "low";
  }
  if (tempC <= MAIN_BAND_MAX_C) {
    return "main";
  }
  if (tempC <= FINAL_BAND_MAX_C) {
    return "final";
  }
  return "over";
}

export function getBandStatus(band: TemperatureBand): BandStatus {
  if (band === "main") {
    return "green";
  }
  if (band === "over") {
    return "red";
  }
  return "amber";
}

/**
 * Return readings sorted by ascending timestamp without mutating the input array.
 */
export function sortReadingsByTime(readings: readonly SensorReading[]): SensorReading[] {
  return [...readings].sort((a, b) => a.ts - b.ts);
}

/**
 * Return weight entries sorted by ascending timestamp without mutating the input array.
 */
export function sortWeightsByTime(weights: readonly WeightEntry[]): WeightEntry[] {
  return [...weights].sort((a, b) => a.ts - b.ts);
}

/**
 * Integrate each reading's duration until the next reading.
 * Any gap strictly greater than 1 minute is recorded as a data gap and
 * excluded from temperature-band durations.
 */
export function calculateBandDurationsAndGaps(
  readings: readonly SensorReading[],
): { durations: BandDurations; gaps: DataGap[] } {
  const ordered = sortReadingsByTime(readings);

  let lowMs = 0;
  let mainMs = 0;
  let finalMs = 0;
  let overMs = 0;
  let gapMs = 0;
  let maxTempC: number | null = null;
  const gaps: DataGap[] = [];

  for (let i = 0; i < ordered.length; i++) {
    const current = ordered[i];
    if (Number.isFinite(current.T)) {
      if (maxTempC === null || current.T > maxTempC) {
        maxTempC = current.T;
      }
    }

    if (i === ordered.length - 1) {
      continue;
    }

    const next = ordered[i + 1];
    const dtMs = next.ts - current.ts;
    if (dtMs <= 0) {
      continue;
    }

    // A gap longer than 1 minute means we cannot pretend the kiln stayed at the previous temperature.
    if (dtMs > MAX_READING_GAP_MS) {
      gapMs += dtMs;
      gaps.push({
        startTs: current.ts,
        endTs: next.ts,
        durationMinutes: dtMs / 60_000,
      });
      continue;
    }

    const band = classifyTemperatureBand(current.T);
    if (band === "low") {
      lowMs += dtMs;
    } else if (band === "main") {
      mainMs += dtMs;
    } else if (band === "final") {
      finalMs += dtMs;
    } else {
      overMs += dtMs;
    }
  }

  return {
    durations: {
      lowMinutes: lowMs / 60_000,
      mainMinutes: mainMs / 60_000,
      finalMinutes: finalMs / 60_000,
      overMinutes: overMs / 60_000,
      gapMinutes: gapMs / 60_000,
      maxTempC,
    },
    gaps,
  };
}

function formatAlertMessage(band: TemperatureBand, tempC: number): string {
  const rounded = tempC.toFixed(1);
  if (band === "over") {
    return `Over-temperature alert: 3 consecutive readings above 65°C (latest ${rounded}°C).`;
  }
  if (band === "final") {
    return `Entered Final drying band (55–65°C) for 3 consecutive readings (${rounded}°C).`;
  }
  if (band === "main") {
    return `Entered Main drying band (45–55°C) for 3 consecutive readings (${rounded}°C).`;
  }
  return `Dropped into Low band (<45°C) after warming (${rounded}°C).`;
}

/**
 * Derive band-change alert events using 3 consecutive readings in a new band.
 * Low-band events are ignored until the kiln has warmed past 45°C.
 */
export function deriveAlertEvents(readings: readonly SensorReading[]): AlertEvent[] {
  const ordered = sortReadingsByTime(readings);
  const alerts: AlertEvent[] = [];

  let hasWarmedPast45 = false;
  let confirmedBand: TemperatureBand | null = null;
  let candidateBand: TemperatureBand | null = null;
  let consecutiveCount = 0;

  for (let i = 0; i < ordered.length; i++) {
    const reading = ordered[i];
    const band = classifyTemperatureBand(reading.T);

    if (reading.T >= LOW_BAND_MAX_C) {
      hasWarmedPast45 = true;
    }

    if (band === confirmedBand) {
      candidateBand = null;
      consecutiveCount = 0;
      continue;
    }

    if (band === "low" && !hasWarmedPast45) {
      candidateBand = null;
      consecutiveCount = 0;
      continue;
    }

    if (band === candidateBand) {
      consecutiveCount += 1;
    } else {
      candidateBand = band;
      consecutiveCount = 1;
    }

    if (consecutiveCount >= ALERT_CONSECUTIVE_COUNT) {
      alerts.push({
        ts: reading.ts,
        seq: reading.seq,
        band,
        previousBand: confirmedBand,
        temperatureC: reading.T,
        message: formatAlertMessage(band, reading.T),
      });
      confirmedBand = band;
      candidateBand = null;
      consecutiveCount = 0;
    }
  }

  return alerts;
}

/**
 * Calculate measured weight remaining percentage from recorded weights.
 */
export function calculateWeightRemainingPercent(
  initialWeightGrams: number | null,
  currentWeightGrams: number | null,
): number | null {
  if (
    initialWeightGrams === null ||
    currentWeightGrams === null ||
    initialWeightGrams <= 0 ||
    currentWeightGrams < 0
  ) {
    return null;
  }

  return (currentWeightGrams / initialWeightGrams) * 100;
}

/**
 * Calculate moisture estimate using a handheld meter anchor when present,
 * or the clearly labelled 75–85% assumed starting moisture range otherwise.
 */
export function calculateMoistureEstimate(
  initialWeightGrams: number | null,
  currentWeightGrams: number | null,
  anchor: AnchorEntry | null,
): MoistureEstimate {
  if (anchor !== null) {
    if (
      !Number.isFinite(anchor.grams) ||
      anchor.grams <= 0 ||
      !Number.isFinite(anchor.moisture) ||
      anchor.moisture < 0 ||
      anchor.moisture >= 1
    ) {
      return {
        kind: "invalid",
        reason: "Anchor weight must be positive and moisture must be a fraction between 0 and 1.",
      };
    }

    const dryMassGrams = anchor.grams * (1 - anchor.moisture);
    if (dryMassGrams <= 0) {
      return {
        kind: "invalid",
        reason: "Derived dry mass is not positive.",
      };
    }

    const targetWeightAt11PercentGrams = dryMassGrams / (1 - TARGET_MOISTURE_FRACTION);

    let currentMoistureFraction: number | null = null;
    if (currentWeightGrams !== null && currentWeightGrams > 0) {
      const calculated = 1 - dryMassGrams / currentWeightGrams;
      if (Number.isFinite(calculated) && calculated >= 0 && calculated <= 1) {
        currentMoistureFraction = calculated;
      }
    }

    return {
      kind: "anchored",
      dryMassGrams,
      currentMoistureFraction,
      targetWeightAt11PercentGrams,
      anchorGrams: anchor.grams,
      anchorMoistureFraction: anchor.moisture,
      anchorTs: anchor.ts,
    };
  }

  if (initialWeightGrams === null || initialWeightGrams <= 0) {
    return {
      kind: "estimated_range",
      assumedInitialMoistureMin: ASSUMED_INITIAL_MOISTURE_MIN,
      assumedInitialMoistureMax: ASSUMED_INITIAL_MOISTURE_MAX,
      estimatedDryMassMinGrams: null,
      estimatedDryMassMaxGrams: null,
      estimatedMoistureMinFraction: null,
      estimatedMoistureMaxFraction: null,
      targetWeightAt11PercentMinGrams: null,
      targetWeightAt11PercentMaxGrams: null,
      label: "ESTIMATED — NO METER ANCHOR",
    };
  }

  // Higher initial moisture (85%) means smaller dry mass; lower initial moisture (75%) means larger dry mass.
  const estimatedDryMassMinGrams = initialWeightGrams * (1 - ASSUMED_INITIAL_MOISTURE_MAX);
  const estimatedDryMassMaxGrams = initialWeightGrams * (1 - ASSUMED_INITIAL_MOISTURE_MIN);

  const targetWeightAt11PercentMinGrams =
    estimatedDryMassMinGrams / (1 - TARGET_MOISTURE_FRACTION);
  const targetWeightAt11PercentMaxGrams =
    estimatedDryMassMaxGrams / (1 - TARGET_MOISTURE_FRACTION);

  let estimatedMoistureMinFraction: number | null = null;
  let estimatedMoistureMaxFraction: number | null = null;

  if (currentWeightGrams !== null && currentWeightGrams > 0) {
    const minMoisture = 1 - estimatedDryMassMaxGrams / currentWeightGrams;
    const maxMoisture = 1 - estimatedDryMassMinGrams / currentWeightGrams;

    if (
      Number.isFinite(minMoisture) &&
      Number.isFinite(maxMoisture) &&
      minMoisture >= 0 &&
      maxMoisture <= 1
    ) {
      estimatedMoistureMinFraction = minMoisture;
      estimatedMoistureMaxFraction = maxMoisture;
    }
  }

  return {
    kind: "estimated_range",
    assumedInitialMoistureMin: ASSUMED_INITIAL_MOISTURE_MIN,
    assumedInitialMoistureMax: ASSUMED_INITIAL_MOISTURE_MAX,
    estimatedDryMassMinGrams,
    estimatedDryMassMaxGrams,
    estimatedMoistureMinFraction,
    estimatedMoistureMaxFraction,
    targetWeightAt11PercentMinGrams,
    targetWeightAt11PercentMaxGrams,
    label: "ESTIMATED — NO METER ANCHOR",
  };
}

/**
 * Compute all dashboard and batch-card metrics from readings, weights, and optional anchor.
 */
export function computeBatchMetrics(
  readings: readonly SensorReading[],
  weights: readonly WeightEntry[],
  anchor: AnchorEntry | null,
): BatchMetrics {
  const orderedReadings = sortReadingsByTime(readings);
  const orderedWeights = sortWeightsByTime(weights);

  const latestReading =
    orderedReadings.length > 0 ? orderedReadings[orderedReadings.length - 1] : null;
  const currentBand = latestReading ? classifyTemperatureBand(latestReading.T) : null;
  const currentBandStatus = currentBand ? getBandStatus(currentBand) : null;

  const { durations, gaps } = calculateBandDurationsAndGaps(orderedReadings);
  const alerts = deriveAlertEvents(orderedReadings);

  const initialWeightGrams = orderedWeights.length > 0 ? orderedWeights[0].grams : null;
  const latestWeightGrams =
    orderedWeights.length > 0 ? orderedWeights[orderedWeights.length - 1].grams : null;

  const weightRemainingPercent = calculateWeightRemainingPercent(
    initialWeightGrams,
    latestWeightGrams,
  );
  const moistureEstimate = calculateMoistureEstimate(
    initialWeightGrams,
    latestWeightGrams,
    anchor,
  );

  return {
    currentBand,
    currentBandStatus,
    durations,
    gaps,
    alerts,
    initialWeightGrams,
    latestWeightGrams,
    weightRemainingPercent,
    moistureEstimate,
  };
}
