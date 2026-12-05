import { z } from "zod";

// Safe identifier for batches and devices (URL and filename friendly).
const idSchema = z
  .string()
  .trim()
  .min(1, "Identifier is required")
  .max(64, "Identifier is too long")
  .regex(/^[A-Za-z0-9_-]+$/, "Identifier must use only letters, numbers, hyphens, or underscores");

/**
 * Section 6.1: Live sensor reading from ESP32 -> POST /api/readings
 * Server-controlled fields (ts, source) are never accepted from the device.
 */
export const readingPayloadSchema = z.object({
  batchId: idSchema,
  deviceId: idSchema,
  seq: z.number().int().min(0),
  // DS18B20 supported measurement range is -55°C to +125°C.
  T: z.number().finite().min(-55).max(125),
  RH: z.number().finite().min(0).max(100).nullable(),
  dhtT: z.number().finite().nullable(),
});

/**
 * Section 6.2: Weight entry -> POST /api/weights
 */
export const weightPayloadSchema = z.object({
  batchId: idSchema,
  grams: z.number().finite().positive(),
  demoInput: z.boolean().default(false),
});

/**
 * Section 6.3: Moisture-meter anchor -> POST /api/anchor
 * moisture is a fraction from 0 to 1 (e.g. 0.80 for 80%), not a percentage.
 */
export const anchorPayloadSchema = z.object({
  batchId: idSchema,
  grams: z.number().finite().positive(),
  moisture: z.number().finite().min(0).max(1),
});

/**
 * Section 6.4: Create batch -> POST /api/batches
 */
export const createBatchPayloadSchema = z.object({
  id: idSchema,
  source: z.enum(["live", "sim"]).default("live"),
});

/**
 * Section 6.6: Simulation batch creation -> POST /api/sim
 */
export const simPayloadSchema = z
  .object({
    batchId: idSchema.optional(),
  })
  .optional();

export type ReadingPayload = z.infer<typeof readingPayloadSchema>;
export type WeightPayload = z.infer<typeof weightPayloadSchema>;
export type AnchorPayload = z.infer<typeof anchorPayloadSchema>;
export type CreateBatchPayload = z.infer<typeof createBatchPayloadSchema>;
