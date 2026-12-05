import { z } from "zod";
import type { BatchEventType } from "@/lib/contracts/index";

/**
 * Identifiers appear in URLs and JSON keys, so keep them filename/URL friendly.
 * This also blocks path traversal through user-supplied batch/device ids.
 */
const idSchema = z
  .string()
  .trim()
  .min(1, "Identifier is required")
  .max(64, "Identifier is too long")
  .regex(/^[A-Za-z0-9_-]+$/, "Identifier must use only letters, numbers, hyphens, or underscores");

const actorSchema = z.string().trim().min(1, "Actor is required").max(80, "Actor is too long");
const noteSchema = z.string().trim().min(1, "Note cannot be empty").max(2000, "Note is too long");

const optionalText = (max: number) => z.string().trim().max(max).optional();

/**
 * POST /api/readings
 * Server-controlled fields (ts, receivedAt, source, valid) are never accepted.
 * DS18B20 sentinels are rejected here because the firmware should already have
 * suppressed them; if one arrives it means a sensor fault, not 85 °C air.
 */
export const readingPayloadSchema = z
  .object({
    batchId: idSchema,
    deviceId: idSchema,
    seq: z.number().int().min(0, "Sequence must be non-negative"),
    T: z.number().min(-55, "Temperature below DS18B20 range").max(125, "Temperature above DS18B20 range"),
    RH: z.number().min(0, "Humidity cannot be negative").max(100, "Humidity cannot exceed 100%").nullable(),
    dhtT: z.number().min(-40, "DHT22 temperature below range").max(80, "DHT22 temperature above range").nullable(),
  })
  .superRefine((value, ctx) => {
    if (value.T === -127 || value.T === 85) {
      ctx.addIssue({
        code: "custom",
        path: ["T"],
        message:
          value.T === -127
            ? "DS18B20 -127 °C sentinel indicates a disconnected or unreadable probe"
            : "DS18B20 85 °C is the power-on sentinel and cannot be distinguished from a reading",
      });
    }
  });

/**
 * POST /api/weights
 * `sampleId` is required so the domain engine can decide whether weight
 * entries refer to the same representative sample.
 */
export const weightPayloadSchema = z.object({
  batchId: idSchema,
  grams: z.number().positive("Weight must be greater than 0 g").max(1_000_000, "Weight is implausibly large"),
  sampleId: z
    .string()
    .trim()
    .min(1, "sampleId is required")
    .max(64, "sampleId is too long")
    .regex(/^[A-Za-z0-9_-]+$/, "sampleId must use only letters, numbers, hyphens, or underscores"),
  sampleLabel: optionalText(120),
  demoInput: z.boolean().default(false),
  source: z.enum(["manual_entry", "scale"]).default("manual_entry"),
});

/**
 * POST /api/anchor
 * `moistureFraction` is a fraction (0.80 = 80%). The legacy `moisture` field is
 * accepted as an alias because the existing dashboard form sends both.
 */
export const anchorPayloadSchema = z
  .object({
    batchId: idSchema,
    grams: z.number().positive("Sample weight must be greater than 0 g").max(1_000_000, "Weight is implausibly large"),
    sampleId: z
      .string()
      .trim()
      .min(1, "sampleId is required")
      .max(64, "sampleId is too long")
      .regex(/^[A-Za-z0-9_-]+$/, "sampleId must use only letters, numbers, hyphens, or underscores"),
    moistureFraction: z.number().min(0, "Moisture must be at least 0").lt(1, "Moisture must be below 1.0").optional(),
    moisture: z.number().min(0, "Moisture must be at least 0").lt(1, "Moisture must be below 1.0").optional(),
    meterLabel: optionalText(120),
    methodNote: optionalText(500),
  })
  .superRefine((value, ctx) => {
    if (value.moistureFraction === undefined && value.moisture === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["moistureFraction"],
        message: "moistureFraction (0..1) is required",
      });
    }
    if (
      value.moistureFraction !== undefined &&
      value.moisture !== undefined &&
      value.moistureFraction !== value.moisture
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["moistureFraction"],
        message: "moistureFraction and legacy moisture disagree",
      });
    }
  });

