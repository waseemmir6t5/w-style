export type OutfitSlot = "headwear" | "top" | "bottom" | "jacket" | "shoes" | "accessory";

export interface ProductSlotSource {
  category_slug?: string | null;
  title: string;
}

export function productSlots(product: ProductSlotSource): OutfitSlot[] {
  const value = `${product.category_slug ?? ""} ${product.title}`.toLowerCase();
  if (/suit|co-?ord|matching set/.test(value)) return ["top", "bottom"];
  if (/cap|hat|beanie|headwear/.test(value)) return ["headwear"];
  if (/shoe|sneaker|footwear/.test(value)) return ["shoes"];
  if (/bag|backpack|handbag|watch|accessor/.test(value)) return ["accessory"];
  if (/jacket|coat|outerwear|blazer|overshirt/.test(value)) return ["jacket"];
  if (/pant|trouser|jean|shalwar/.test(value)) return ["bottom"];
  return ["top"];
}

export function replaceOutfitSelection<T extends { product: ProductSlotSource }>(
  items: T[],
  candidate: T
): T[] {
  const slots = productSlots(candidate.product);
  return [
    ...items.filter((item) => !productSlots(item.product).some((slot) => slots.includes(slot))),
    candidate,
  ];
}
