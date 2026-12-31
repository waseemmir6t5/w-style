"use client";
import CrudManager, { Field, Item } from "@/components/admin-manage/CrudManager";

const fields: Field[] = [
  { key: "name", label: "Product name", required: true },
  { key: "category", label: "Category", type: "select", options: ["Kurta", "Shalwar Kameez", "Waistcoat", "Shirts"], required: true },
  { key: "price", label: "Price (PKR)", type: "number", required: true },
  { key: "stock", label: "Stock", type: "number", required: true },
  { key: "size", label: "Sizes (S, M, L)" },
  { key: "color", label: "Colors" },
  { key: "description", label: "Description", type: "textarea" },
];

const seed: Item[] = [
  { id: "demo-1", archived: false, images: [], values: { name: "Demo White Kurta", category: "Kurta", price: "3500", stock: "10" } },
];

export default function Page() {
  return <CrudManager title="Manage Products" storageKey="ws_preview_products" fields={fields} seed={seed} />;
}
