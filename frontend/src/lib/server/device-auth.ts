import crypto from "node:crypto";

export interface DeviceAuthResult {
  ok: boolean;
}

/**
 * Verifies the X-Device-Key header against process.env.DEVICE_API_KEY.
 * Fails closed whenever the server secret is missing or unconfigured.
 */
export function verifyDeviceKey(headers: Headers): DeviceAuthResult {
  const expectedKey = process.env.DEVICE_API_KEY?.trim();
  if (!expectedKey) {
    return { ok: false };
  }

  const providedKey = headers.get("x-device-key")?.trim();
  if (!providedKey) {
    return { ok: false };
  }

  const expectedBuf = Buffer.from(expectedKey, "utf8");
  const providedBuf = Buffer.from(providedKey, "utf8");

  if (expectedBuf.length !== providedBuf.length) {
    return { ok: false };
  }

  const matches = crypto.timingSafeEqual(expectedBuf, providedBuf);
  return { ok: matches };
}
