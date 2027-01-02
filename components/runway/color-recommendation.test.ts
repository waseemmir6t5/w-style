import assert from "node:assert/strict";
import test from "node:test";
import { colorPairingTip } from "./color-recommendation";

test("gives a starting suggestion and waits for another selected color", () => {
  assert.match(colorPairingTip([]), /Choose a product/);
  assert.match(colorPairingTip([{ color: "Navy", colorHex: "#000080" }]), /starting shade/);
});

test("suggests tonal, complementary, and neutral pairings from selected swatches", () => {
  assert.match(colorPairingTip([
    { color: "Blue", colorHex: "#2255cc" },
    { color: "Navy", colorHex: "#334499" },
  ]), /tonal pairing/);

  assert.match(colorPairingTip([
    { color: "Blue", colorHex: "#2255cc" },
    { color: "Orange", colorHex: "#cc7722" },
  ]), /complementary contrast/);

  assert.match(colorPairingTip([
    { color: "Blue", colorHex: "#2255cc" },
    { color: "White", colorHex: "#ffffff" },
  ]), /versatile neutral/);
});
