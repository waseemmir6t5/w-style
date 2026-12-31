"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Category = {
  id: number;
  name: string;
  slug: string;
};

type ProductImage = {
  url: string;
  alt_text: string;
};

type ProductVariant = {
  sku: string;
  size: string;
  color: string;
  color_hex: string;
  stock_qty: number;
};

type Product = {
  id: number;
  category_id: number | null;
  category_name: string | null;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string;
  fabric_info: string | null;
  care_info: string | null;
  price_pkr: number;
  compare_at_pkr: number | null;
  badge: string | null;
  is_featured: boolean;
  is_active: boolean;
  image_url: string;
  images: ProductImage[];
};

type ImageDraft = {
  url: string;
  alt_text: string;
};

const inputClass =
  "w-full border border-[#deded8] bg-white px-3 py-2.5 text-sm text-[#17191b] outline-none transition focus:border-[#141414]";

const labelClass = "block space-y-1.5 text-xs font-semibold text-[#45494d]";

const buttonPrimary =
  "bg-[#141414] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#33383c] disabled:cursor-not-allowed disabled:opacity-50";

const buttonSecondary =
  "border border-[#d9d9d2] bg-white px-3 py-2 text-xs font-semibold text-[#25282b] transition hover:border-[#141414] disabled:opacity-50";

const emptyVariant = (): ProductVariant => ({
  sku: "",
  size: "M",
  color: "Black",
  color_hex: "#18181c",
  stock_qty: 0,
});

const initialForm = () => ({
  category_id: "",
  slug: "",
  title: "",
  subtitle: "",
  description: "",
  fabric_info: "",
  care_info: "",
  price_pkr: "",
  compare_at_pkr: "",
  badge: "",
  is_featured: false,
  is_active: true,
});

function formatPKR(value: number) {
  return `PKR ${Number(value || 0).toLocaleString("en-PK")}`;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className={labelClass}>
      <span>{label}</span>
      {children}
    </label>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="space-y-1">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#777d81]">
        {eyebrow}
      </p>
      <h3 className="text-xl font-bold tracking-tight text-[#151719]">
        {title}
      </h3>
      <p className="text-xs leading-5 text-[#747a7e]">{description}</p>
    </div>
  );
}

