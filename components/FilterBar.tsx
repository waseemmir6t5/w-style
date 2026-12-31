"use client";

import Form from "next/form";

type Option = [string, string];

function Drop({ label, name, value, options, right }: { label: string; name: string; value: string; options: Option[]; right?: boolean }) {
  const chosen = options.find(([v]) => v === value && v !== "" && v !== "featured");
  return (
    <details name="filters" className="group sm:relative">
      <summary className={"flex cursor-pointer list-none items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-[#f4f4f4] " + (chosen ? "font-bold" : "")}>
        {chosen ? label + ": " + chosen[1] : label}
        <span className="text-xs transition-transform group-open:rotate-180">{"\u25BE"}</span>
      </summary>
      <div className={"absolute top-full z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-[#e3e3e3] bg-white p-2 shadow-xl sm:w-64 " + (right ? "right-0" : "left-0")}>
        {options.map(([v, text]) => (
          <label key={v} className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm hover:bg-[#f4f4f4]">
            <input type="radio" name={name} value={v} defaultChecked={v === value} className="h-4 w-4 accent-[#14213d]" />
            {text}
          </label>
        ))}
      </div>
    </details>
  );
}

export function FilterBar(props: {
  action: string;
  values: { q: string; size: string; color: string; price: string; sort: string; sale: boolean; stock: boolean };
  sizes: string[];
  colors: string[];
  prices: Option[];
  sorts: Option[];
}) {
  const v = props.values;
  return (
    <Form
      action={props.action}
      onChange={(e) => {
        const el = e.target as EventTarget as HTMLInputElement;
        if (el.type === "radio" || el.type === "checkbox") e.currentTarget.requestSubmit();
      }}
      className="space-y-3"
    >
      <div className="flex overflow-hidden rounded-lg border-2 border-[#14213d]">
        <input name="q" defaultValue={v.q} placeholder="Search shirts, jeans, shoes..." aria-label="Search" className="min-w-0 flex-1 px-4 py-3 text-sm outline-none" />
        <button type="submit" className="bg-[#14213d] px-6 text-xs font-bold uppercase text-white">Search</button>
      </div>

      <div className="relative flex flex-wrap items-center gap-1 border-y border-[#e3e3e3] py-2">
        <span className="pr-2 text-sm text-[#6b6b6b]">Filter:</span>
        <Drop label="Size" name="size" value={v.size} options={[["", "All sizes"], ...props.sizes.map((s): Option => [s, s])]} />
        <Drop label="Color" name="color" value={v.color} options={[["", "All colors"], ...props.colors.map((c): Option => [c, c])]} />
        <Drop label="Price" name="price" value={v.price} options={[["", "Any price"], ...props.prices]} />
        <label className="flex items-center gap-2 px-3 py-2 text-sm"><input type="checkbox" name="stock" value="1" defaultChecked={v.stock} /> In stock</label>
        <label className="flex items-center gap-2 px-3 py-2 text-sm"><input type="checkbox" name="sale" value="1" defaultChecked={v.sale} /> On sale</label>
        <div className="ml-auto">
          <Drop label="Sort by" name="sort" value={v.sort} options={props.sorts} right />
        </div>
      </div>
    </Form>
  );
}
