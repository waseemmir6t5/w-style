"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Check, LoaderCircle, Pencil, RotateCcw, Trash2, Upload } from "lucide-react";
import {
  RUNWAY_ASSET_KINDS,
  RUNWAY_GENDERS,
  RUNWAY_SIZE_PROFILES,
  type RunwayAssetKind,
  type RunwayGender,
} from "@/lib/runway-assets";
import { RunwayDialog } from "@/components/runway/RunwayDialog";

interface ProductVariantOption {
  id: number;
  sku: string;
  size: string;
  color: string;
  stock_qty: number;
}

interface ProductOption {
  id: number;
  title: string;
  is_active: boolean;
  variants: ProductVariantOption[];
}

interface RunwayAssetRecord {
  id: number;
  asset_kind: RunwayAssetKind;
  display_name: string;
  description: string;
  gender: RunwayGender;
  size_profile: string | null;
  product_variant_id: number | null;
  asset_url: string;
  preview_image_url: string | null;
  original_file_name: string;
  measurement_data: Record<string, number | string>;
  animation_names: string[];
  is_active: boolean;
  sku: string | null;
  size: string | null;
  color: string | null;
  product_title: string | null;
  fit_review_reference: string;
  updated_at: string;
}

interface ApiPayload<T> {
  ok?: boolean;
  error?: string;
  assets?: T[];
  products?: ProductOption[];
}

const EMPTY_ASSETS: RunwayAssetRecord[] = [];
const AdminGlbViewer = dynamic(() => import("@/components/runway/RunwayThreeViewer"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-[var(--muted)]">Preparing model preview…</div>,
});

