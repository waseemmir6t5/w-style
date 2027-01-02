import assert from "node:assert/strict";
import test from "node:test";
import { productSlots, replaceOutfitSelection } from "./outfit-slots";

test("maps catalog categories and product titles to outfit slots", () => {
  assert.deepEqual(productSlots({ category_slug: "shirts", title: "Linen shirt" }), ["top"]);
  assert.deepEqual(productSlots({ category_slug: "trousers", title: "Straight fit" }), ["bottom"]);
  assert.deepEqual(productSlots({ category_slug: "jackets", title: "Bomber jacket" }), ["jacket"]);
  assert.deepEqual(productSlots({ category_slug: "shoes", title: "Leather sneaker" }), ["shoes"]);
  assert.deepEqual(productSlots({ category_slug: "accessories", title: "Everyday cap" }), ["headwear"]);
  assert.deepEqual(productSlots({ category_slug: "accessories", title: "Leather watch" }), ["accessory"]);
  assert.deepEqual(productSlots({ category_slug: "suits", title: "Two-piece suit" }), ["top", "bottom"]);
});

test("replacing a slot keeps independent pieces and a set replaces top and bottom", () => {
  const shirt = { product: { category_slug: "shirts", title: "Oxford shirt" }, id: "shirt" };
  const trousers = { product: { category_slug: "trousers", title: "Chinos" }, id: "trousers" };
  const shoes = { product: { category_slug: "shoes", title: "Sneakers" }, id: "shoes" };
  const nextShirt = { product: { category_slug: "t-shirts", title: "Crew tee" }, id: "next-shirt" };
  const suit = { product: { category_slug: "suits", title: "Suit set" }, id: "suit" };

  assert.deepEqual(
    replaceOutfitSelection([shirt, trousers, shoes], nextShirt),
    [trousers, shoes, nextShirt]
  );
  assert.deepEqual(replaceOutfitSelection([shirt, trousers, shoes], suit), [shoes, suit]);
});
