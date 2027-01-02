"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Category = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  image_url?: string | null;

  is_active: boolean;
};

type ProductImage = {
  url: string;
  alt_text: string;
};

type ProductVariant = {
  id?: number;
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
  variants?: ProductVariant[];
};

type ImageDraft = {
  url: string;
  alt_text: string;
};

const inputClass =
  "w-full border border-[#deded8] bg-[var(--surface-elevated)] px-3 py-2.5 text-sm text-[#17191b] outline-none transition focus:border-[#141414]";

const labelClass = "block space-y-1.5 text-xs font-semibold text-[#45494d]";

const buttonPrimary =
  "bg-[#141414] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#33383c] disabled:cursor-not-allowed disabled:opacity-50";

const buttonSecondary =
  "border border-[#d9d9d2] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-semibold text-[#25282b] transition hover:border-[#141414] disabled:opacity-50";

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

const DEMO_CATEGORIES: Category[] = [
  { id: 1, name: "Shirts", slug: "shirts", is_active: true },
  { id: 2, name: "Trousers", slug: "trousers", is_active: true },
  { id: 3, name: "Shalwar Kameez", slug: "shalwar-kameez", is_active: true },
  { id: 4, name: "Shoes", slug: "shoes", is_active: true },
];

const DEMO_PRODUCTS: Product[] = [
  {
    id: 501,
    category_id: 1,
    category_name: "Shirts",
    slug: "everyday-oxford-demo",
    title: "Everyday Oxford Shirt",
    subtitle: "A sample catalogue item",
    description: "Fictional product used to preview the admin catalogue.",
    fabric_info: "Cotton",
    care_info: "Cold wash",
    price_pkr: 4500,
    compare_at_pkr: 5200,
    badge: "Demo",
    is_featured: true,
    is_active: true,
    image_url: "/images/photos/shirts-1.jpg",
    images: [{ url: "/images/photos/shirts-1.jpg", alt_text: "Demo Oxford shirt" }],
    variants: [{ sku: "DEMO-SHIRT-M", size: "M", color: "Ivory", color_hex: "#f3efe8", stock_qty: 2 }],
  },
  {
    id: 502,
    category_id: 2,
    category_name: "Trousers",
    slug: "relaxed-trouser-demo",
    title: "Relaxed Everyday Trouser",
    subtitle: "A sample catalogue item",
    description: "Fictional product used to preview the admin catalogue.",
    fabric_info: "Cotton blend",
    care_info: "Cold wash",
    price_pkr: 5200,
    compare_at_pkr: null,
    badge: "Demo",
    is_featured: false,
    is_active: true,
    image_url: "/images/photos/trousers-1.jpg",
    images: [{ url: "/images/photos/trousers-1.jpg", alt_text: "Demo everyday trouser" }],
    variants: [{ sku: "DEMO-TROUSER-L", size: "L", color: "Charcoal", color_hex: "#393735", stock_qty: 8 }],
  },
];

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