export function RunwayAssetManager() {
  const [assets, setAssets] = useState<RunwayAssetRecord[]>(EMPTY_ASSETS);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [kind, setKind] = useState<RunwayAssetKind>("avatar");
  const [gender, setGender] = useState<RunwayGender>("male");
  const [sizeProfile, setSizeProfile] = useState<string>("Medium");
  const [variantId, setVariantId] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [description, setDescription] = useState("");
  const [measurementJson, setMeasurementJson] = useState("{}");
  const [file, setFile] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState<File | null>(null);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [fitReviewConfirmed, setFitReviewConfirmed] = useState(false);
  const [fitReviewReference, setFitReviewReference] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [actionId, setActionId] = useState<number | null>(null);
  const [previewAsset, setPreviewAsset] = useState<RunwayAssetRecord | null>(null);
  const [editingAsset, setEditingAsset] = useState<RunwayAssetRecord | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editGender, setEditGender] = useState<RunwayGender>("male");
  const [editSizeProfile, setEditSizeProfile] = useState<string>("Medium");
  const [editVariantId, setEditVariantId] = useState("");
  const [editMeasurementJson, setEditMeasurementJson] = useState("{}");
  const [editFitReference, setEditFitReference] = useState("");
  const [editPreviewImage, setEditPreviewImage] = useState<File | null>(null);
  const [editRightsConfirmed, setEditRightsConfirmed] = useState(false);
  const [editFitReviewConfirmed, setEditFitReviewConfirmed] = useState(false);
  const [deleteAsset, setDeleteAsset] = useState<RunwayAssetRecord | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");

  async function fetchData(signal?: AbortSignal) {
    const [assetResponse, productResponse] = await Promise.all([
      fetch("/api/admin/runway-assets", { cache: "no-store", signal }),
      fetch("/api/admin/products", { cache: "no-store", signal }),
    ]);
    const [assetPayload, productPayload] = await Promise.all([
      assetResponse.json() as Promise<ApiPayload<RunwayAssetRecord>>,
      productResponse.json() as Promise<ApiPayload<ProductOption>>,
    ]);
    if (!assetResponse.ok || assetPayload.ok !== true || !Array.isArray(assetPayload.assets)) {
      throw new Error(assetPayload.error || "Could not load Runway asset records.");
    }
    if (!productResponse.ok || productPayload.ok !== true || !Array.isArray(productPayload.products)) {
      throw new Error(productPayload.error || "Could not load catalog variants.");
    }
    return { assets: assetPayload.assets, products: productPayload.products };
  }

  async function loadData(signal?: AbortSignal) {
    setError("");
    const data = await fetchData(signal);
    setAssets(data.assets);
    setProducts(data.products);
  }

  useEffect(() => {
    const controller = new AbortController();
    async function initialLoad() {
      try {
        const data = await fetchData(controller.signal);
        if (controller.signal.aborted) return;
        setAssets(data.assets);
        setProducts(data.products);
      } catch (caught) {
        if (caught instanceof Error && caught.name !== "AbortError") setError(caught.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void initialLoad();
    return () => controller.abort();
  }, []);

  const variants = products
    .filter((product) => product.is_active)
    .flatMap((product) =>
      product.variants.map((variant) => ({
        ...variant,
        product_title: product.title,
      }))
    );

  const previewModels = useMemo(() => {
    if (!previewAsset) return [];
    const compatible = assets.filter(
      (asset) =>
        asset.gender === previewAsset.gender &&
        asset.size_profile === previewAsset.size_profile
    );
    const avatar = previewAsset.asset_kind === "avatar"
      ? previewAsset
      : compatible.find((asset) => asset.asset_kind === "avatar" && asset.is_active);
    const animations = compatible.filter(
      (asset) =>
        asset.asset_kind === "animation" &&
        (asset.is_active || asset.id === previewAsset.id)
    );
    const selectedModel = previewAsset.asset_kind === "avatar" ||
      previewAsset.asset_kind === "animation"
      ? null
      : previewAsset;
    return [avatar, ...animations, selectedModel]
      .filter((asset): asset is RunwayAssetRecord => Boolean(asset))
      .filter((asset, index, list) => list.findIndex((entry) => entry.id === asset.id) === index)
      .map((asset) => ({
        asset_url: asset.asset_url,
        asset_kind: asset.asset_kind,
        display_name: asset.display_name,
      }));
  }, [assets, previewAsset]);

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setNotice("");
    if (!file) {
      setError("Choose a GLB file to upload.");
      return;
    }
    if (!rightsConfirmed) {
      setError("Confirm that W-Style has permission to use this model asset.");
      return;
    }
    if (!sizeProfile || !fitReviewConfirmed) {
      setError("Choose a reviewed model profile and confirm the fit review.");
      return;
    }
    if (fitReviewReference.trim().length < 3) {
      setError("Enter the approved measurement or fit-spec reference.");
      return;
    }
    if (displayName.trim().length < 2) {
      setError("Enter a name for this model asset.");
      return;
    }
    if ((kind === "garment" || kind === "accessory") && !variantId) {
      setError("Choose the exact catalog variant this garment/accessory model represents.");
      return;
    }

    const formData = new FormData();
    formData.set("file", file);
    formData.set("asset_kind", kind);
    formData.set("gender", gender);
    formData.set("rights_confirmed", "true");
    formData.set("fit_review_confirmed", "true");
    formData.set("fit_review_reference", fitReviewReference.trim());
    formData.set("size_profile", sizeProfile);
    formData.set("display_name", displayName.trim());
    formData.set("description", description.trim());
    formData.set("measurement_data", measurementJson.trim() || "{}");
    if (kind === "garment" || kind === "accessory") formData.set("product_variant_id", variantId);
    if (previewImage) formData.set("preview_image", previewImage);

    setUploading(true);
    try {
      const response = await fetch("/api/admin/runway-assets", {
        method: "POST",
        body: formData,
      });
      const payload = (await response.json()) as ApiPayload<RunwayAssetRecord> & { asset?: RunwayAssetRecord };
      if (!response.ok || payload.ok !== true || !payload.asset) {
        throw new Error(payload.error || "Runway asset upload failed.");
      }
      setFile(null);
      setRightsConfirmed(false);
      setFitReviewConfirmed(false);
      setFitReviewReference("");
      setDisplayName("");
      setDescription("");
      setMeasurementJson("{}");
      setPreviewImage(null);
      form.reset();
      await loadData();
      setNotice("GLB uploaded inactive. Preview its alignment and fit, then activate it when approved.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Runway asset upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function setActive(asset: RunwayAssetRecord, isActive: boolean) {
    setActionId(asset.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/runway-assets/${asset.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: isActive }),
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || payload.ok !== true) {
        throw new Error(payload.error || "Could not update asset status.");
      }
      await loadData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update asset status.");
    } finally {
      setActionId(null);
    }
  }

  async function removeAsset(asset: RunwayAssetRecord) {
    setDeleteAsset(asset);
    setDeleteConfirmation("");
  }

  async function confirmPermanentDelete() {
    if (!deleteAsset || deleteConfirmation.trim() !== deleteAsset.display_name) return;
    const asset = deleteAsset;
    setActionId(asset.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/runway-assets/${asset.id}`, { method: "DELETE" });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || payload.ok !== true) {
        throw new Error(payload.error || "Could not remove asset.");
      }
      setDeleteAsset(null);
      setDeleteConfirmation("");
      await loadData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not remove asset.");
    } finally {
      setActionId(null);
    }
  }

  async function removePreviewImage(asset: RunwayAssetRecord) {
    if (!asset.preview_image_url) return;
    if (!window.confirm(`Remove the reference image for ${asset.display_name}?`)) return;
    setActionId(asset.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/runway-assets/${asset.id}/image`, { method: "DELETE" });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || payload.ok !== true) throw new Error(payload.error || "Could not remove preview image.");
      if (previewAsset?.id === asset.id) setPreviewAsset({ ...asset, preview_image_url: null });
      if (editingAsset?.id === asset.id) setEditingAsset({ ...asset, preview_image_url: null });
      await loadData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not remove preview image.");
    } finally {
      setActionId(null);
    }
  }

  function describeAsset(asset: RunwayAssetRecord) {
    if (asset.asset_kind === "avatar" || asset.asset_kind === "animation") {
      return `${asset.display_name} · ${asset.gender} ${asset.asset_kind} · ${asset.size_profile}`;
    }
    return `${asset.display_name} · ${asset.gender} · ${asset.product_title ?? "Catalog item"} · ${asset.size ?? "variant"} ${asset.color ?? ""} · ${asset.sku ?? ""} · ${asset.size_profile} profile`;
  }

  function beginEdit(asset: RunwayAssetRecord) {
    setEditingAsset(asset);
    setEditName(asset.display_name);
    setEditDescription(asset.description);
    setEditGender(asset.gender);
    setEditSizeProfile(asset.size_profile ?? "Medium");
    setEditVariantId(asset.product_variant_id ? String(asset.product_variant_id) : "");
    setEditMeasurementJson(JSON.stringify(asset.measurement_data ?? {}, null, 2));
    setEditFitReference(asset.fit_review_reference);
    setEditPreviewImage(null);
    setEditRightsConfirmed(false);
    setEditFitReviewConfirmed(false);
  }

  async function saveAssetEdits(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingAsset) return;
    const needsVariant = editingAsset.asset_kind === "garment" || editingAsset.asset_kind === "accessory";
    if (needsVariant && !editVariantId) {
      setError("Choose the exact product variant for this model.");
      return;
    }
    let measurementData: unknown;
    try {
      measurementData = JSON.parse(editMeasurementJson);
    } catch {
      setError("Measurements must be valid JSON.");
      return;
    }
    const metadataChanged =
      editName.trim() !== editingAsset.display_name ||
      editDescription.trim() !== editingAsset.description ||
      editGender !== editingAsset.gender ||
      editSizeProfile !== editingAsset.size_profile ||
      (needsVariant ? Number(editVariantId) : null) !== editingAsset.product_variant_id ||
      JSON.stringify(measurementData) !== JSON.stringify(editingAsset.measurement_data) ||
      editFitReference.trim() !== editingAsset.fit_review_reference;
    if ((metadataChanged || editPreviewImage) && !editRightsConfirmed) {
      setError("Confirm that W-Style still has permission to use this asset.");
      return;
    }
    if (metadataChanged && !editFitReviewConfirmed) {
      setError("Confirm that the updated measurements and profile mapping were reviewed.");
      return;
    }
    if (!metadataChanged && !editPreviewImage) {
      setError("Make a change before saving.");
      return;
    }
    setActionId(editingAsset.id);
    setError("");
    setNotice("");
    let imageWarning = "";
    try {
      if (metadataChanged) {
        const response = await fetch(`/api/admin/runway-assets/${editingAsset.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            display_name: editName,
            description: editDescription,
            gender: editGender,
            size_profile: editSizeProfile,
            product_variant_id: needsVariant ? Number(editVariantId) : null,
            measurement_data: measurementData,
            fit_review_reference: editFitReference,
            fit_review_confirmed: true,
            rights_confirmed: true,
          }),
        });
        const payload = (await response.json()) as { ok?: boolean; error?: string };
        if (!response.ok || payload.ok !== true) {
          throw new Error(payload.error || "Could not update the asset.");
        }
      }
      if (editPreviewImage) {
        const imageData = new FormData();
        imageData.set("preview_image", editPreviewImage);
        imageData.set("rights_confirmed", "true");
        const imageResponse = await fetch(`/api/admin/runway-assets/${editingAsset.id}/image`, {
          method: "POST",
          body: imageData,
        });
        const imagePayload = (await imageResponse.json()) as { ok?: boolean; error?: string; warning?: string };
        if (!imageResponse.ok || imagePayload.ok !== true) {
          throw new Error(imagePayload.error || "Could not replace the preview image.");
        }
        imageWarning = imagePayload.warning ?? "";
      }
      setEditingAsset(null);
      setEditPreviewImage(null);
      await loadData();
      if (metadataChanged) {
        setNotice(
          imageWarning
            ? `Asset details saved inactive. Preview and reactivate it after reviewing the updated mapping. ${imageWarning}`
            : "Asset details saved inactive. Preview and reactivate it after reviewing the updated mapping."
        );
      } else {
        setNotice(imageWarning || "Preview image updated.");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update the asset.");
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="store-eyebrow">Admin / Runway assets</p>
        <h2 className="text-2xl font-semibold">3D try-on assets</h2>
        <p className="max-w-3xl text-sm leading-6 text-[var(--muted)]">
          Register GLB 2.0 avatars and exact variant garment/accessory meshes. A 2D reference image is not a rigged model.
          Activate an asset only after checking its scale, origin, orientation, materials, and fit in a 3D tool.
        </p>
      </header>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
        <form onSubmit={handleUpload} className="space-y-4 border border-[var(--line)] bg-[var(--surface-elevated)] p-4 sm:p-5">
          <h3 className="text-base font-semibold">Upload approved GLB</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-semibold">
              Asset type
              <select value={kind} onChange={(event) => {
                const nextKind = RUNWAY_ASSET_KINDS.find((value) => value === event.target.value);
                if (nextKind) setKind(nextKind);
                setVariantId("");
              }} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
                <option value="avatar">Avatar profile</option>
                <option value="animation">Animation clip</option>
                <option value="garment">Garment for a variant</option>
                <option value="accessory">Accessory/shoe for a variant</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-semibold">
              Model profile
              <select value={gender} onChange={(event) => {
                const nextGender = RUNWAY_GENDERS.find((value) => value === event.target.value);
                if (nextGender) setGender(nextGender);
              }} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
                {RUNWAY_GENDERS.map((value) => <option key={value} value={value}>{value === "male" ? "Male" : "Female"}</option>)}
              </select>
            </label>
          </div>

          {(kind === "garment" || kind === "accessory") && (
            <label className="block space-y-1 text-xs font-semibold">
              Exact product variant
              <select value={variantId} onChange={(event) => setVariantId(event.target.value)} required className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
                <option value="">Select product · size · color · SKU</option>
                {variants.map((variant) => (
                  <option key={variant.id} value={variant.id}>
                    {variant.product_title} · {variant.size} · {variant.color} · {variant.sku}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block space-y-1 text-xs font-semibold">
            {kind === "avatar" ? "Avatar body-size profile" : kind === "animation" ? "Compatible avatar profile" : "Reviewed body profile for this exact variant"}
            <select value={sizeProfile} onChange={(event) => setSizeProfile(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
              {RUNWAY_SIZE_PROFILES.map((profile) => <option key={profile}>{profile}</option>)}
            </select>
          </label>

          <label className="block space-y-1 text-xs font-semibold">
            Asset name
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm"
            />
          </label>
          <label className="block space-y-1 text-xs font-semibold">
            Description
            <textarea
              rows={2}
              maxLength={1000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-2 text-sm"
            />
          </label>
          <label className="block space-y-1 text-xs font-semibold">
            Optional admin reference image (JPEG, PNG or WebP; max 8 MB)
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setPreviewImage(event.target.files?.[0] ?? null)}
              className="block min-h-11 w-full border border-[var(--line)] bg-[var(--surface)] p-2 text-xs file:mr-3 file:min-h-8 file:border-0 file:bg-[var(--ink)] file:px-3 file:font-semibold file:text-white"
            />
            <small className="font-normal text-[var(--muted)]">Reference only; this image is never rendered as the 3D model.</small>
          </label>
          <label className="block space-y-1 text-xs font-semibold">
            Measurements JSON (numbers or short text values)
            <textarea
              rows={4}
              required
              value={measurementJson}
              onChange={(event) => setMeasurementJson(event.target.value)}
              placeholder={'{"height_cm": 175, "chest_cm": 96}'}
              className="w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-2 font-mono text-xs"
            />
          </label>

          <label className="block space-y-1 text-xs font-semibold">
            {kind === "animation" ? "Animation GLB (must contain clips, max 50 MB)" : "GLB file (max 50 MB)"}
            <input
              type="file"
              accept=".glb,model/gltf-binary"
              required
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="block min-h-11 w-full border border-[var(--line)] bg-[var(--surface)] p-2 text-xs file:mr-3 file:min-h-8 file:border-0 file:bg-[var(--ink)] file:px-3 file:font-semibold file:text-white"
            />
          </label>
          <label className="flex items-start gap-3 border-t border-[var(--line)] pt-3 text-xs leading-5">
            <input type="checkbox" checked={rightsConfirmed} onChange={(event) => setRightsConfirmed(event.target.checked)} className="mt-1 h-4 w-4 accent-[var(--accent)]" />
            <span>I confirm W-Style has permission and any required model consent to store and display this asset.</span>
          </label>
          <label className="flex items-start gap-3 text-xs leading-5">
            <input type="checkbox" checked={fitReviewConfirmed} onChange={(event) => setFitReviewConfirmed(event.target.checked)} className="mt-1 h-4 w-4 accent-[var(--accent)]" />
            <span>I reviewed this model/profile or exact variant pairing against approved measurements and compatibility specs. For “Baby Small,” I confirm age-appropriate measurements and authorized child-specific assets if it denotes children’s sizing.</span>
          </label>
          <label className="block space-y-1 text-xs font-semibold">
            Measurement / fit-spec reference
            <input
              type="text"
              required
              minLength={3}
              maxLength={240}
              value={fitReviewReference}
              onChange={(event) => setFitReviewReference(event.target.value)}
              placeholder="Internal approved specification ID"
              className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm"
            />
          </label>
          <button type="submit" disabled={uploading || loading} className="btn-primary inline-flex min-h-11 w-full items-center justify-center gap-2 disabled:opacity-60">
            {uploading ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Upload size={16} aria-hidden="true" />}
            {uploading ? "Uploading…" : "Upload and register asset"}
          </button>
          <p className="text-xs leading-5 text-[var(--muted)]">
            Avatar and variant GLBs must use the same origin, units, and front direction. Catalog size labels do not automatically map to body profiles; every variant/profile pairing needs an explicit measurement review.
          </p>
        </form>

        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="store-eyebrow">Persisted asset registry</p>
              <h3 className="mt-2 text-lg font-semibold">Models, motions and variant meshes</h3>
            </div>
            <button type="button" onClick={() => { setLoading(true); void loadData().catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "Could not refresh assets.")).finally(() => setLoading(false)); }} className="btn-secondary inline-flex min-h-11 items-center gap-2">
              <RotateCcw size={15} aria-hidden="true" /> Refresh
            </button>
          </div>
          {loading && <p role="status" className="border border-[var(--line)] p-4 text-sm text-[var(--muted)]">Loading assets…</p>}
          {!loading && assets.length === 0 && (
            <p className="border border-dashed border-[var(--line-strong)] p-5 text-sm leading-6 text-[var(--muted)]">
              No verified GLB assets are registered. Customers can still explore the labeled procedural 3D demo, but exact garment appearance and fit remain unavailable until compatible assets and measurements are approved.
            </p>
          )}
          {assets.map((asset) => (
            <article key={asset.id} className="flex flex-wrap items-center justify-between gap-3 border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  {asset.asset_kind} · {asset.is_active ? "Active" : "Inactive / archived"}
                </p>
                <h4 className="mt-1 break-words text-sm font-semibold">{describeAsset(asset)}</h4>
                <p className="mt-1 truncate text-xs text-[var(--muted)]">{asset.original_file_name}</p>
                {asset.preview_image_url && (
                  <img
                    src={asset.preview_image_url}
                    alt={`${asset.display_name} reference`}
                    className="mt-2 h-16 w-16 border border-[var(--line)] object-cover"
                  />
                )}
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {asset.asset_kind === "animation"
                    ? `Clips: ${asset.animation_names.join(", ") || "none detected"}`
                    : `Measurements: ${Object.keys(asset.measurement_data).length} field(s)`}
                  {" · "}Fit spec: {asset.fit_review_reference}
                </p>
                {asset.description && <p className="mt-1 text-xs text-[var(--muted)]">{asset.description}</p>}
              </div>
              <div className="flex shrink-0 gap-2">
                <button type="button" onClick={() => setPreviewAsset(asset)} className="btn-secondary min-h-10">Preview</button>
                <button type="button" onClick={() => beginEdit(asset)} className="btn-secondary inline-flex min-h-10 items-center gap-2">
                  <Pencil size={14} aria-hidden="true" /> Edit
                </button>
                <button type="button" disabled={actionId === asset.id} onClick={() => void setActive(asset, !asset.is_active)} className="btn-secondary inline-flex min-h-10 items-center gap-2">
                  {actionId === asset.id ? <LoaderCircle size={14} className="animate-spin" aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}
                  {asset.is_active ? "Deactivate / Archive" : "Activate"}
                </button>
                <button type="button" disabled={actionId === asset.id} onClick={() => void removeAsset(asset)} aria-label={`Permanently delete ${asset.display_name}`} className="inline-flex min-h-10 items-center gap-2 border border-red-900/20 px-3 text-xs font-semibold text-red-900 hover:bg-red-50 disabled:opacity-60">
                  <Trash2 size={14} aria-hidden="true" /> Permanently delete
                </button>
              </div>
            </article>
          ))}
        </section>
      </section>

      {previewAsset && (
        <RunwayDialog
          title={`3D asset preview: ${previewAsset.original_file_name}`}
          onClose={() => setPreviewAsset(null)}
          className="w-full max-w-5xl p-4 sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="store-eyebrow">Admin / GLB inspection</p>
              <h3 className="mt-2 text-lg font-semibold">{describeAsset(previewAsset)}</h3>
              <p className="mt-1 text-xs text-[var(--muted)]">{previewAsset.description || "No description provided."}</p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {previewModels.some((asset) => asset.asset_kind === "avatar")
                  ? "Previewing the profile-compatible avatar with this selected asset. Validate alignment and fit before activation."
                  : "No active compatible avatar is registered; this is a mesh-only preview, not a fit preview."}
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">Fit review reference: {previewAsset.fit_review_reference}</p>
              {previewAsset.preview_image_url && (
                <img
                  src={previewAsset.preview_image_url}
                  alt={`${previewAsset.display_name} reference image`}
                  className="mt-3 h-20 w-20 border border-[var(--line)] object-cover"
                />
              )}
            </div>
            <button type="button" onClick={() => setPreviewAsset(null)} className="btn-secondary min-h-10">Close</button>
          </div>
          <div className="relative mt-4 h-[min(70vh,620px)] min-h-[420px] overflow-hidden border border-[var(--line)] bg-[#f6f4ef]">
            <AdminGlbViewer
              assets={previewModels}
              label={`3D preview of ${previewAsset.display_name}`}
            />
          </div>
        </RunwayDialog>
      )}

      {editingAsset && (
        <RunwayDialog
          title={`Edit ${editingAsset.display_name}`}
          onClose={() => setEditingAsset(null)}
          className="w-full max-w-3xl p-4 sm:p-6"
        >
          <form onSubmit={saveAssetEdits} className="space-y-4">
            <p className="text-xs leading-5 text-[var(--muted)]">
              Changing a profile or product mapping automatically deactivates the asset. Preview and reactivate it after review. Replace the GLB by uploading a new asset, then archive the old one.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-semibold">
                Asset name
                <input required minLength={2} maxLength={120} value={editName} onChange={(event) => setEditName(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm" />
              </label>
              <label className="space-y-1 text-xs font-semibold">
                Gender
                <select value={editGender} onChange={(event) => {
                  const nextGender = RUNWAY_GENDERS.find((value) => value === event.target.value);
                  if (nextGender) setEditGender(nextGender);
                }} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
                  {RUNWAY_GENDERS.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </label>
              <label className="space-y-1 text-xs font-semibold">
                Body profile
                <select value={editSizeProfile} onChange={(event) => setEditSizeProfile(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
                  {RUNWAY_SIZE_PROFILES.map((profile) => <option key={profile}>{profile}</option>)}
                </select>
              </label>
              {(editingAsset.asset_kind === "garment" || editingAsset.asset_kind === "accessory") && (
                <label className="space-y-1 text-xs font-semibold">
                  Exact catalog variant
                  <select required value={editVariantId} onChange={(event) => setEditVariantId(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
                    <option value="">Select product · size · color · SKU</option>
                    {variants.map((variant) => (
                      <option key={variant.id} value={variant.id}>
                        {variant.product_title} · {variant.size} · {variant.color} · {variant.sku}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <label className="block space-y-1 text-xs font-semibold">
              Description
              <textarea rows={2} maxLength={1000} value={editDescription} onChange={(event) => setEditDescription(event.target.value)} className="w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-2 text-sm" />
            </label>
            <div className="space-y-2">
              <p className="text-xs font-semibold">Admin reference image (never used as a model)</p>
              {editingAsset.preview_image_url && (
                <img
                  src={editingAsset.preview_image_url}
                  alt={`${editingAsset.display_name} reference`}
                  className="h-20 w-20 border border-[var(--line)] object-cover"
                />
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setEditPreviewImage(event.target.files?.[0] ?? null)}
                className="block min-h-11 w-full border border-[var(--line)] bg-[var(--surface)] p-2 text-xs file:mr-3 file:min-h-8 file:border-0 file:bg-[var(--ink)] file:px-3 file:font-semibold file:text-white"
              />
              {editingAsset.preview_image_url && (
                <button type="button" onClick={() => void removePreviewImage(editingAsset)} className="min-h-9 border border-red-900/20 px-3 text-xs font-semibold text-red-900">
                  Remove reference image
                </button>
              )}
            </div>
            <label className="block space-y-1 text-xs font-semibold">
              Measurements JSON
              <textarea rows={5} required value={editMeasurementJson} onChange={(event) => setEditMeasurementJson(event.target.value)} className="w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-2 font-mono text-xs" />
            </label>
            <label className="block space-y-1 text-xs font-semibold">
              Fit / rig compatibility reference
              <input required minLength={3} maxLength={240} value={editFitReference} onChange={(event) => setEditFitReference(event.target.value)} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm" />
            </label>
            <label className="flex items-start gap-3 text-xs leading-5">
              <input type="checkbox" checked={editRightsConfirmed} onChange={(event) => setEditRightsConfirmed(event.target.checked)} className="mt-1 h-4 w-4 accent-[var(--accent)]" />
              <span>I confirm W-Style still has the rights and required consent for this asset.</span>
            </label>
            <label className="flex items-start gap-3 text-xs leading-5">
              <input type="checkbox" checked={editFitReviewConfirmed} onChange={(event) => setEditFitReviewConfirmed(event.target.checked)} className="mt-1 h-4 w-4 accent-[var(--accent)]" />
              <span>I reviewed the updated measurements and compatibility mapping against the referenced specification.</span>
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingAsset(null)} className="btn-secondary min-h-11 px-4">Cancel</button>
              <button type="submit" disabled={actionId === editingAsset.id} className="btn-primary min-h-11 px-5">
                {actionId === editingAsset.id ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        </RunwayDialog>
      )}

      {deleteAsset && (
        <RunwayDialog
          title={`Permanently delete ${deleteAsset.display_name}?`}
          onClose={() => { setDeleteAsset(null); setDeleteConfirmation(""); }}
          className="w-full max-w-lg p-5 sm:p-6"
        >
          <p className="text-sm leading-6 text-[var(--muted)]">
            This irreversibly removes the database record, stored GLB, and its reference image. To retain an asset, cancel and use Deactivate / Archive instead.
          </p>
          <label className="mt-4 block space-y-2 text-xs font-semibold">
            Type <span className="font-bold">{deleteAsset.display_name}</span> to confirm
            <input value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} className="min-h-11 w-full border border-[var(--line)] px-3 text-sm" />
          </label>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => { setDeleteAsset(null); setDeleteConfirmation(""); }} className="btn-secondary min-h-11 px-4">Cancel</button>
            <button
              type="button"
              disabled={deleteConfirmation.trim() !== deleteAsset.display_name || actionId === deleteAsset.id}
              onClick={() => void confirmPermanentDelete()}
              className="min-h-11 border border-red-900 bg-red-900 px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              Permanently delete
            </button>
          </div>
        </RunwayDialog>
      )}

      {error && <p role="alert" className="border border-red-900/20 bg-red-50 p-3 text-sm text-red-900">{error}</p>}
      {notice && <p role="status" className="border border-emerald-900/20 bg-emerald-50 p-3 text-sm text-emerald-950">{notice}</p>}
    </div>
  );
}
