"use client";

import { useState } from "react";
import { z } from "zod";
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";

const inquirySchema = z.object({
  name: z.string().min(2, "Naam kam az kam 2 letters ka ho"),
  contact: z.string().min(5, "Phone ya email sahi likhein"),
  fabric: z.string().min(1),
});

const COLLECTIONS = [
  {
    id: "shalwar-kameez",
    title: "Wrinkle-Free Shalwar Kameez",
    tag: "Breathable & Non-Static",
    price: "PKR 6,400",
    note: "Tailored drape with crisp collar finish and low-crease weave.",
  },
  {
    id: "down-shoulder",
    title: "Down-Shoulder Overshirts",
    tag: "Modern Silhouette",
    price: "PKR 4,200",
    note: "Relaxed shoulder drop in slate, dusty blue, and charcoal tones.",
  },
  {
    id: "trouser-sets",
    title: "Beige & Noir Co-ords",
    tag: "Everyday Edit",
    price: "PKR 5,100",
    note: "Balanced contrast sets designed for clean tucking and all-day wear.",
  },
];

export default function HomePage() {
  const [selectedFabric, setSelectedFabric] = useState(COLLECTIONS[0].title);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus(null);

    const parsed = inquirySchema.safeParse({
      name,
      contact,
      fabric: selectedFabric,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Input check karein");
      return;
    }

    setStatus(
      `Request noted for ${parsed.data.name} (${parsed.data.fabric}). DB integration pending.`
    );
    setName("");
    setContact("");
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100">
      <header className="border-b border-stone-800/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-amber-400" />
            <span className="text-lg font-semibold tracking-wide">w-style</span>
          </div>
          <nav className="flex items-center gap-6 text-sm text-stone-300">
            <a href="#collections" className="hover:text-white">
              Collections
            </a>
            <a href="#reserve" className="hover:text-white">
              Quick Order
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-16">
        <section className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-6 lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-stone-800 bg-stone-900 px-3.5 py-1 text-xs text-amber-300">
              Lahore &bull; Tailored Menswear Edit
            </p>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              Sharp proportions, zero-fuss fabrics.
            </h1>
            <p className="max-w-xl text-base leading-7 text-stone-300">
              Structured silhouettes built for comfort—from breathable unstitched
              suits to clean contemporary layering.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="#reserve"
                className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-3 text-sm font-medium text-stone-950 hover:bg-amber-300"
              >
                Reserve a Piece <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#collections"
                className="inline-flex items-center rounded-lg border border-stone-700 px-5 py-3 text-sm font-medium text-stone-200 hover:bg-stone-900"
              >
                Explore Edit
              </a>
            </div>
          </div>

          <div className="grid gap-4 rounded-2xl border border-stone-800 bg-stone-900/60 p-6 lg:col-span-5">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 text-amber-400" />
              <div>
                <h2 className="text-sm font-medium">Low-Crease Finish</h2>
                <p className="text-xs text-stone-400">
                  Resists cling, shine, and long-day fatigue.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Truck className="mt-0.5 h-5 w-5 text-amber-400" />
              <div>
                <h2 className="text-sm font-medium">Nationwide Dispatch</h2>
                <p className="text-xs text-stone-400">
                  Packed for safe transit across Pakistan.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="collections" className="mt-20">
          <h2 className="text-2xl font-semibold">Featured Edit</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {COLLECTIONS.map((item) => {
              const active = selectedFabric === item.title;
              return (
                <article
                  key={item.id}
                  className={`flex flex-col justify-between rounded-2xl border p-6 transition ${
                    active
                      ? "border-amber-400/80 bg-stone-900"
                      : "border-stone-800 bg-stone-900/40"
                  }`}
                >
                  <div className="space-y-3">
                    <span className="text-xs text-amber-300">{item.tag}</span>
                    <h3 className="text-lg font-medium">{item.title}</h3>
                    <p className="text-sm text-stone-400">{item.note}</p>
                  </div>
                  <div className="mt-6 flex items-center justify-between pt-4 border-t border-stone-800/80">
                    <span className="text-sm font-semibold">{item.price}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedFabric(item.title)}
                      className="rounded-md bg-stone-800 px-3 py-1.5 text-xs hover:bg-stone-700"
                    >
                      {active ? "Selected" : "Select"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section
          id="reserve"
          className="mt-20 rounded-2xl border border-stone-800 bg-stone-900/50 p-8"
        >
          <h2 className="text-xl font-semibold">Quick Inquiry</h2>
          <p className="mt-1 text-sm text-stone-400">
            Selected: <span className="text-stone-200">{selectedFabric}</span>
          </p>

          <form onSubmit={handleSubmit} className="mt-6 grid gap-4 md:grid-cols-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="rounded-lg border border-stone-700 bg-stone-950 px-4 py-2.5 text-sm outline-none focus:border-amber-400"
            />
            <input
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Phone or email"
              className="rounded-lg border border-stone-700 bg-stone-950 px-4 py-2.5 text-sm outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-medium text-stone-950 hover:bg-amber-300"
            >
              Submit Inquiry
            </button>
          </form>

          {error && <p className="mt-3 text-sm text-rose-400">{error}</p>}
          {status && (
            <p className="mt-3 inline-flex items-center gap-2 text-sm text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              {status}
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
