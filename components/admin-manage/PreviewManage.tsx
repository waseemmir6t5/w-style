"use client";
import Link from "next/link";
import { useState } from "react";
import CrudManager, { Field, Item } from "@/components/admin-manage/CrudManager";
import ShippingSettings from "@/components/admin-manage/ShippingSettings";

type Group = "catalog" | "offers" | "reviews" | "runway";

const demo = (id: string, values: Record<string, string>): Item[] =>
  [{ id, archived: false, images: [], values }];
const status = (options: string[]): Field =>
  ({ key: "status", label: "Status", type: "select", options, required: true });

export const sections: { group: Group; name: string; key: string; fields: Field[]; seed: Item[] }[] = [
  { group: "catalog", name: "Products", key: "ws_preview_products",
    fields: [
      { key: "name", label: "Product name", required: true },
      { key: "category", label: "Category", type: "select", options: ["Kurta", "Shalwar Kameez", "Waistcoat", "Shirts"], required: true },
      { key: "price", label: "Price (PKR)", type: "number", required: true },
      { key: "stock", label: "Stock", type: "number", required: true },
      { key: "size", label: "Sizes (S, M, L)" },
      { key: "color", label: "Colors" },
      { key: "description", label: "Description", type: "textarea" },
    ],
    seed: demo("demo-1", { name: "Demo White Kurta", category: "Kurta", price: "3500", stock: "10" }) },
  { group: "catalog", name: "Categories", key: "ws_preview_categories",
    fields: [{ key: "name", label: "Category name", required: true }, { key: "slug", label: "Slug", required: true }],
    seed: demo("c1", { name: "Kurta", slug: "kurta" }) },
  { group: "offers", name: "Promotions", key: "ws_preview_promotions",
    fields: [
      { key: "name", label: "Offer name", required: true },
      { key: "discount", label: "Discount (%)", type: "number", required: true },
      { key: "start", label: "Start date", type: "date" },
      { key: "end", label: "End date", type: "date" },
      status(["Active", "Disabled"]),
    ],
    seed: demo("p1", { name: "Winter Sale", discount: "10", status: "Active" }) },
  { group: "offers", name: "Coupons", key: "ws_preview_coupons",
    fields: [
      { key: "name", label: "Coupon code", required: true },
      { key: "discount", label: "Discount (%)", type: "number", required: true },
      { key: "minimum", label: "Minimum order (PKR)", type: "number" },
      { key: "limit", label: "Usage limit", type: "number" },
      { key: "end", label: "Expiry date", type: "date" },
      status(["Active", "Disabled"]),
    ],
    seed: demo("k1", { name: "WELCOME10", discount: "10", status: "Active" }) },
  { group: "offers", name: "Banners", key: "ws_preview_banners",
    fields: [
      { key: "name", label: "Heading", required: true },
      { key: "link", label: "Button link" },
      { key: "start", label: "Start date", type: "date" },
      { key: "end", label: "End date", type: "date" },
      status(["Visible", "Hidden"]),
    ],
    seed: demo("b1", { name: "Winter Collection", link: "/products", status: "Visible" }) },
  { group: "reviews", name: "Reviews", key: "ws_preview_reviews",
    fields: [
      { key: "name", label: "Customer name", required: true, locked: true },
      { key: "review", label: "Review", required: true, locked: true },
      status(["Pending", "Approved", "Rejected"]),
      { key: "reply", label: "Admin reply", type: "textarea" },
    ],
    seed: demo("v1", { name: "Demo Customer", review: "Good fabric", status: "Pending" }) },
  { group: "runway", name: "Runway looks", key: "ws_preview_runway",
    fields: [
      { key: "name", label: "Look title", required: true },
      { key: "products", label: "Linked products" },
      status(["Draft", "Published"]),
    ],
    seed: demo("r1", { name: "Eid Look", status: "Draft" }) },
];

export default function PreviewManage({ group }: { group: Group }) {
  const list = sections.filter((s) => s.group === group);
  const names = group === "offers" ? [...list.map((s) => s.name), "Shipping"] : list.map((s) => s.name);
  const [tab, setTab] = useState(names[0]);
  const section = list.find((s) => s.name === tab);
  return (
    <div className="min-w-0 space-y-4">
      <Link href="/admin-preview/store" target="_blank" className="inline-block text-sm underline">Open live store preview</Link>
      {names.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {names.map((name) => (
            <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}
              className={"shrink-0 rounded-full border px-4 py-2 text-sm " + (tab === name ? "bg-neutral-900 text-white" : "bg-white")}>
              {name}
            </button>
          ))}
        </div>
      )}
      {section
        ? <CrudManager key={section.key} title={section.name} storageKey={section.key} fields={section.fields} seed={section.seed} />
        : <ShippingSettings />}
    </div>
  );
}
