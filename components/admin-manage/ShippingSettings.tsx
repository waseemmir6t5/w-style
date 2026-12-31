"use client";
import { FormEvent, useState, useSyncExternalStore } from "react";

const KEY = "ws_preview_shipping";
function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener("ws-preview-change", cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener("ws-preview-change", cb);
  };
}
function read() {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

export default function ShippingSettings() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const [message, setMessage] = useState("");
  let data = { fee: "250", freeFrom: "6000" };
  try { if (raw) data = JSON.parse(raw); } catch {}

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))));
      window.dispatchEvent(new Event("ws-preview-change"));
      setMessage("Saved");
    } catch { setMessage("Save failed"); }
  }

  return (
    <form key={raw} onSubmit={submit} className="w-full max-w-md space-y-3">
      <h2 className="text-2xl font-semibold">Shipping settings</h2>
      {[["fee", "Delivery fee (PKR)", data.fee], ["freeFrom", "Free shipping from (PKR)", data.freeFrom]].map(([name, label, value]) => (
        <label key={name} className="block text-sm">{label}
          <input name={name} type="number" min={0} required defaultValue={value}
            className="mt-1 w-full rounded border bg-white p-2" />
        </label>
      ))}
      <button className="rounded bg-neutral-900 px-4 py-2 text-sm text-white">Save</button>
      <p role="status" className="text-sm text-green-700">{message}</p>
    </form>
  );
}