export function AdminProductManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [images, setImages] = useState<ImageDraft[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([emptyVariant()]);
  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [productsResponse, categoriesResponse] = await Promise.all([
        fetch("/api/admin/products", { cache: "no-store" }),
        fetch("/api/admin/categories", { cache: "no-store" }),
      ]);

      const [productsData, categoriesData] = await Promise.all([
        productsResponse.json(),
        categoriesResponse.json(),
      ]);

      if (!productsResponse.ok || !productsData.ok) {
        throw new Error(productsData.error || "Unable to load products.");
      }

      if (!categoriesResponse.ok || !categoriesData.ok) {
        throw new Error(categoriesData.error || "Unable to load categories.");
      }

      setProducts(productsData.products || []);
      setCategories(categoriesData.categories || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load product data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { const id = window.setTimeout(() => { void loadData(); }, 0); return () => window.clearTimeout(id); }, [loadData]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !term ||
        product.title.toLowerCase().includes(term) ||
        product.slug.toLowerCase().includes(term) ||
        (product.category_name || "").toLowerCase().includes(term);

      const matchesCategory =
        categoryFilter === "all" ||
        String(product.category_id) === categoryFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && product.is_active) ||
        (statusFilter === "draft" && !product.is_active);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, search, categoryFilter, statusFilter]);

  const activeCount = products.filter((product) => product.is_active).length;
  const draftCount = products.length - activeCount;
  const featuredCount = products.filter((product) => product.is_featured).length;

  function updateForm<K extends keyof ReturnType<typeof initialForm>>(
    key: K,
    value: ReturnType<typeof initialForm>[K]
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function resetForm() {
    setForm(initialForm());
    setImages([]);
    setVariants([emptyVariant()]);
    setFormOpen(false);
  }

  function updateVariant(
    index: number,
    key: keyof ProductVariant,
    value: string | number
  ) {
    setVariants((current) =>
      current.map((variant, i) =>
        i === index ? { ...variant, [key]: value } : variant
      )
    );
  }

  async function uploadImages(files: FileList | null) {
    if (!files || files.length === 0) return;

    setUploading(true);
    setError("");
    setMessage("");

    const selectedFiles = Array.from(files);
    let uploadedCount = 0;
    const failedFiles: string[] = [];

    try {
      for (const file of selectedFiles) {
        const formData = new FormData();
        formData.append("file", file);

        try {
          const response = await fetch("/api/admin/products/uploads", {
            method: "POST",
            body: formData,
          });

          const data = await response.json().catch(() => ({}));

          if (!response.ok || !data.ok || !data.image?.secure_url) {
            throw new Error(data.error || "Upload failed.");
          }

          setImages((current) => [
            ...current,
            {
              url: data.image.secure_url,
              alt_text: form.title.trim() || "W-Style product",
            },
          ]);

          uploadedCount++;
        } catch {
          failedFiles.push(file.name);
        }
      }

      if (uploadedCount > 0) {
        setMessage(`${uploadedCount} image(s) uploaded successfully.`);
      }

      if (failedFiles.length > 0) {
        setError(`Could not upload: ${failedFiles.join(", ")}`);
      }
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function moveImage(index: number, direction: -1 | 1) {
    setImages((current) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= current.length) return current;

      const updated = [...current];
      [updated[index], updated[nextIndex]] = [
        updated[nextIndex],
        updated[index],
      ];
      return updated;
    });
  }

  function removeImage(index: number) {
    setImages((current) => current.filter((_, i) => i !== index));
  }

  async function createProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (images.length === 0) {
        throw new Error("Please upload at least one product image.");
      }

      if (variants.length === 0) {
        throw new Error("Please add at least one product variant.");
      }

      const payload = {
        category_id: form.category_id ? Number(form.category_id) : null,
        slug: form.slug.trim(),
        title: form.title.trim(),
        subtitle: form.subtitle.trim() || null,
        description: form.description.trim(),
        fabric_info: form.fabric_info.trim() || null,
        care_info: form.care_info.trim() || null,
        price_pkr: Number(form.price_pkr),
        compare_at_pkr: form.compare_at_pkr
          ? Number(form.compare_at_pkr)
          : null,
        badge: form.badge.trim() || null,
        is_featured: form.is_featured,
        is_active: form.is_active,
        images,
        variants: variants.map((variant) => ({
          ...variant,
          sku: variant.sku.trim(),
          size: variant.size.trim(),
          color: variant.color.trim(),
          stock_qty: Number(variant.stock_qty),
        })),
      };

      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Product could not be created.");
      }

      setMessage("Product created successfully.");
      resetForm();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create product."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="overflow-hidden bg-[#141414] text-white">
        <div className="flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-end sm:p-8">
          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#aeb3b6]">
              Catalogue Management
            </p>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Product Manager
            </h2>
            <p className="max-w-xl text-sm leading-6 text-[#c1c5c7]">
              Manage your menswear catalogue, product photography, pricing and
              inventory variants from one place.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setError("");
              setMessage("");
              setFormOpen((current) => !current);
            }}
            className="shrink-0 bg-white px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#141414] transition hover:bg-[#e9e9e5]"
          >
            {formOpen ? "Close Product Form" : "+ Add New Product"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Total Products", value: products.length },
          { label: "Active Products", value: activeCount },
          { label: "Draft / Inactive", value: draftCount },
          { label: "Featured Products", value: featuredCount },
        ].map((stat) => (
          <div
            key={stat.label}
            className="border border-[#e6e6e0] bg-white p-4 sm:p-5"
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#777d81]">
              {stat.label}
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-[#17191b]">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {message && (
        <div className="border border-[#b9ddc4] bg-[#f0faf3] px-4 py-3 text-sm text-[#216638]">
          {message}
        </div>
      )}

      {error && (
        <div className="border border-[#efc4c4] bg-[#fff5f5] px-4 py-3 text-sm text-[#a52d2d]">
          {error}
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={createProduct}
          className="space-y-7 border border-[#e5e5e0] bg-white p-5 sm:p-7"
        >
          <div className="flex flex-col justify-between gap-3 border-b border-[#e8e8e3] pb-5 sm:flex-row sm:items-start">
            <SectionHeading
              eyebrow="New Catalogue Entry"
              title="Create Product"
              description="Add product information, photographs and purchasable variants."
            />
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#777d81]">
              Required fields marked by *
            </span>
          </div>

          <div className="space-y-4">
            <SectionHeading
              eyebrow="01 / Product Information"
              title="Basic Details"
              description="Product name, URL, category and customer-facing description."
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Product Title *">
                <input
                  required
                  minLength={2}
                  maxLength={180}
                  className={inputClass}
                  placeholder="e.g. Premium Oxford Shirt"
                  value={form.title}
                  onChange={(event) => {
                    const title = event.target.value;
                    setForm((current) => ({
                      ...current,
                      title,
                      slug:
                        current.slug === "" ||
                        current.slug === slugify(current.title)
                          ? slugify(title)
                          : current.slug,
                    }));
                  }}
                />
              </Field>

              <Field label="Product URL Slug *">
                <input
                  required
                  minLength={2}
                  maxLength={140}
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  className={inputClass}
                  placeholder="premium-oxford-shirt"
                  value={form.slug}
                  onChange={(event) =>
                    updateForm("slug", slugify(event.target.value))
                  }
                />
              </Field>

              <Field label="Category">
                <select
                  className={inputClass}
                  value={form.category_id}
                  onChange={(event) =>
                    updateForm("category_id", event.target.value)
                  }
                >
                  <option value="">Select category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Subtitle">
                <input
                  maxLength={220}
                  className={inputClass}
                  placeholder="Short product tagline"
                  value={form.subtitle}
                  onChange={(event) =>
                    updateForm("subtitle", event.target.value)
                  }
                />
              </Field>
            </div>

            <Field label="Product Description *">
              <textarea
                required
                minLength={5}
                rows={4}
                className={inputClass}
                placeholder="Describe the fit, style, construction and key product details..."
                value={form.description}
                onChange={(event) =>
                  updateForm("description", event.target.value)
                }
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Fabric Information">
                <input
                  maxLength={220}
                  className={inputClass}
                  placeholder="e.g. 100% Cotton"
                  value={form.fabric_info}
                  onChange={(event) =>
                    updateForm("fabric_info", event.target.value)
                  }
                />
              </Field>

              <Field label="Care Instructions">
                <input
                  maxLength={220}
                  className={inputClass}
                  placeholder="e.g. Machine wash cold"
                  value={form.care_info}
                  onChange={(event) =>
                    updateForm("care_info", event.target.value)
                  }
                />
              </Field>
            </div>
          </div>

          <div className="border-t border-[#e8e8e3] pt-6">
            <SectionHeading
              eyebrow="02 / Pricing"
              title="Product Pricing"
              description="Set the selling price and optional original price."
            />

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Field label="Selling Price (PKR) *">
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  className={inputClass}
                  placeholder="4500"
                  value={form.price_pkr}
                  onChange={(event) =>
                    updateForm("price_pkr", event.target.value)
                  }
                />
              </Field>

              <Field label="Compare-at Price (PKR)">
                <input
                  type="number"
                  min="1"
                  step="1"
                  className={inputClass}
                  placeholder="Optional original price"
                  value={form.compare_at_pkr}
                  onChange={(event) =>
                    updateForm("compare_at_pkr", event.target.value)
                  }
                />
              </Field>

              <Field label="Product Badge">
                <input
                  maxLength={40}
                  className={inputClass}
                  placeholder="e.g. New Arrival"
                  value={form.badge}
                  onChange={(event) => updateForm("badge", event.target.value)}
                />
              </Field>
            </div>
          </div>

          <div className="border-t border-[#e8e8e3] pt-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <SectionHeading
                eyebrow="03 / Product Photography"
                title="Product Images"
                description="Upload as many product images as needed. No fixed per-product image count."
              />
              <span className="text-xs text-[#777d81]">
                JPG Â· PNG Â· WEBP Â· AVIF Â· Max 8 MB each
              </span>
            </div>

            <div className="mt-4 border border-dashed border-[#cfcfc8] bg-[#fafaf8] p-6 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center border border-[#e0e0d9] bg-white text-xl">
                +
              </div>
              <p className="mt-3 text-sm font-semibold text-[#17191b]">
                Add product photography
              </p>
              <p className="mt-1 text-xs text-[#777d81]">
                Select multiple images. Each image uploads separately to
                Cloudinary.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                className="mx-auto mt-4 block max-w-full text-xs text-[#555b5f] file:mr-3 file:border-0 file:bg-[#141414] file:px-4 file:py-2.5 file:text-xs file:font-bold file:text-white"
                onChange={(event) => void uploadImages(event.target.files)}
                disabled={uploading}
              />
              {uploading && (
                <p className="mt-3 text-xs font-semibold text-[#555b5f]">
                  Uploading images. Please keep this page open...
                </p>
              )}
            </div>

            {images.length > 0 && (
              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#45494d]">
                    Uploaded Images ({images.length})
                  </p>
                  <p className="text-[10px] text-[#777d81]">
                    First image is the primary product image
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {images.map((image, index) => (
                    <div
                      key={`${image.url}-${index}`}
                      className="group overflow-hidden border border-[#e5e5e0] bg-white"
                    >
                      <div className="relative aspect-[4/5] bg-[#f3f3f0]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={image.url}
                          alt={image.alt_text}
                          className="h-full w-full object-cover"
                        />
                        {index === 0 && (
                          <span className="absolute left-2 top-2 bg-[#141414] px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-white">
                            Main Image
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-1 p-2">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            title="Move image left"
                            disabled={index === 0}
                            onClick={() => moveImage(index, -1)}
                            className={buttonSecondary}
                          >
                            â†
                          </button>
                          <button
                            type="button"
                            title="Move image right"
                            disabled={index === images.length - 1}
                            onClick={() => moveImage(index, 1)}
                            className={buttonSecondary}
                          >
                            â†’
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="px-2 py-2 text-[10px] font-bold uppercase text-[#a52d2d] hover:bg-[#fff1f1]"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-[#e8e8e3] pt-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <SectionHeading
                eyebrow="04 / Inventory"
                title="Size & Colour Variants"
                description="Each variant has its own SKU and available stock."
              />
              <button
                type="button"
                onClick={() => setVariants((current) => [...current, emptyVariant()])}
                disabled={variants.length >= 100}
                className={buttonSecondary}
              >
                + Add Variant
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {variants.map((variant, index) => (
                <div
                  key={index}
                  className="grid gap-3 border border-[#e6e6e0] bg-[#fafaf8] p-3 sm:grid-cols-2 lg:grid-cols-6"
                >
                  <Field label="SKU *">
                    <input
                      required
                      maxLength={80}
                      className={inputClass}
                      placeholder="WS-SHIRT-BLK-M"
                      value={variant.sku}
                      onChange={(event) =>
                        updateVariant(index, "sku", event.target.value)
                      }
                    />
                  </Field>

                  <Field label="Size *">
                    <input
                      required
                      maxLength={30}
                      className={inputClass}
                      placeholder="M"
                      value={variant.size}
                      onChange={(event) =>
                        updateVariant(index, "size", event.target.value)
                      }
                    />
                  </Field>

                  <Field label="Colour *">
                    <input
                      required
                      maxLength={50}
                      className={inputClass}
                      placeholder="Black"
                      value={variant.color}
                      onChange={(event) =>
                        updateVariant(index, "color", event.target.value)
                      }
                    />
                  </Field>

                  <Field label="Colour Code">
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={variant.color_hex}
                        onChange={(event) =>
                          updateVariant(index, "color_hex", event.target.value)
                        }
                        className="h-10 w-11 cursor-pointer border border-[#deded8] bg-white p-1"
                      />
                      <input
                        required
                        pattern="^#[0-9a-fA-F]{6}$"
                        className={inputClass}
                        value={variant.color_hex}
                        onChange={(event) =>
                          updateVariant(index, "color_hex", event.target.value)
                        }
                      />
                    </div>
                  </Field>

                  <Field label="Stock Quantity *">
                    <input
                      required
                      type="number"
                      min="0"
                      max="100000"
                      className={inputClass}
                      value={variant.stock_qty}
                      onChange={(event) =>
                        updateVariant(
                          index,
                          "stock_qty",
                          Number(event.target.value)
                        )
                      }
                    />
                  </Field>

                  <div className="flex items-end">
                    <button
                      type="button"
                      disabled={variants.length === 1}
                      onClick={() =>
                        setVariants((current) =>
                          current.filter((_, i) => i !== index)
                        )
                      }
                      className="w-full border border-[#e5caca] bg-white px-3 py-2.5 text-xs font-semibold text-[#a52d2d] transition hover:bg-[#fff1f1] disabled:opacity-40"
                    >
                      Remove Variant
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[10px] text-[#777d81]">
              Maximum 100 variants per product, as required by the current
              product API.
            </p>
          </div>

          <div className="border-t border-[#e8e8e3] pt-6">
            <SectionHeading
              eyebrow="05 / Store Visibility"
              title="Publishing Settings"
              description="Choose whether the product is visible in the storefront."
            />

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="flex items-center justify-between gap-3 border border-[#e6e6e0] p-4">
                <span>
                  <span className="block text-sm font-semibold text-[#17191b]">
                    Active Product
                  </span>
                  <span className="mt-1 block text-xs text-[#777d81]">
                    Make this product available in the store.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(event) =>
                    updateForm("is_active", event.target.checked)
                  }
                  className="h-5 w-5 accent-[#141414]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 border border-[#e6e6e0] p-4">
                <span>
                  <span className="block text-sm font-semibold text-[#17191b]">
                    Featured Product
                  </span>
                  <span className="mt-1 block text-xs text-[#777d81]">
                    Highlight this product in featured sections.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(event) =>
                    updateForm("is_featured", event.target.checked)
                  }
                  className="h-5 w-5 accent-[#141414]"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-col-reverse justify-end gap-3 border-t border-[#e8e8e3] pt-5 sm:flex-row">
            <button
              type="button"
              onClick={resetForm}
              disabled={saving || uploading}
              className={buttonSecondary}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className={buttonPrimary}
            >
              {saving ? "Saving Product..." : "Create Product"}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4 border border-[#e5e5e0] bg-white p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <SectionHeading
            eyebrow="Catalogue Overview"
            title="All Products"
            description="Search and filter the products currently stored in your catalogue."
          />
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className={buttonSecondary}
          >
            {loading ? "Refreshing..." : "Refresh Products"}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search product, slug or category..."
            className={inputClass}
          />

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className={inputClass}
          >
            <option value="all">All Categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className={inputClass}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="draft">Inactive / Draft</option>
          </select>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-[#777d81]">
            Loading catalogue...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="border border-dashed border-[#d9d9d2] py-16 text-center">
            <p className="text-sm font-semibold text-[#17191b]">
              No products found
            </p>
            <p className="mt-1 text-xs text-[#777d81]">
              Try another search or add your first product.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="flex flex-col gap-4 border border-[#e7e7e1] p-3 sm:flex-row sm:items-center sm:p-4"
              >
                <div className="h-28 w-full shrink-0 overflow-hidden bg-[#f1f1ed] sm:h-28 sm:w-24">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.image_url}
                    alt={product.title}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-[#17191b]">
                      {product.title}
                    </h4>
                    <span
                      className={`px-2 py-1 text-[9px] font-bold uppercase tracking-wider ${
                        product.is_active
                          ? "bg-[#edf7ef] text-[#28713b]"
                          : "bg-[#f0f0ed] text-[#666b6e]"
                      }`}
                    >
                      {product.is_active ? "Active" : "Inactive"}
                    </span>
                    {product.is_featured && (
                      <span className="bg-[#f5f0e5] px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-[#80652b]">
                        Featured
                      </span>
                    )}
                  </div>

                  <p className="mt-1 truncate text-xs text-[#777d81]">
                    {product.slug}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#666b6e]">
                    <span>{product.category_name || "Uncategorised"}</span>
                    <span>{product.images?.length || 0} images</span>
                    {product.badge && <span>{product.badge}</span>}
                  </div>
                </div>

                <div className="shrink-0 sm:min-w-32 sm:text-right">
                  <p className="text-sm font-bold text-[#17191b]">
                    {formatPKR(product.price_pkr)}
                  </p>
                  {product.compare_at_pkr && (
                    <p className="mt-1 text-xs text-[#92979a] line-through">
                      {formatPKR(product.compare_at_pkr)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="border-t border-[#e8e8e3] pt-4 text-xs text-[#777d81]">
          Showing {filteredProducts.length} of {products.length} products
        </div>
      </div>
    </section>
  );
}

