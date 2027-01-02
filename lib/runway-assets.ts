export const RUNWAY_GENDERS = ["male", "female"] as const;
export const RUNWAY_SIZE_PROFILES = [
  "Baby Small",
  "Small",
  "Medium",
  "Large",
  "XL",
  "XXL",
] as const;
export const RUNWAY_ASSET_KINDS = ["avatar", "animation", "garment", "accessory"] as const;
export const MAX_RUNWAY_PREVIEW_IMAGE_SIZE = 8 * 1024 * 1024;
const RUNWAY_PREVIEW_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export type RunwayGender = (typeof RUNWAY_GENDERS)[number];
export type RunwaySizeProfile = (typeof RUNWAY_SIZE_PROFILES)[number];
export type RunwayAssetKind = (typeof RUNWAY_ASSET_KINDS)[number];
export type RunwayMeasurementData = Record<string, number | string>;

export function isValidRunwayPreviewImage(mimeType: string | undefined, size: number): boolean {
  return (
    Number.isSafeInteger(size) &&
    size > 0 &&
    size <= MAX_RUNWAY_PREVIEW_IMAGE_SIZE &&
    RUNWAY_PREVIEW_IMAGE_TYPES.some((allowedType) => allowedType === mimeType)
  );
}

export function parseRunwayMeasurementData(value: unknown): RunwayMeasurementData | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const entries = Object.entries(value);
  if (entries.length > 40) return null;

  const measurements: RunwayMeasurementData = {};
  for (const [key, measurement] of entries) {
    if (!/^[a-z][a-z0-9_]{0,39}$/i.test(key)) return null;
    if (typeof measurement === "number") {
      if (!Number.isFinite(measurement) || measurement <= 0 || measurement > 1000) return null;
    } else if (typeof measurement === "string") {
      if (!measurement.trim() || measurement.length > 80) return null;
    } else {
      return null;
    }
    measurements[key] = measurement;
  }
  return measurements;
}

export function isValidGlb(buffer: Buffer): boolean {
  if (
    buffer.length < 32 ||
    buffer.toString("ascii", 0, 4) !== "glTF" ||
    buffer.readUInt32LE(4) !== 2 ||
    buffer.readUInt32LE(8) !== buffer.length
  ) {
    return false;
  }

  let offset = 12;
  let jsonChunkSeen = false;
  while (offset < buffer.length) {
    if (offset + 8 > buffer.length) return false;

    const chunkLength = buffer.readUInt32LE(offset);
    const chunkType = buffer.readUInt32LE(offset + 4);
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + chunkLength;
    if (chunkEnd > buffer.length || chunkLength % 4 !== 0) return false;

    if (!jsonChunkSeen) {
      if (chunkType !== 0x4e4f534a) return false;
      try {
        const json = JSON.parse(buffer.toString("utf8", chunkStart, chunkEnd)) as {
          asset?: { version?: unknown };
          buffers?: unknown;
          images?: unknown;
        };
        if (
          json.asset?.version !== "2.0" ||
          hasExternalUris(json.buffers) ||
          hasExternalUris(json.images)
        ) return false;
      } catch {
        return false;
      }
      jsonChunkSeen = true;
    }

    offset = chunkEnd;
  }

  return jsonChunkSeen && offset === buffer.length;
}

function hasExternalUris(entries: unknown): boolean {
  if (entries === undefined) return false;
  if (!Array.isArray(entries)) return true;
  return entries.some((entry: unknown) => {
    if (typeof entry !== "object" || entry === null) return true;
    if (!("uri" in entry)) return false;
    return typeof entry.uri !== "string" || !/^data:/i.test(entry.uri);
  });
}

export function getGlbAnimationNames(buffer: Buffer): string[] {
  if (!isValidGlb(buffer)) return [];
  try {
    const chunkLength = buffer.readUInt32LE(12);
    const document = JSON.parse(buffer.toString("utf8", 20, 20 + chunkLength)) as {
      animations?: unknown;
    };
    if (!Array.isArray(document.animations)) return [];
    return document.animations.map((animation: unknown, index) => {
      if (typeof animation !== "object" || animation === null) return "";
      if (!("name" in animation) || typeof animation.name !== "string" || !animation.name.trim()) {
        return `Animation ${index + 1}`;
      }
      return animation.name.trim();
    }).filter(Boolean);
  } catch {
    return [];
  }
}
