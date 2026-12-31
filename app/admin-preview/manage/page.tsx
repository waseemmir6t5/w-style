"use client";
import { useState } from "react";
import CrudManager, { Field, Item } from "@/components/admin-manage/CrudManager";
import ShippingSettings from "@/components/admin-manage/ShippingSettings";

const demo = (id: string, values: Record<string, string>): Item[] =>
  [{ id, archived: false, images: [], values }];

const status = (options: string[]): Field =>
  ({ key: "status", label: "Status", type: "select", options, required: true });

const sections: { name: string; key: string; fields: Field[]; seed: Item[] }[] = [
  {
    name: "Products", key: "ws_preview_products",
    fields: [
      { key: "name", label: "Product name", required: true },
      { key: "category", label: "Category", type: "select", options: ["Kurta", "Shalwar Kameez", "Waistcoat", "Shirts"], required: true },
      { key: "price", label: "Price (PKR)", type: "number", required: true },
      { key: "stock", label: "Stock", type: "number", required: true },
      { key: "size", label: "Sizes (S, M, L)" },
      { key: "color", label: "Colors" },
      { key: "description", label: "Description", type: "textarea" },
    ],
    seed: demo("demo-1", { name: "Demo White Kurta", category: "Kurta", price: "3500", stock: "10" }),
  },
  {
    name: "Categories", key: "ws_preview_categories",
    fields: [{ key: "name", label: "Category name", required: true }, { key: "slug", label: "Slug", required: true }],
    seed: demo("c1", { name: "Kurta", slug: "kurta" }),
  },
  {
    name: "Banners", key: "ws_preview_banners",
    fields: [
      { key: "name", label: "Heading", required: true },
      { key: "link", label: "Button link" },
      { key: "start", label: "Start date", type: "date" },
      { key: "end", label: "End date", type: "date" },
      status(["Visible", "Hidden"]),
    ],
    seed: demo("b1", { name: "Winter Collection", link: "/products", status: "Visible" }),
  },
  {
    name: "Runway looks", key: "ws_preview_runway",
    fields: [
      { key: "name", label: "Look title", required: true },
      { key: "products", label: "Linked products" },
      status(["Draft", "Published"]),
    ],
    seed: demo("r1", { name: "Eid Look", status: "Draft" }),
  },
  {
    name: "Reviews", key: "ws_preview_reviews",
    fields: [
      { key: "name", label: "Customer name", required: true, locked: true },
      { key: "review", label: "Review", required: true, locked: true },
      status(["Pending", "Approved", "Rejected"]),
      { key: "reply", label: "Admin reply", type: "textarea" },
    ],
    seed: demo("v1", { name: "Demo Customer", review: "Good fabric", status: "Pending" }),
  },
  {
    name: "Promotions", key: "ws_preview_promotions",
    fields: [
      { key: "name", label: "Offer name", required: true },
      { key: "discount", label: "Discount (%)", type: "number", required: true },
      { key: "start", label: "Start date", type: "date" },
      { key: "end", label: "End date", type: "date" },
      status(["Active", "Disabled"]),
    ],
    seed: demo("p1", { name: "Winter Sale", discount: "10", status: "Active" }),
  },
  {
    name: "Coupons", key: "ws_preview_coupons",
    fields: [
      { key: "name", label: "Coupon code", required: true },
      { key: "discount", label: "Discount (%)", type: "number", required: true },
      { key: "minimum", label: "Minimum order (PKR)", type: "number" },
      { key: "limit", label: "Usage limit", type: "number" },
      { key: "end", label: "Expiry date", type: "date" },
      status(["Active", "Disabled"]),
    ],
    seed: demo("k1", { name: "WELCOME10", discount: "10", status: "Active" }),
  },
];

export default function Page() {
  const [tab, setTab] = useState("Products");
  const section = sections.find((s) => s.name === tab);
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <nav className="flex flex-wrap gap-2 p-4">
        {[...sections.map((s) => s.name), "Shipping"].map((name) => (
          <button key={name} onClick={() => setTab(name)}
            className={"rounded-full border px-4 py-2 text-sm " + (tab === name ? "bg-neutral-900 text-white" : "")}>
            {name}
          </button>
        ))}
      </nav>
      {section
        ? <CrudManager key={section.key} title={section.name} storageKey={section.key} fields={section.fields} seed={section.seed} />
        : <ShippingSettings />}
    </div>
  );
}
