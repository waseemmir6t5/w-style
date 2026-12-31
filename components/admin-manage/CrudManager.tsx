"use client";
/* eslint-disable @next/next/no-img-element */
import { FormEvent, useMemo, useState, useSyncExternalStore } from "react";

export type Field = {
  key: string;
  label: string;
  type?: "text" | "number" | "textarea" | "select" | "date";
  options?: string[];
  required?: boolean; locked?: boolean;
};
export type Item = {
  id: string;
  archived: boolean;
  values: Record<string, string>;
  images: string[];
};

const EVENT = "ws-preview-change";
function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}
function read(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

async function shrink(file: File) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

const input = "w-full rounded border border-neutral-300 bg-white p-2 text-neutral-900";
const btn = "rounded border border-neutral-300 px-3 py-2 text-sm";

export default function CrudManager({ title, storageKey, fields, seed }: {
  title: string; storageKey: string; fields: Field[]; seed: Item[];
}) {
  const raw = useSyncExternalStore(subscribe, () => read(storageKey), () => null);
  const items = useMemo<Item[]>(() => {
    try { return raw ? JSON.parse(raw) : seed; } catch { return seed; }
  }, [raw, seed]);

  const [draft, setDraft] = useState<Item | null>(null);
  const [role, setRole] = useState("Super Admin");
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [deleting, setDeleting] = useState<Item | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const [message, setMessage] = useState("");
  const nameKey = fields[0].key;

  function save(next: Item[], note: string) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new Event(EVENT));
      setMessage(note);
      return true;
    } catch {
      setMessage("Save failed: browser storage full or blocked. Use fewer pictures.");
      return false;
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const exists = items.some((i) => i.id === draft.id);
    const next = exists
      ? items.map((i) => (i.id === draft.id ? draft : i))
      : [draft, ...items];
    if (save(next, exists ? "Updated" : "Added")) setDraft(null);
  }

  async function addImages(files: FileList | null) {
    if (!files) return;
    try {
      const added = await Promise.all(Array.from(files).slice(0, 4).map(shrink));
      setDraft((d) => d && { ...d, images: [...d.images, ...added].slice(0, 4) });
    } catch {
      setMessage("This picture could not be read.");
    }
  }

  const visible = items.filter(
    (i) => i.archived === showArchived &&
      (i.values[nameKey] ?? "").toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="w-full min-w-0 space-y-4">
      <p className="rounded bg-amber-100 p-2 text-sm">Preview: data stays in this browser only.</p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-semibold">{title}</h2>
        <div className="flex gap-2">
          <select aria-label="Role" className={btn} value={role} onChange={(e) => setRole(e.target.value)}>
            <option>Super Admin</option>
            <option>Catalog Manager</option>
          </select>
          <button className="rounded bg-neutral-900 px-4 py-2 text-sm text-white"
            onClick={() => setDraft({ id: Date.now().toString(36), archived: false, values: {}, images: [] })}>
            Add new
          </button>
        </div>
      </div>

      <p role="status" className="text-sm text-green-700">{message}</p>

      {draft && (
        <form onSubmit={submit} className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
          {fields.map((f) => {
            const props = {
              className: input,
              required: f.required, disabled: f.locked && items.some((i) => i.id === draft.id),
              value: draft.values[f.key] ?? "",
              onChange: (e: { target: { value: string } }) =>
                setDraft({ ...draft, values: { ...draft.values, [f.key]: e.target.value } }),
            };
            return (
              <label key={f.key} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
                <span className="text-sm">{f.label}</span>
                {f.type === "textarea" ? <textarea rows={3} {...props} />
                  : f.type === "select" ? (
                    <select {...props}>
                      <option value="">Select</option>
                      {f.options?.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  ) : <input type={f.type ?? "text"} min={f.type === "number" ? 0 : undefined} {...props} />}
              </label>
            );
          })}
          <div className="space-y-2 sm:col-span-2">
            <span className="text-sm">Pictures (max 4)</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple className={input}
              onChange={(e) => { addImages(e.target.files); e.target.value = ""; }} />
            <div className="flex flex-wrap gap-2">
              {draft.images.map((src, n) => (
                <button type="button" key={n} className="text-xs text-red-700"
                  onClick={() => setDraft({ ...draft, images: draft.images.filter((_, x) => x !== n) })}>
                  <img src={src} alt="" className="h-20 w-20 rounded object-cover" />
                  Remove
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2 sm:col-span-2">
            <button className="rounded bg-neutral-900 px-4 py-2 text-sm text-white">Save</button>
            <button type="button" className={btn} onClick={() => setDraft(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <input aria-label="Search" placeholder="Search" className={input}
          value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className={btn + " whitespace-nowrap"} onClick={() => setShowArchived(!showArchived)}>
          {showArchived ? "Show active" : "Show archived"}
        </button>
      </div>

      {visible.length === 0 && <p className="text-neutral-500">No items.</p>}
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((item) => (
          <li key={item.id} className="space-y-2 rounded-lg border p-3">
            {item.images[0]
              ? <img src={item.images[0]} alt="" className="h-40 w-full rounded object-cover" />
              : <div className="flex h-40 items-center justify-center rounded bg-neutral-100 text-sm">No picture</div>}
            <h2 className="font-medium break-words">{item.values[nameKey]}</h2>
            {fields.slice(1).filter((f) => f.type !== "textarea" && item.values[f.key]).map((f) => (
              <p key={f.key} className="text-sm text-neutral-600">{f.label}: {item.values[f.key]}</p>
            ))}
            <div className="flex flex-wrap gap-2">
              <button className={btn} onClick={() => setDraft(item)}>Edit</button>
              <button className={btn}
                onClick={() => save(items.map((i) => i.id === item.id ? { ...i, archived: !i.archived } : i),
                  item.archived ? "Restored" : "Archived")}>
                {item.archived ? "Restore" : "Archive"}
              </button>
              {role === "Super Admin" && (
                <button className={btn + " text-red-700"}
                  onClick={() => { setDeleting(item); setConfirmText(""); }}>Delete</button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {deleting && role === "Super Admin" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm space-y-3 rounded-lg bg-white p-4">
            <p>Type <b>{deleting.values[nameKey]}</b> to delete permanently.</p>
            <input aria-label="Confirm name" className={input} value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)} />
            <div className="flex gap-2">
              <button className="rounded bg-red-700 px-4 py-2 text-sm text-white disabled:opacity-40"
                disabled={confirmText !== deleting.values[nameKey]}
                onClick={() => { save(items.filter((i) => i.id !== deleting.id), "Deleted"); setDeleting(null); }}>
                Delete
              </button>
              <button className={btn} onClick={() => setDeleting(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