export const createBatchPayloadSchema = z.object({
  id: idSchema.optional(),
  source: z.enum(["live", "sim"]).default("live"),
  startImmediately: z.boolean().default(false),
  originDistrict: optionalText(120),
  cooperativeName: optionalText(160),
  producerRef: optionalText(120),
  dryerId: optionalText(80),
  processProfileId: optionalText(80),
  operatorLabel: optionalText(80),
  notes: optionalText(2000),
  parentBatchIds: z.array(idSchema).max(20).optional(),
});

export const updateBatchPayloadSchema = z
  .object({
    status: z.enum(["draft", "active", "completed"]).optional(),
    originDistrict: optionalText(120),
    cooperativeName: optionalText(160),
    producerRef: optionalText(120),
    dryerId: optionalText(80),
    processProfileId: optionalText(80),
    operatorLabel: optionalText(80),
    notes: optionalText(2000),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided",
  });

/**
 * Event types the operator API may append. Lifecycle events (created/started/
 * completed) are written by the batch service only so the history cannot be
 * forged through this route.
 */
export const OPERATOR_EVENT_TYPES = [
  "operator_note",
  "inspection_recorded",
  "alert_created",
  "alert_acknowledged",
  "operator_action_recorded",
  "lab_evidence_recorded",
  "lot_split",
  "lot_merged",
  "profile_assigned",
] as const;

export const batchEventPayloadSchema = z.object({
  type: z.enum(OPERATOR_EVENT_TYPES),
  actor: actorSchema,
  payload: z.record(z.string(), z.unknown()).default({}),
  correctionOfEventId: z.string().trim().max(80).optional(),
});

export const copilotRunPayloadSchema = z.object({
  batchId: idSchema,
});

export const acknowledgeRecommendationPayloadSchema = z.object({
  actor: actorSchema,
  actionNote: noteSchema,
  status: z.enum(["acknowledged", "dismissed"]).default("acknowledged"),
});

export const inspectionPayloadSchema = z.object({
  batchId: idSchema,
  actor: actorSchema,
  sampleId: z.string().trim().min(1, "sampleId is required").max(64),
  observations: z.array(z.string().trim().min(1).max(500)).min(1, "At least one observation is required").max(20),
  defectsObserved: z.array(z.string().trim().min(1).max(200)).max(20).optional(),
  extraneousMatterPct: z.number().min(0).max(100).optional(),
});

export const labEvidencePayloadSchema = z.object({
  batchId: idSchema,
  labName: z.string().trim().min(1, "labName is required").max(160),
  reportReference: z.string().trim().min(1, "reportReference is required").max(160),
  tests: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Test name is required").max(160),
        value: z.union([z.number(), z.string().trim().max(200)]).optional(),
        unit: z.string().trim().max(40).optional(),
        resultLabel: z.string().trim().max(120).optional(),
      })
    )
    .max(50)
    .default([]),
  documentName: optionalText(200),
});

export const simPayloadSchema = z.object({
  batchId: idSchema.optional(),
  profileId: optionalText(80),
});

export type ReadingPayload = z.infer<typeof readingPayloadSchema>;
export type WeightPayload = z.infer<typeof weightPayloadSchema>;
export type AnchorPayload = z.infer<typeof anchorPayloadSchema>;
export type CreateBatchPayload = z.infer<typeof createBatchPayloadSchema>;
export type UpdateBatchPayload = z.infer<typeof updateBatchPayloadSchema>;
export type BatchEventPayload = z.infer<typeof batchEventPayloadSchema>;
export type InspectionPayload = z.infer<typeof inspectionPayloadSchema>;
export type LabEvidencePayload = z.infer<typeof labEvidencePayloadSchema>;
export type SimPayload = z.infer<typeof simPayloadSchema>;

/** Narrow a validated operator event type to the contract union. */
export function toEventType(value: (typeof OPERATOR_EVENT_TYPES)[number]): BatchEventType {
  return value;
}
