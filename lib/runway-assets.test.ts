import assert from "node:assert/strict";
import test from "node:test";
import {
  getGlbAnimationNames,
  isValidRunwayPreviewImage,
  isValidGlb,
  MAX_RUNWAY_PREVIEW_IMAGE_SIZE,
  parseRunwayMeasurementData,
} from "./runway-assets";

function createGlb(document: unknown) {
  const json = Buffer.from(JSON.stringify(document));
  const paddedJsonLength = Math.ceil(json.length / 4) * 4;
  const valid = Buffer.alloc(20 + paddedJsonLength, 0x20);
  valid.write("glTF", 0, "ascii");
  valid.writeUInt32LE(2, 4);
  valid.writeUInt32LE(valid.length, 8);
  valid.writeUInt32LE(paddedJsonLength, 12);
  valid.writeUInt32LE(0x4e4f534a, 16);
  json.copy(valid, 20);
  return valid;
}

test("validates GLB 2 structure and rejects external asset references", () => {
  const valid = createGlb({ asset: { version: "2.0" } });
  const embeddedData = createGlb({
    asset: { version: "2.0" },
    images: [{ uri: "data:image/png;base64,AA==" }],
  });
  const externalAsset = createGlb({
    asset: { version: "2.0" },
    buffers: [{ uri: "https://example.test/asset.bin" }],
  });

  const invalidLength = Buffer.from(valid);
  invalidLength.writeUInt32LE(valid.length + 1, 8);

  assert.equal(isValidGlb(valid), true);
  assert.equal(isValidGlb(embeddedData), true);
  assert.equal(isValidGlb(externalAsset), false);
  assert.equal(isValidGlb(invalidLength), false);
  assert.equal(isValidGlb(Buffer.from("not-a-glb")), false);
});

test("reads GLB animation names and validates measurement objects", () => {
  const animated = createGlb({
    asset: { version: "2.0" },
    animations: [{ name: "Idle breathing" }, {}],
  });
  assert.deepEqual(getGlbAnimationNames(animated), ["Idle breathing", "Animation 2"]);
  assert.deepEqual(parseRunwayMeasurementData({ chest_cm: 96, unit: "cm" }), {
    chest_cm: 96,
    unit: "cm",
  });
  assert.equal(parseRunwayMeasurementData({ chest_cm: -1 }), null);
  assert.equal(parseRunwayMeasurementData([]), null);
});

test("accepts only small JPEG, PNG, or WebP preview images", () => {
  assert.equal(isValidRunwayPreviewImage("image/webp", 32), true);
  assert.equal(isValidRunwayPreviewImage("image/svg+xml", 32), false);
  assert.equal(isValidRunwayPreviewImage("image/png", 0), false);
  assert.equal(isValidRunwayPreviewImage("image/jpeg", MAX_RUNWAY_PREVIEW_IMAGE_SIZE + 1), false);
});
