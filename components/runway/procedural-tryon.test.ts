import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { createProceduralTryOnModel } from "./procedural-tryon";

test("builds a rotatable human-shaped demo with supported outfit meshes", () => {
  const model = createProceduralTryOnModel({
    gender: "female",
    bodyProfile: "Large",
    items: [
      { title: "Oxford Shirt", categorySlug: "shirts", size: "L", colorHex: "#173a5e" },
      { title: "Tailored Trousers", categorySlug: "trousers", size: "L", colorHex: "#c5a77b" },
      { title: "Leather Sneakers", categorySlug: "shoes", size: "39", colorHex: "#f4f1ea" },
      { title: "Leather Bag", categorySlug: "bags", size: "One size", colorHex: "#75452e" },
      { title: "Analog Watch", categorySlug: "watches", size: "One size", colorHex: "#282522" },
    ],
  });
  const bounds = new THREE.Box3().setFromObject(model.root);
  const bodyBounds = new THREE.Box3().setFromObject(
    model.root.getObjectByName("procedural-avatar")!
  );
  const bodySize = bodyBounds.getSize(new THREE.Vector3());
  const names: string[] = [];
  model.root.traverse((object) => names.push(object.name));

  assert.ok(bodySize.y > 1.7 && bodySize.y < 2);
  assert.ok(bounds.getSize(new THREE.Vector3()).x > 1.5);
  assert.ok(names.includes("garment-top-Oxford Shirt"));
  assert.ok(names.includes("garment-trouser-upper-Tailored Trousers--1"));
  assert.ok(names.includes("garment-shoe-Leather Sneakers--1"));
  assert.ok(names.includes("garment-bag-Leather Bag"));
  assert.ok(names.includes("garment-watch-Analog Watch"));
  const shirt = model.root.getObjectByName("garment-top-Oxford Shirt") as THREE.Mesh;
  assert.ok((shirt.material as THREE.MeshPhysicalMaterial).color.equals(new THREE.Color("#173a5e")));
  model.update(1.25);
  assert.ok(Number.isFinite(model.root.getObjectByName("procedural-avatar")!.position.y));
});

test("adds both upper and lower mesh layers for a catalog suit item", () => {
  const model = createProceduralTryOnModel({
    gender: "male",
    bodyProfile: "Medium",
    items: [{ title: "Wash and Wear Suit", categorySlug: "suits", size: "M", colorHex: "#36516b" }],
  });
  const names: string[] = [];
  model.root.traverse((object) => names.push(object.name));

  assert.ok(names.includes("garment-top-Wash and Wear Suit"));
  assert.ok(names.includes("garment-trouser-upper-Wash and Wear Suit--1"));
});

test("catalog size labels do not imply a garment-fit change without variant meshes", () => {
  const createShirt = (size: string) => createProceduralTryOnModel({
    gender: "male",
    bodyProfile: "Medium",
    items: [{ title: "Tee", categorySlug: "shirts", size, colorHex: "#1d4ed8" }],
  });
  const small = createShirt("S");
  const large = createShirt("XL");
  const smallTop = small.root.getObjectByName("garment-top-Tee") as THREE.Mesh;
  const largeTop = large.root.getObjectByName("garment-top-Tee") as THREE.Mesh;
  smallTop.geometry.computeBoundingBox();
  largeTop.geometry.computeBoundingBox();
  const smallWidth = smallTop.geometry.boundingBox!.getSize(new THREE.Vector3()).x;
  const largeWidth = largeTop.geometry.boundingBox!.getSize(new THREE.Vector3()).x;

  assert.equal(largeWidth, smallWidth);
  assert.equal(large.height, small.height);
});

test("builds separate male and female 3D model geometry", () => {
  const model = (gender: "male" | "female") => createProceduralTryOnModel({
    gender,
    bodyProfile: "Medium",
    items: [],
  });
  const male = model("male");
  const female = model("female");

  assert.ok(male.root.getObjectByName("avatar-long-hair") === undefined);
  assert.ok(female.root.getObjectByName("avatar-long-hair"));
  assert.ok(male.root.getObjectByName("avatar-body"));
  assert.ok(female.root.getObjectByName("avatar-body"));
});

test("does not display an unsupported accessory as a different product", () => {
  const model = createProceduralTryOnModel({
    gender: "male",
    bodyProfile: "Medium",
    items: [{ title: "Leather Belt", categorySlug: "accessories", size: "One size", colorHex: "#282522" }],
  });

  assert.equal(model.root.getObjectByName("garment-watch-Leather Belt"), undefined);
});
