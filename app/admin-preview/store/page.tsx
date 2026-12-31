"use client";
/* eslint-disable @next/next/no-img-element */
import { useState, useSyncExternalStore } from "react";
import { sections } from "@/components/admin-manage/PreviewManage";
import type { Item } from "@/components/admin-manage/CrudManager";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener("ws-preview-change", cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener("ws-preview-change", cb);
  };
}
function useRaw(key: string) {
  return useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(key); } catch { return null; }
  }, () => null);
}
function useList(key: string): Item[] {
  const raw = useRaw(key);
  let list = sections.find((s) => s.key === key)?.seed ?? [];
  try { if (raw) list = JSON.parse(raw); } catch {}
  return list.filter((i) => !i.archived);
}

export default function StorePreview() {
  const today = useSyncExternalStore(subscribe, () => new Date().toLocaleDateString("en-CA"), () => "");
  const inDate = (i: Item) =>
    (!i.values.start || i.values.start <= today) && (!i.values.end || i.values.end >= today);

  const banners = useList("ws_preview_banners").filter((i) => i.values.status === "Visible" && inDate(i));
  const categories = useList("ws_preview_categories");
  const products = useList("ws_preview_products");
  const offers = useList("ws_preview_promotions").filter((i) => i.values.status === "Active" && inDate(i));
  const coupons = useList("ws_preview_coupons").filter((i) => i.values.status === "Active" && inDate(i));
  const looks = useList("ws_preview_runway").filter((i) => i.values.status === "Published");
  const reviews = useList("ws_preview_reviews").filter((i) => i.values.status === "Approved");

  const shippingRaw = useRaw("ws_preview_shipping");
  let shipping = { fee: "250", freeFrom: "6000" };
  try { if (shippingRaw) shipping = JSON.parse(shippingRaw); } catch {}

  const [category, setCategory] = useState("All");
  const active = categories.some((c) => c.values.name === category) ? category : "All";
  const discount = Math.min(100, Math.max(0, ...offers.map((o) => Number(o.values.discount) || 0)));
  const shown = products.filter((p) => active === "All" || p.values.category === active);
  const money = (n: number) => "PKR " + Math.round(n).toLocaleString("en-PK");

  return (
    <main className="mx-auto min-w-0 max-w-6xl space-y-6 p-4">
      <p className="rounded bg-amber-100 p-2 text-sm">Store preview: sample data from this browser only.</p>
      <p className="text-center text-sm">
        Delivery {money(Number(shipping.fee))}, free from {money(Number(shipping.freeFrom))}
        {coupons.map((c) => " | Code " + c.values.name + ": " + c.values.discount + "% off")}
      </p>

      {banners.map((b) => (
        <section key={b.id} className="relative overflow-hidden rounded-lg bg-neutral-900 text-white">
          {b.images[0] && <img src={b.images[0]} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />}
          <h2 className="relative px-4 py-14 text-center text-2xl font-semibold sm:text-4xl">{b.values.name}</h2>
        </section>
      ))}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {["All", ...categories.map((c) => c.values.name)].map((name, n) => (
          <button key={n} onClick={() => setCategory(name)}
            className={"shrink-0 rounded-full border px-4 py-2 text-sm " + (active === name ? "bg-neutral-900 text-white" : "")}>
            {name}
          </button>
        ))}
      </div>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {shown.map((p) => {
          const price = Number(p.values.price) || 0;
          return (
            <li key={p.id} className="min-w-0 space-y-1 rounded-lg border p-2">
              {p.images[0]
                ? <img src={p.images[0]} alt={p.values.name} className="aspect-[3/4] w-full rounded object-cover" />
                : <div className="flex aspect-[3/4] items-center justify-center rounded bg-neutral-100 text-xs">No picture</div>}
              <h3 className="break-words text-sm font-medium">{p.values.name}</h3>
              <p className="text-sm">
                {money(price * (1 - discount / 100))}
                {discount > 0 && <s className="ml-2 text-neutral-500">{money(price)}</s>}
              </p>
              {Number(p.values.stock) <= 0 && <p className="text-xs text-red-700">Out of stock</p>}
            </li>
          );
        })}
      </ul>

      {looks.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold">Runway looks</h2>
          {looks.map((l) => <p key={l.id}>{l.values.name} {l.values.products}</p>)}
        </section>
      )}
      {reviews.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold">Customer reviews</h2>
          {reviews.map((r) => (
            <p key={r.id} className="py-1 text-sm">
              <b>{r.values.name}:</b> {r.values.review}
              {r.values.reply && <span className="block text-neutral-500">Store: {r.values.reply}</span>}
            </p>
          ))}
        </section>
      )}
    </main>
  );
}