export function AdminProductManager({ demoMode = false }: { demoMode?: boolean }) {
  const [products, setProducts] = useState<Product[]>(() => demoMode ? DEMO_PRODUCTS : []);
  const [categories, setCategories] = useState<Category[]>(() => demoMode ? DEMO_CATEGORIES : []);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [categoryFormOpen, setCategoryFormOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [removingProductId, setRemovingProductId] = useState<number | null>(null);
  const [restoringProductId, setRestoringProductId] = useState<number | null>(null);
  const [permanentlyDeletingProductId, setPermanentlyDeletingProductId] = useState<number | null>(null);
  const [deletingCategoryId, setDeletingCategoryId] = useState<number | null>(null);
  const [updatingCategoryId, setUpdatingCategoryId] = useState<number | null>(null);
  const [categoryStatusFilter, setCategoryStatusFilter] = useState("all");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [images, setImages] = useState<ImageDraft[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([emptyVariant()]);
  const [form, setForm] = useState(initialForm);
  const [categoryName, setCategoryName] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");
  const [categoryImageUrl, setCategoryImageUrl] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const categoryFileInputRef = useRef<HTMLInputElement>(null);
  const previewImageUrls = useRef<string[]>([]);

  const loadData = useCallback(async (silent = false) => {
    if (demoMode) {
      setLoading(false);
      return;
    }

    if (!silent) setLoading(true);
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
      if (!silent) setLoading(false);
    }
  }, [demoMode]);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => { void loadData(); }, 0);
    if (demoMode) return () => window.clearTimeout(initialLoad);

    const refresh = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadData(true);
    }, 15000);

    return () => {
      window.clearTimeout(initialLoad);
      window.clearInterval(refresh);
    };
  }, [demoMode, loadData]);
  useEffect(() => () => {
    previewImageUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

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
        ((statusFilter === "archived" || statusFilter === "draft") && !product.is_active);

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
    setEditingProductId(null);
    setFormOpen(false);
  }

  function resetCategoryForm() {
    setCategoryName("");
    setCategorySlug("");
    setCategoryDescription("");
    setCategoryImageUrl("");
    setEditingCategoryId(null);
    setCategoryFormOpen(false);
  }

  function openCategoryEditor(category: Category) {
    setEditingCategoryId(category.id);
    setCategoryName(category.name);
    setCategorySlug(category.slug);
    setCategoryDescription(category.description ?? "");
    setCategoryImageUrl(category.image_url ?? "");
    setCategoryFormOpen(true);
    setError("");
    setMessage("");
  }

  function openProductEditor(product: Product) {
    setEditingProductId(product.id);
    setForm({
      category_id: product.category_id === null ? "" : String(product.category_id),
      slug: product.slug,
      title: product.title,
      subtitle: product.subtitle ?? "",
      description: product.description,
      fabric_info: product.fabric_info ?? "",
      care_info: product.care_info ?? "",
      price_pkr: String(product.price_pkr),
      compare_at_pkr: product.compare_at_pkr === null ? "" : String(product.compare_at_pkr),
      badge: product.badge ?? "",
      is_featured: product.is_featured,
      is_active: product.is_active,
    });
    setImages(product.images?.length ? product.images : []);
    setVariants(product.variants?.length ? product.variants : [emptyVariant()]);
    setFormOpen(true);
    setError("");
    setMessage("");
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

  async function uploadImages(files: FileList | null, purpose: "product" | "category" = "product") {
    if (!files || files.length === 0) return;

    setUploading(true);
    setError("");
    setMessage("");

    const selectedFiles = Array.from(files);
    let uploadedCount = 0;
    const failedFiles: string[] = [];

    if (demoMode) {
      const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
      const validFiles = selectedFiles.filter((file) => {
        const valid = allowedTypes.has(file.type) && file.size <= 8 * 1024 * 1024;
        if (!valid) failedFiles.push(file.name);
        return valid;
      });
      const previewImages = validFiles.map((file) => {
        const url = URL.createObjectURL(file);
        previewImageUrls.current.push(url);
        return { url, alt_text: form.title.trim() || "W-Style demo product" };
      });
      if (purpose === "category") {
        setCategoryImageUrl(previewImages[0]?.url ?? "");
      } else {
        setImages((current) => [...current, ...previewImages]);
      }
      uploadedCount = previewImages.length;
      if (uploadedCount > 0) {
        setMessage(purpose === "category"
          ? "Category image selected for this local preview."
          : `${uploadedCount} image(s) added to this local preview.`);
      }
      if (failedFiles.length > 0) setError(`Unsupported or oversized image(s): ${failedFiles.join(", ")}`);
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (categoryFileInputRef.current) categoryFileInputRef.current.value = "";
      return;
    }

    try {
      for (const file of selectedFiles) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("purpose", purpose);

        try {
          const response = await fetch("/api/admin/products/uploads", {
            method: "POST",
            body: formData,
          });

          const data = await response.json().catch(() => ({}));

          if (!response.ok || !data.ok || !data.image?.secure_url) {
            throw new Error(data.error || "Upload failed.");
          }

          if (purpose === "category") {
            setCategoryImageUrl(data.image.secure_url);
          } else {
            setImages((current) => [
              ...current,
              {
                url: data.image.secure_url,
                alt_text: form.title.trim() || "W-Style product",
              },
            ]);
          }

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
      if (categoryFileInputRef.current) {
        categoryFileInputRef.current.value = "";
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

  async function saveCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    const payload = {
      name: categoryName.trim(),
      slug: categorySlug.trim(),
      description: categoryDescription.trim() || null,
      image_url: categoryImageUrl || null,
    };

    try {
      if (demoMode) {
        const existingCategory = categories.find((item) => item.id === editingCategoryId);
        const category: Category = {
          id: editingCategoryId ?? Date.now(),
          ...payload,
          is_active: existingCategory?.is_active ?? true,
        };
        setCategories((current) => editingCategoryId
          ? current.map((item) => item.id === editingCategoryId ? category : item)
          : [...current, category]);
        setMessage(editingCategoryId
          ? "Demo category updated locally. It is not visible in the live storefront."
          : "Demo category added locally. It is not visible in the live storefront.");
      } else {
        const response = await fetch(
          editingCategoryId ? `/api/admin/categories/${editingCategoryId}` : "/api/admin/categories",
          {
          method: editingCategoryId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          }
        );
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.ok || !data.category) {
          throw new Error(data.error || "Category could not be saved.");
        }

        setCategories((current) => editingCategoryId
          ? current.map((item) => item.id === editingCategoryId ? data.category : item)
          : [...current, data.category]);
        setMessage(editingCategoryId
          ? "Category updated successfully."
          : "Category created. It is now available in the storefront and product editor.");
      }

      resetCategoryForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save category.");
    } finally {
      setSaving(false);
    }
  }

  async function removeProduct(product: Product) {
    if (!window.confirm(
      `Remove "${product.title}" from the storefront? Its product record and order history will be preserved, and you can reactivate it later.`
    )) return;

    setRemovingProductId(product.id);
    setError("");
    setMessage("");

    try {
      if (demoMode) {
        setProducts((current) => current.map((item) =>
          item.id === product.id ? { ...item, is_active: false } : item
        ));
        setMessage("Demo product removed from the storefront preview.");
      } else {
        const response = await fetch(`/api/admin/products/${product.id}`, { method: "DELETE" });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.ok) {
          throw new Error(data.error || "Product could not be removed.");
        }

        setProducts((current) => current.map((item) =>
          item.id === product.id ? { ...item, is_active: false } : item
        ));
        setMessage("Product removed from the storefront. Its order history was preserved.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to remove product.");
    } finally {
      setRemovingProductId(null);
    }
  }


  async function permanentlyDeleteProduct(product: Product) {
    const confirmed = window.confirm(
      `PERMANENTLY DELETE "${product.title}"? This cannot be undone. Existing customer order history and saved order details will be preserved.`
    );
    if (!confirmed) return;

    setPermanentlyDeletingProductId(product.id);
    setError("");
    setMessage("");

    try {
      if (demoMode) {
        setProducts((current) => current.filter((item) => item.id !== product.id));
        setMessage("Demo product permanently removed from this local preview.");
        return;
      }

      const response = await fetch(
        `/api/admin/products/${product.id}?permanent=true`,
        { method: "DELETE" }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Product could not be permanently deleted.");
      }

      setProducts((current) => current.filter((item) => item.id !== product.id));
      setMessage("Product permanently deleted. Order history and other products were preserved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to permanently delete product.");
    } finally {
      setPermanentlyDeletingProductId(null);
    }
  }

  async function reactivateProduct(product: Product) {
    if (!window.confirm(`Reactivate "${product.title}" and make it available in the storefront?`)) return;

    setRestoringProductId(product.id);
    setError("");
    setMessage("");

    try {
      if (demoMode) {
        setProducts((current) =>
          current.map((item) =>
            item.id === product.id ? { ...item, is_active: true } : item
          )
        );
        setMessage("Demo product reactivated in this local preview only.");
        return;
      }

      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category_id: product.category_id,
          slug: product.slug,
          title: product.title,
          subtitle: product.subtitle,
          description: product.description,
          fabric_info: product.fabric_info,
          care_info: product.care_info,
          price_pkr: product.price_pkr,
          compare_at_pkr: product.compare_at_pkr,
          badge: product.badge,
          is_featured: product.is_featured,
          is_active: true,
          images: product.images,
          variants: product.variants || [],
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Product could not be reactivated.");
      }

      setProducts((current) =>
        current.map((item) =>
          item.id === product.id ? { ...item, is_active: true } : item
        )
      );

      setMessage("Product reactivated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reactivate product.");
    } finally {
      setRestoringProductId(null);
    }
  }
  async function updateCategoryStatus(category: Category, isActive: boolean) {
    const actionLabel = isActive ? "Reactivate" : "Archive";

    if (!window.confirm(
      `${actionLabel} "${category.name}"? ${isActive
        ? "The category can become visible on the storefront again."
        : "The category and its products will be hidden from the storefront."}`
    )) return;

    setUpdatingCategoryId(category.id);
    setError("");
    setMessage("");

    try {
      if (demoMode) {
        setCategories((current) =>
          current.map((item) =>
            item.id === category.id ? { ...item, is_active: isActive } : item
          )
        );

        setMessage(
          isActive
            ? "Demo category reactivated in this local preview only."
            : "Demo category archived in this local preview only."
        );
        return;
      }

      const response = await fetch(`/api/admin/categories/${category.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: isActive }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok || !data.category) {
        throw new Error(data.error || "Category status could not be updated.");
      }

      setCategories((current) =>
        current.map((item) =>
          item.id === category.id ? data.category : item
        )
      );

      setMessage(
        isActive
          ? "Category reactivated successfully."
          : "Category archived successfully."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update category status."
      );
    } finally {
      setUpdatingCategoryId(null);
    }
  }
  async function deleteCategory(category: Category) {
    if (!window.confirm(
      `PERMANENTLY delete "${category.name}"? This cannot be undone. Deletion must be blocked if products or promotions depend on this category.`
    )) return;

    setDeletingCategoryId(category.id);
    setError("");
    setMessage("");

    try {
      if (demoMode) {
        if (products.some((product) => product.category_id === category.id)) {
          throw new Error("Move the sample products to another category before deleting this category.");
        }
        setCategories((current) => current.filter((item) => item.id !== category.id));
        setMessage("Demo category deleted from this local preview.");
      } else {
        const response = await fetch(`/api/admin/categories/${category.id}`, { method: "DELETE" });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.ok) {
          throw new Error(data.error || "Category could not be deleted.");
        }
        setCategories((current) => current.filter((item) => item.id !== category.id));
        setMessage("Category deleted successfully.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete category.");
    } finally {
      setDeletingCategoryId(null);
    }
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

      if (demoMode) {
        const category = categories.find((item) => item.id === payload.category_id);
        const previewProduct: Product = {
          ...payload,
          id: editingProductId ?? Date.now(),
          category_name: category?.name ?? null,
          image_url: images[0].url,
        };
        setProducts((current) => editingProductId
          ? current.map((product) => product.id === editingProductId ? previewProduct : product)
          : [previewProduct, ...current]);
        setMessage(editingProductId
          ? "Sample product changes applied locally. They are not published to the storefront."
          : "Demo product added for this page session only. It is not published to the storefront.");
        resetForm();
        return;
      }

      const response = await fetch(
        editingProductId ? `/api/admin/products/${editingProductId}` : "/api/admin/products",
        {
        method: editingProductId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Product could not be created.");
      }

      setMessage(editingProductId ? "Product changes saved successfully." : "Product created successfully.");
      resetForm();
      await loadData(true);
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
              inventory variants, and create new collections{demoMode ? " (local demo only)." : "."}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setError("");
                setMessage("");
                if (categoryFormOpen) {
                  resetCategoryForm();
                } else {
                  resetCategoryForm();
                  setCategoryFormOpen(true);
                }
              }}
              className="min-h-11 shrink-0 border border-white/40 px-4 py-3 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-white/10"
            >
              {categoryFormOpen ? "Close Category Form" : "+ Add Category"}
            </button>
            <button
              type="button"
              onClick={() => {
                setError("");
                setMessage("");
                const nextOpen = !formOpen;
                resetForm();
                setFormOpen(nextOpen);
              }}
              className="min-h-11 shrink-0 bg-[var(--surface-elevated)] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#141414] transition hover:bg-[#e9e9e5]"
            >
              {formOpen ? "Close Product Form" : "+ Add New Product"}
            </button>
          </div>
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
            className="border border-[#e6e6e0] bg-[var(--surface-elevated)] p-4 sm:p-5"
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

      {categoryFormOpen && (
        <form
          onSubmit={saveCategory}
          className="space-y-4 border border-[#e5e5e0] bg-[var(--surface-elevated)] p-4 sm:p-5"
        >
          <SectionHeading
            eyebrow="Collection Management"
            title={editingCategoryId ? "Edit Category" : "Create a Category"}
            description={demoMode
              ? "Preview category details and cover images locally. Demo changes are not published."
              : "Add or update the collection name, URL, description, and storefront cover image."}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category Name *">
              <input
                required
                minLength={2}
                maxLength={100}
                className={inputClass}
                placeholder="e.g. Linen Sets"
                value={categoryName}
                onChange={(event) => {
                  const name = event.target.value;
                  setCategoryName(name);
                  setCategorySlug((current) =>
                    current === "" || current === slugify(categoryName)
                      ? slugify(name)
                      : current
                  );
                }}
              />
            </Field>
            <Field label="Category URL *">
              <input
                required
                minLength={2}
                maxLength={80}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                className={inputClass}
                placeholder="linen-sets"
                value={categorySlug}
                onChange={(event) => setCategorySlug(slugify(event.target.value))}
              />
            </Field>
            <Field label="Description">
              <input
                maxLength={500}
                className={inputClass}
                placeholder="A short collection description"
                value={categoryDescription}
                onChange={(event) => setCategoryDescription(event.target.value)}
              />
            </Field>
            <Field label="Category Cover Image">
              <input
                ref={categoryFileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="block min-h-11 w-full text-xs text-[#555b5f] file:mr-3 file:min-h-11 file:border-0 file:bg-[#141414] file:px-4 file:text-xs file:font-bold file:text-white"
                onChange={(event) => void uploadImages(event.target.files, "category")}
                disabled={uploading}
              />
            </Field>
          </div>
          {categoryImageUrl && (
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={categoryImageUrl} alt="Category cover preview" className="h-24 w-20 object-cover" />
              <button
                type="button"
                onClick={() => setCategoryImageUrl("")}
                className="min-h-11 px-3 text-xs font-semibold text-[#a52d2d] underline underline-offset-4"
              >
                Remove cover image
              </button>
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={resetCategoryForm}
              className={buttonSecondary}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving || uploading} className={buttonPrimary}>
              {saving ? "Saving Category..." : editingCategoryId ? "Save Category Changes" : "Create Category"}
            </button>
          </div>
        </form>
      )}

      {categories.length > 0 && (
        <section className="space-y-4 border border-[#e5e5e0] bg-[var(--surface-elevated)] p-5 sm:p-7" aria-label="Manage categories">
          <SectionHeading
            eyebrow="Collection Management"
            title="Manage Categories"
            description={demoMode
              ? "Edit category details and cover images in this local preview."
              : "Edit category names, URLs, descriptions, and the images shown on storefront collection tiles."}
          />
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-4 text-xs font-semibold text-[#555b5e]">
                <span>{categories.filter((category) => category.is_active).length} Active</span>
                <span>{categories.filter((category) => !category.is_active).length} Archived</span>
                <span>{categories.length} Total</span>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-[#45494d]">
                <span>Show:</span>
                <select
                  value={categoryStatusFilter}
                  onChange={(event) => setCategoryStatusFilter(event.target.value)}
                  className={inputClass + " w-auto min-w-36"}
                >
                  <option value="all">All Categories</option>
                  <option value="active">Active Only</option>
                  <option value="archived">Archived Only</option>
                </select>
              </label>
            </div>

            {categories.filter((category) =>
              categoryStatusFilter === "all" ||
              (categoryStatusFilter === "active"
                ? category.is_active
                : !category.is_active)
            ).length === 0 ? (
              <div className="border border-dashed border-[#deded8] px-4 py-8 text-center text-sm text-[#777d81]">
                No categories in this view.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {categories
                  .filter((category) =>
                    categoryStatusFilter === "all" ||
                    (categoryStatusFilter === "active"
                      ? category.is_active
                      : !category.is_active)
                  )
                  .map((category) => {
                    const productCount = products.filter(
                      (product) => product.category_id === category.id
                    ).length;

                    return (
                      <article
                        key={category.id}
                        className="flex min-w-0 gap-3 border border-[#e7e7e1] p-3"
                      >
                        <div className="h-24 w-20 shrink-0 overflow-hidden bg-[#f1f1ed]">
                          {category.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={category.image_url}
                              alt={`${category.name} category cover`}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center px-2 text-center text-[10px] text-[#777d81]">
                              No cover image
                            </div>
                          )}
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="truncate text-sm font-bold text-[#17191b]">
                                {category.name}
                              </h4>
                              <span
                                className={
                                  category.is_active
                                    ? "border border-[#c9dfce] bg-[#f0faf3] px-2 py-1 text-[10px] font-semibold text-[#216638]"
                                    : "border border-[#e5d8c5] bg-[#faf5ed] px-2 py-1 text-[10px] font-semibold text-[#805b27]"
                                }
                              >
                                {category.is_active ? "Active" : "Archived"}
                              </span>
                            </div>

                            <p className="truncate text-xs text-[#777d81]">
                              /{category.slug}
                            </p>
                            <p className="mt-1 text-[10px] text-[#777d81]">
                              {productCount} product(s)
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">


                            <button
                              type="button"
                              onClick={() => openCategoryEditor(category)}
                              className={buttonSecondary}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => void updateCategoryStatus(category, !category.is_active)}
                              disabled={
                                updatingCategoryId === category.id ||
                                deletingCategoryId === category.id
                              }
                              className={buttonSecondary}
                            >
                              {updatingCategoryId === category.id
                                ? "Updating..."
                                : category.is_active
                                  ? "Archive"
                                  : "Reactivate"}
                            </button>

                            <button
                              type="button"
                              onClick={() => void deleteCategory(category)}
                              disabled={
                                deletingCategoryId === category.id ||
                                updatingCategoryId === category.id
                              }
                              className="min-h-11 border border-[#e5caca] px-3 py-2 text-xs font-semibold text-[#a52d2d] hover:bg-[#fff1f1] disabled:opacity-50"
                            >
                              {deletingCategoryId === category.id
                                ? "Deleting..."
                                : "Permanently Delete"}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
              </div>
            )}
          </div>
        </section>
      )}

      {selectedCategoryId !== null && (() => {
        const selectedCategory = categories.find(
          (category) => category.id === selectedCategoryId
        );

        if (!selectedCategory) return null;

        const categoryProducts = products.filter(
          (product) => product.category_id === selectedCategory.id
        );

        return (
          <section
            className="space-y-4 border border-[#e5e5e0] bg-[var(--surface-elevated)] p-4 sm:p-5"
            aria-label={selectedCategory.name + " products"}
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#777d81]">
                  Selected Collection
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold tracking-tight text-[#151719]">
                    {selectedCategory.name}
                  </h3>
                  <span className="border border-[#e5e5e0] px-2 py-1 text-[10px] font-semibold text-[#666b6e]">
                    {categoryProducts.length} Products
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#777d81]">
                  Manage products belonging to this collection.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter(String(selectedCategory.id));
                    setSearch("");
                    setStatusFilter("all");
                  }}
                  className={buttonSecondary}
                >
                  Filter All Products
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId(null)}
                  className={buttonSecondary}
                >
                  Close Panel
                </button>
              </div>
            </div>

            {categoryProducts.length === 0 ? (
              <div className="border border-dashed border-[#deded8] px-4 py-8 text-center">
                <p className="text-sm font-semibold text-[#17191b]">
                  No products in this category
                </p>
                <p className="mt-1 text-xs text-[#777d81]">
                  Add a product and assign it to {selectedCategory.name}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setForm((current) => ({
                      ...current,
                      category_id: String(selectedCategory.id),
                    }));
                    setFormOpen(true);
                  }}
                  className="mt-4 min-h-11 bg-[#141414] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#303030]"
                >
                  Add Product to Category
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {categoryProducts.map((product) => (
                  <article
                    key={product.id}
                    className="flex flex-col gap-3 border border-[#e7e7e1] p-3 sm:flex-row sm:items-center"
                  >
                    <div className="h-20 w-16 shrink-0 overflow-hidden bg-[#f1f1ed]">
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
                        <span className={
                          product.is_active
                            ? "bg-[#edf7ef] px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-[#28713b]"
                            : "bg-[#f0f0ed] px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-[#666b6e]"
                        }>
                          {product.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-[#777d81]">
                        {product.slug}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#17191b]">
                        {formatPKR(product.price_pkr)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      <button
                        type="button"
                        onClick={() => openProductEditor(product)}
                        className={buttonSecondary}
                      >
                        Edit
                      </button>

                      {product.is_active ? (
                        <button
                          type="button"
                          onClick={() => void removeProduct(product)}
                          disabled={removingProductId === product.id}
                          className="min-h-11 border border-[#e5caca] px-3 py-2 text-xs font-semibold text-[#a52d2d] hover:bg-[#fff1f1] disabled:opacity-50"
                        >
                          {removingProductId === product.id ? "Archiving..." : "Archive"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void reactivateProduct(product)}
                          disabled={restoringProductId === product.id}
                          className="min-h-11 border border-[#b9ddc4] px-3 py-2 text-xs font-semibold text-[#216638] hover:bg-[#f0faf3] disabled:opacity-50"
                        >
                          {restoringProductId === product.id ? "Restoring..." : "Reactivate"}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => void permanentlyDeleteProduct(product)}
                        disabled={
                          permanentlyDeletingProductId === product.id ||
                          removingProductId === product.id ||
                          restoringProductId === product.id
                        }
                        className="min-h-11 border border-[#a52d2d] px-3 py-2 text-xs font-semibold text-[#a52d2d] hover:bg-[#fff1f1] disabled:opacity-50"
                      >
                        {permanentlyDeletingProductId === product.id
                          ? "Deleting..."
                          : "Permanently Delete"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        );
      })()}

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
          className="space-y-7 border border-[#e5e5e0] bg-[var(--surface-elevated)] p-5 sm:p-7"
        >
          <div className="flex flex-col justify-between gap-3 border-b border-[#e8e8e3] pb-5 sm:flex-row sm:items-start">
            <SectionHeading
              eyebrow={editingProductId ? "Catalogue Editor" : "New Catalogue Entry"}
              title={editingProductId ? "Edit Product" : "Create Product"}
              description={editingProductId
                ? "Update product details, product photography, pricing and purchasable variants."
                : "Add product information, photographs and purchasable variants."}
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
                  {categories
                    .filter((category) =>
                      category.is_active || String(category.id) === form.category_id
                    )
                    .map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}{!category.is_active ? " (Archived)" : ""}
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
                description={demoMode
                  ? "Choose local images to preview the gallery. They are not uploaded or saved."
                  : "Upload as many product images as needed. No fixed per-product image count."}
              />
              <span className="text-xs text-[#777d81]">
                JPG Â· PNG Â· WEBP Â· AVIF Â· Max 8 MB each
              </span>
            </div>

            <div className="mt-4 border border-dashed border-[#cfcfc8] bg-[#fafaf8] p-6 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center border border-[#e0e0d9] bg-[var(--surface-elevated)] text-xl">
                +
              </div>
              <p className="mt-3 text-sm font-semibold text-[#17191b]">
                Add product photography
              </p>
              <p className="mt-1 text-xs text-[#777d81]">
                {demoMode ? "Images stay in this browser preview only." : "Select multiple images. Each image uploads separately to Cloudinary."}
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
                      className="group overflow-hidden border border-[#e5e5e0] bg-[var(--surface-elevated)]"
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
                        className="h-10 w-11 cursor-pointer border border-[#deded8] bg-[var(--surface-elevated)] p-1"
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
                      className="w-full border border-[#e5caca] bg-[var(--surface-elevated)] px-3 py-2.5 text-xs font-semibold text-[#a52d2d] transition hover:bg-[#fff1f1] disabled:opacity-40"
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
              {saving ? "Saving Product..." : editingProductId ? "Save Product Changes" : "Create Product"}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4 border border-[#e5e5e0] bg-[var(--surface-elevated)] p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <SectionHeading
            eyebrow="Catalogue Overview"
            title="All Products"
            description={demoMode
              ? "Search and filter sample catalogue items. Preview edits remain local."
              : "Search and filter the products currently stored in your catalogue."}
          />
          <button
            type="button"
            onClick={() => {
              if (demoMode) {
                setMessage("Sample catalogue refreshed for this preview.");
                return;
              }
              void loadData();
            }}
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
            <option value="archived">Archived / Inactive</option>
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
                  <div className="mt-2 flex flex-wrap gap-2 sm:justify-end">
                    <button
                      type="button"
                      onClick={() => openProductEditor(product)}
                      className="min-h-11 border border-[var(--line)] px-3 text-xs font-semibold hover:border-[var(--ink)]"
                    >
                      {demoMode ? "Edit preview" : "Edit product"}
                    </button>
                    {product.is_active ? (
  <button
    type="button"
    onClick={() => void removeProduct(product)}
    disabled={removingProductId === product.id}
    className="min-h-11 border border-[#e5caca] px-3 text-xs font-semibold text-[#a52d2d] hover:bg-[#fff1f1] disabled:opacity-50"
  >
    {removingProductId === product.id ? "Archiving..." : "Archive"}
  </button>
) : (
  <button
    type="button"
    onClick={() => void reactivateProduct(product)}
    disabled={restoringProductId === product.id}
    className="min-h-11 border border-[#b9ddc4] px-3 text-xs font-semibold text-[#216638] hover:bg-[#f0faf3] disabled:opacity-50"
  >
    {restoringProductId === product.id ? "Restoring..." : "Reactivate"}
  </button>
)}
                    <button
                      type="button"
                      onClick={() => void permanentlyDeleteProduct(product)}
                      disabled={permanentlyDeletingProductId === product.id || removingProductId === product.id || restoringProductId === product.id}
                      className="min-h-11 border border-[#a52d2d] px-3 text-xs font-semibold text-[#a52d2d] hover:bg-[#fff1f1] disabled:opacity-50"
                    >
                      {permanentlyDeletingProductId === product.id ? "Deleting..." : "Permanently Delete"}
                    </button>
                  </div>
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
