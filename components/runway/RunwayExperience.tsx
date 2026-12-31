"use client";

import {
  ArrowLeft,
  ArrowRight,
  Download,
  Heart,
  Minus,
  Play,
  ShoppingBag,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { PieceArtwork, RunwayFigure } from "./RunwayArt";
import { RunwayDialog } from "./RunwayDialog";
import { useSavedItems } from "@/components/SavedItemsProvider";
import {
  RUNWAY_LOOKS,
  RUNWAY_STORAGE_KEY,
  type PieceKind,
  type RunwayLook,
  type RunwayPiece,
} from "./runway-data";
import styles from "./RunwayExperience.module.css";

interface StylingBagItem {
  pieceId: string;
  lookId: string;
  name: string;
  kind: PieceKind;
  tone: string;
  colorName: string;
  size: string;
  pricePkr: number;
  bundleId: string | null;
}

type DialogState =
  | { kind: "look" }
  | { kind: "bag" }
  | { kind: "bundle" }
  | { kind: "piece"; pieceId: string }
  | null;

interface PointerStart {
  x: number;
  y: number;
  time: number;
  pointerType: string;
  dragged: boolean;
}

const OFFSETS = [-3, -2, -1, 0, 1, 2, 3];
const MONEY = new Intl.NumberFormat("en-PK", {
  style: "currency",
  currency: "PKR",
  maximumFractionDigits: 0,
});

function isStylingBagItem(value: unknown): value is StylingBagItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;

  if (
    typeof item.pieceId !== "string" ||
    typeof item.lookId !== "string" ||
    typeof item.name !== "string" ||
    typeof item.kind !== "string" ||
    !["jacket", "shirt", "kurta", "trousers", "shoes"].includes(item.kind) ||
    typeof item.tone !== "string" ||
    typeof item.colorName !== "string" ||
    typeof item.size !== "string" ||
    !["S", "M", "L", "XL"].includes(item.size) ||
    typeof item.pricePkr !== "number" ||
    !Number.isFinite(item.pricePkr) ||
    item.pricePkr < 0 ||
    (item.bundleId !== null && typeof item.bundleId !== "string")
  ) {
    return false;
  }

  const look = getLookById(item.lookId);
  const piece = look?.pieces.find((candidate) => candidate.id === item.pieceId);

  return Boolean(
    piece &&
      piece.name === item.name &&
      piece.kind === item.kind &&
      piece.tone === item.tone &&
      piece.colorName === item.colorName &&
      piece.pricePkr === item.pricePkr &&
      piece.sizes.some((size) => size === item.size) &&
      (item.bundleId === null || item.bundleId === item.lookId)
  );
}

function getLookById(lookId: string): RunwayLook | undefined {
  return RUNWAY_LOOKS.find((look) => look.id === lookId);
}

function getPiece(look: RunwayLook, pieceId: string): RunwayPiece | undefined {
  return look.pieces.find((piece) => piece.id === pieceId);
}

export function RunwayExperience() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [bag, setBag] = useState<StylingBagItem[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [storageEnabled, setStorageEnabled] = useState(true);
  const [storageNotice, setStorageNotice] = useState("");
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [bundleSizes, setBundleSizes] = useState<Record<string, string>>({});
  const [bundleError, setBundleError] = useState("");
  const [dialog, setDialog] = useState<DialogState>(null);
  const [autoplay, setAutoplay] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [stageVisible, setStageVisible] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [highlightedPiece, setHighlightedPiece] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const { looks: savedLooks, toggleLook, ready: savedItemsReady } = useSavedItems();

  const stageRef = useRef<HTMLElement>(null);
  const pieceRefs = useRef<Record<string, HTMLElement | null>>({});
  const pointerStartRef = useRef<PointerStart | null>(null);
  const ignoreClickUntilRef = useRef(0);
  const wheelAccumulationRef = useRef(0);
  const wheelLockedRef = useRef(false);
  const wheelUnlockRef = useRef<number | null>(null);

  const activeLook = RUNWAY_LOOKS[activeIndex];
  const dialogClose = useCallback(() => setDialog(null), []);

  useEffect(() => {
    let restoredItems: StylingBagItem[] | null = null;
    let restoredStorageEnabled = true;
    let restoredStorageNotice = "";

    try {
      const saved = window.localStorage.getItem(RUNWAY_STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.every(isStylingBagItem)) {
          restoredItems = parsed;
        } else {
          restoredStorageEnabled = false;
          restoredStorageNotice =
            "The saved styling bag could not be read, so this visit will not overwrite it."
        }
      }
    } catch {
      restoredStorageEnabled = false;
      restoredStorageNotice =
        "Your browser could not read local storage. The styling bag will last for this visit only."
    }

    const timer = window.setTimeout(() => {
      if (restoredItems) setBag(restoredItems);
      setStorageEnabled(restoredStorageEnabled);
      setStorageNotice(restoredStorageNotice);
      setStorageReady(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!storageReady || !storageEnabled) return;

    try {
      window.localStorage.setItem(RUNWAY_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      const timer = window.setTimeout(() => {
        setStorageEnabled(false);
        setStorageNotice(
          "Your browser could not save the styling bag. Your current list is still available for this visit."
        );
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [bag, storageEnabled, storageReady]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const observer = new IntersectionObserver(
      ([entry]) => setStageVisible(entry.isIntersecting),
      { threshold: 0.12 }
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => {
      setReducedMotion(preference.matches);
      if (preference.matches) setAutoplay(false);
    };

    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    const updateVisibility = () => setTabVisible(!document.hidden);
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(() => {
    if (!autoplay || reducedMotion || !stageVisible || !tabVisible || dialog) return;

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % RUNWAY_LOOKS.length);
    }, 6500);

    return () => window.clearInterval(timer);
  }, [autoplay, dialog, reducedMotion, stageVisible, tabVisible]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    function handleWheel(event: WheelEvent) {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) * 1.2) return;
      event.preventDefault();
      if (wheelLockedRef.current) return;

      wheelAccumulationRef.current += event.deltaX;
      if (Math.abs(wheelAccumulationRef.current) < 44) return;

      const direction = wheelAccumulationRef.current > 0 ? 1 : -1;
      wheelAccumulationRef.current = 0;
      wheelLockedRef.current = true;
      setAutoplay(false);
      setHighlightedPiece(null);
      setActiveIndex((current) => (current + direction + RUNWAY_LOOKS.length) % RUNWAY_LOOKS.length);
      wheelUnlockRef.current = window.setTimeout(() => {
        wheelLockedRef.current = false;
        wheelUnlockRef.current = null;
      }, 480);
    }

    stage.addEventListener("wheel", handleWheel, { passive: false });
    return () => stage.removeEventListener("wheel", handleWheel);
  }, []);

  useEffect(
    () => () => {
      if (wheelUnlockRef.current !== null) {
        window.clearTimeout(wheelUnlockRef.current);
      }
    },
    []
  );

  const navigateTo = useCallback((index: number) => {
    setAutoplay(false);
    setHighlightedPiece(null);
    setActiveIndex((index + RUNWAY_LOOKS.length) % RUNWAY_LOOKS.length);
  }, []);

  const moveBy = useCallback(
    (amount: number) => navigateTo(activeIndex + amount),
    [activeIndex, navigateTo]
  );

  function handleStageKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.target instanceof HTMLElement && event.target.closest("select")) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveBy(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      moveBy(1);
    }
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointerStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      time: Date.now(),
      pointerType: event.pointerType,
      dragged: false,
    };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLElement>) {
    const start = pointerStartRef.current;
    if (!start) return;

    const dx = Math.abs(event.clientX - start.x);
    const dy = Math.abs(event.clientY - start.y);
    if (dx > 8 && dx > dy) start.dragged = true;
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLElement>) {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    if (!start?.dragged) return;

    const dx = event.clientX - start.x;
    const distance = Math.abs(dx);
    const elapsed = Math.max(1, Date.now() - start.time);
    const velocity = distance / elapsed;
    const desktopFling = start.pointerType !== "touch" && velocity > 0.7;
    const steps = desktopFling ? 2 : 1;

    ignoreClickUntilRef.current = Date.now() + 450;
    moveBy(dx < 0 ? steps : -steps);
  }

  function handlePointerCancel() {
    pointerStartRef.current = null;
  }

  function openBundleDialog() {
    setBundleError("");
    setBundleSizes(
      Object.fromEntries(
        activeLook.pieces.map((piece) => [
          piece.id,
          bag.find((item) => item.pieceId === piece.id)?.size ?? "",
        ])
      )
    );
    setDialog({ kind: "bundle" });
  }

  function savePiece(piece: RunwayPiece, size: string, bundleId: string | null = null) {
    if (bag.some((item) => item.pieceId === piece.id)) {
      setAnnouncement(`${piece.name} is already in your styling bag.`);
      return;
    }

    const item: StylingBagItem = {
      pieceId: piece.id,
      lookId: activeLook.id,
      name: piece.name,
      kind: piece.kind,
      tone: piece.tone,
      colorName: piece.colorName,
      size,
      pricePkr: piece.pricePkr,
      bundleId,
    };

    setBag((current) => [...current, item]);
    setSelectedSizes((current) => ({ ...current, [piece.id]: size }));
    setAnnouncement(`${piece.name}, size ${size}, added to your local styling bag.`);
    window.setTimeout(() => {
      pieceRefs.current[piece.id]?.focus({ preventScroll: true });
    }, 0);
  }

  function handleAddBundle() {
    const missingChoice = activeLook.pieces.find(
      (piece) =>
        !bag.some((item) => item.pieceId === piece.id) && !bundleSizes[piece.id]
    );

    if (missingChoice) {
      setBundleError(`Choose a size for ${missingChoice.name} to continue.`);
      return;
    }

    setBag((current) => {
      const next = current.map((item) =>
        item.lookId === activeLook.id ? { ...item, bundleId: activeLook.id } : item
      );

      for (const piece of activeLook.pieces) {
        if (next.some((item) => item.pieceId === piece.id)) continue;
        const size = bundleSizes[piece.id];
        if (!size) continue;
        next.push({
          pieceId: piece.id,
          lookId: activeLook.id,
          name: piece.name,
          kind: piece.kind,
          tone: piece.tone,
          colorName: piece.colorName,
          size,
          pricePkr: piece.pricePkr,
          bundleId: activeLook.id,
        });
      }
      return next;
    });

    setAnnouncement(
      `${activeLook.name} saved as a full-look demo bundle with a 10 percent illustrative discount.`
    );
    setDialog(null);
  }

  function handleRemoveBagItem(pieceId: string) {
    setBag((current) => current.filter((item) => item.pieceId !== pieceId));
    setAnnouncement("Piece removed from your local styling bag.");
    window.setTimeout(() => {
      document.querySelector<HTMLElement>(".runway-dialog")?.focus({ preventScroll: true });
    }, 0);
  }

  function exportShortlist() {
    const lines = [
      "W-Style styling shortlist",
      "Demo only — not an order or checkout.",
      "",
      ...bag.map((item) => {
        const look = getLookById(item.lookId);
        return `${look?.name ?? "Runway look"} — ${item.name} (${item.colorName}), size ${item.size}: ${MONEY.format(item.pricePkr)}`;
      }),
      "",
      `Illustrative subtotal: ${MONEY.format(bagSubtotal)}`,
      `Illustrative full-look savings: ${MONEY.format(bundleSavings)}`,
      `Illustrative total: ${MONEY.format(bagSubtotal - bundleSavings)}`,
    ];
    const file = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "w-style-styling-shortlist.txt";
    document.body.appendChild(link);
    try {
      link.click();
    } finally {
      link.remove();
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function scrollToPiece(pieceId: string) {
    setHighlightedPiece(pieceId);
    setDialog(null);
    window.setTimeout(() => {
      pieceRefs.current[pieceId]?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "nearest",
        inline: "center",
      });
      pieceRefs.current[pieceId]?.focus({ preventScroll: true });
    }, 80);
  }

  const bagSubtotal = bag.reduce((total, item) => total + item.pricePkr, 0);
  const completeBundleIds = new Set(
    bag.flatMap((item) => item.bundleId ? [item.bundleId] : [])
  );
  const bundleSavings = Array.from(completeBundleIds).reduce((total, bundleId) => {
    const look = getLookById(bundleId);
    if (!look) return total;

    const items = bag.filter((item) => item.bundleId === bundleId);
    if (!look.pieces.every((piece) => items.some((item) => item.pieceId === piece.id))) {
      return total;
    }

    return total + Math.round(
      items.reduce((sum, item) => sum + item.pricePkr, 0) * 0.1
    );
  }, 0);

  const selectedPiece = dialog?.kind === "piece"
    ? getPiece(activeLook, dialog.pieceId)
    : undefined;

  return (
    <div className={styles.page}>
      <header className={styles.pageHeading}>
        <div>
          <p className={styles.eyebrow}>W-Style Styling Studio</p>
          <h1>Try the Look.</h1>
          <p className={styles.intro}>
            Six looks, styled head to toe. Tap a pin to see each piece.
          </p>
        </div>
        <button
          type="button"
          className={styles.bagButton}
          aria-label={`Open styling bag, ${bag.length} ${bag.length === 1 ? "piece" : "pieces"}`}
          onClick={() => setDialog({ kind: "bag" })}
        >
          <span className={styles.bagIconWrap}>
            <ShoppingBag aria-hidden="true" size={18} strokeWidth={1.7} />
            {bag.length > 0 && <span className={styles.bagCount}>{bag.length}</span>}
          </span>
          <span>Styling bag</span>
        </button>
      </header>

      <div className={styles.frame}>
        <section
          ref={stageRef}
          className={styles.stage}
          aria-label="Interactive W-Style runway"
          tabIndex={0}
          onKeyDown={handleStageKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
        >
          <div className={styles.stageMeta}>
            <span>{activeLook.edit}</span>
            <span className={styles.metaDivider} aria-hidden="true" />
            <span>{String(activeIndex + 1).padStart(2, "0")} / 06</span>
          </div>
          <p className={styles.stageLookName}>{activeLook.name}</p>
          <p className={styles.stageDescription}>{activeLook.description}</p>

          <div className={styles.horizon} aria-hidden="true" />
          <div className={styles.floor} aria-hidden="true" />

          <div className={styles.actors}>
            {OFFSETS.map((offset) => {
              const lookIndex = (activeIndex + offset + RUNWAY_LOOKS.length) % RUNWAY_LOOKS.length;
              const look = RUNWAY_LOOKS[lookIndex];
              const isActive = offset === 0;

              return (
                <button
                  type="button"
                  key={offset}
                  data-offset={offset}
                  className={styles.actor}
                  aria-label={
                    isActive
                      ? `View ${look.name} enlarged`
                      : `Bring ${look.name} to the front`
                  }
                  onClick={() => {
                    if (Date.now() < ignoreClickUntilRef.current) return;
                    if (isActive) {
                      setAutoplay(false);
                      setDialog({ kind: "look" });
                    } else {
                      navigateTo(lookIndex);
                    }
                  }}
                >
                  <span className={styles.actorShadow} aria-hidden="true" />
                  <RunwayFigure look={look} />
                </button>
              );
            })}
          </div>

          <p className={styles.dragHint}>
            <span aria-hidden="true">↔</span> Drag to explore <span>·</span> View the center look
          </p>

          <nav className={styles.desktopControls} aria-label="Runway controls">
            <button type="button" aria-label="Previous look" onClick={() => moveBy(-1)}>
              <ArrowLeft aria-hidden="true" size={18} />
            </button>
            <div className={styles.ticks}>
              {RUNWAY_LOOKS.map((look, index) => (
                <button
                  type="button"
                  key={look.id}
                  aria-label={`Go to look ${index + 1}: ${look.name}`}
                  aria-current={index === activeIndex ? "step" : undefined}
                  onClick={() => navigateTo(index)}
                >
                  <span aria-hidden="true" />
                  {index === activeIndex && <span className={styles.tickName}>{look.name}</span>}
                </button>
              ))}
            </div>
            <AutoplayToggle
              autoplay={autoplay}
              disabled={reducedMotion}
              onToggle={() => {
                if (!reducedMotion) setAutoplay((current) => !current);
              }}
            />
            <button type="button" aria-label="Next look" onClick={() => moveBy(1)}>
              <ArrowRight aria-hidden="true" size={18} />
            </button>
          </nav>

          <nav className={styles.mobileControls} aria-label="Runway controls">
            <button type="button" aria-label="Previous look" onClick={() => moveBy(-1)}>
              <ArrowLeft aria-hidden="true" size={17} />
            </button>
            <div className={styles.mobileProgress}>
              {RUNWAY_LOOKS.map((look, index) => (
                <button
                  type="button"
                  key={look.id}
                  aria-label={`Go to look ${index + 1}: ${look.name}`}
                  aria-current={index === activeIndex ? "step" : undefined}
                  onClick={() => navigateTo(index)}
                >
                  <span aria-hidden="true" />
                </button>
              ))}
            </div>
            <AutoplayToggle
              autoplay={autoplay}
              disabled={reducedMotion}
              compact
              onToggle={() => {
                if (!reducedMotion) setAutoplay((current) => !current);
              }}
            />
            <button type="button" aria-label="Next look" onClick={() => moveBy(1)}>
              <ArrowRight aria-hidden="true" size={17} />
            </button>
          </nav>
          <p className={styles.visuallyHidden} aria-live="polite" aria-atomic="true">
            Look {activeIndex + 1} of {RUNWAY_LOOKS.length}: {activeLook.name}
          </p>
        </section>

        <aside className={styles.panel} aria-labelledby="runway-piece-heading">
          <div className={styles.panelHeader}>
            <div>
              <p className={styles.panelEyebrow}>{activeLook.edit}</p>
              <h2 id="runway-piece-heading">In this look</h2>
            </div>
            <span className={styles.pieceCount}>03 pieces</span>
          </div>
          <p className={styles.panelLookName}>{activeLook.name}</p>
          <button
            type="button"
            aria-pressed={savedLooks.some((look) => look.id === activeLook.id)}
            disabled={!savedItemsReady}
            onClick={() =>
              toggleLook({
                id: activeLook.id,
                name: activeLook.name,
                edit: activeLook.edit,
              })
            }
            className="mb-4 inline-flex min-h-11 items-center gap-2 border border-[var(--line)] px-3 text-xs font-semibold transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-wait disabled:opacity-60"
          >
            <Heart
              aria-hidden="true"
              size={16}
              fill={savedLooks.some((look) => look.id === activeLook.id) ? "currentColor" : "none"}
            />
            {savedLooks.some((look) => look.id === activeLook.id) ? "Saved look" : "Save look"}
          </button>

          <div className={styles.pieceList}>
            {activeLook.pieces.map((piece, index) => {
              const existing = bag.find((item) => item.pieceId === piece.id);
              const selectedSize = selectedSizes[piece.id] ?? "";
              const isHighlighted = highlightedPiece === piece.id;

              return (
                <article
                  id={`runway-piece-${piece.id}`}
                  key={piece.id}
                  tabIndex={-1}
                  ref={(element) => {
                    pieceRefs.current[piece.id] = element;
                  }}
                  className={`${styles.pieceCard} ${isHighlighted ? styles.pieceHighlighted : ""}`}
                >
                  <div className={styles.pieceImage}>
                    <PieceArtwork kind={piece.kind} tone={piece.tone} />
                    <span className={styles.pieceNumber}>{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <div className={styles.pieceInfo}>
                    <h3>{piece.name}</h3>
                    <p>{piece.colorName}</p>
                    <strong>{MONEY.format(piece.pricePkr)}</strong>
                  </div>
                  {existing ? (
                    <span className={styles.addedLabel} aria-label={`Added in size ${existing.size}`}>
                      Added <span>{existing.size}</span>
                    </span>
                  ) : (
                    <>
                      <div className={styles.desktopPieceControls}>
                        <label className={styles.visuallyHidden} htmlFor={`size-${piece.id}`}>
                          Choose size for {piece.name}
                        </label>
                        <select
                          id={`size-${piece.id}`}
                          value={selectedSize}
                          onChange={(event) =>
                            setSelectedSizes((current) => ({
                              ...current,
                              [piece.id]: event.target.value,
                            }))
                          }
                        >
                          <option value="">Size</option>
                          {piece.sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                        </select>
                        <button
                          type="button"
                          className={styles.addPieceButton}
                          disabled={!selectedSize}
                          aria-label={`Add ${piece.name}${selectedSize ? `, size ${selectedSize}` : ""} to styling bag`}
                          onClick={() => savePiece(piece, selectedSize)}
                        >
                          <ShoppingBag aria-hidden="true" size={16} />
                        </button>
                      </div>
                      <div className={styles.mobilePieceControls}>
                        <button
                          type="button"
                          className={styles.mobileChooseSize}
                          onClick={() => setDialog({ kind: "piece", pieceId: piece.id })}
                        >
                          Choose size
                        </button>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>

          <div className={styles.panelActions}>
            <button type="button" className={styles.bundleButton} onClick={openBundleDialog}>
              <span>Add the full look</span>
              <span>Save 10%</span>
            </button>
            <p className={styles.demoNote}>
              Demo styling bag only. Prices and sizes are illustrative; nothing is sent to checkout.
            </p>
            {storageNotice && <p className={styles.storageNotice} role="status">{storageNotice}</p>}
          </div>
        </aside>
      </div>

      <p className={styles.visuallyHidden} role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>

      {dialog?.kind === "look" && (
        <RunwayDialog
          title={`${activeLook.name}, enlarged look`}
          onClose={dialogClose}
          className={styles.lookDialog}
        >
          <div className={styles.lookDialogHeader}>
            <div>
              <p>{activeLook.edit}</p>
              <h2>{activeLook.name}</h2>
            </div>
            <button type="button" className={styles.closeButton} aria-label="Close enlarged look" onClick={dialogClose}>
              <X aria-hidden="true" size={20} />
            </button>
          </div>
          <div className={styles.lookDialogContent}>
            <div className={styles.enlargedFigure}>
              <RunwayFigure look={activeLook} alt={`${activeLook.name}: ${activeLook.description}`} />
              {activeLook.pieces.map((piece, index) => (
                <button
                  type="button"
                  key={piece.id}
                  className={styles.pin}
                  style={{ left: `${piece.pin.x}%`, top: `${piece.pin.y}%` }}
                  aria-label={`View piece ${index + 1}: ${piece.name}`}
                  onClick={() => scrollToPiece(piece.id)}
                >
                  {index + 1}
                </button>
              ))}
            </div>
            <div className={styles.lookDialogDetails}>
              <p>{activeLook.description}</p>
              <p className={styles.pinHelp}>Select a numbered pin to find the matching piece.</p>
              {activeLook.pieces.map((piece, index) => (
                <button
                  type="button"
                  key={piece.id}
                  className={styles.lookPieceLink}
                  onClick={() => scrollToPiece(piece.id)}
                >
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <span>{piece.name}</span>
                  <ArrowRight aria-hidden="true" size={16} />
                </button>
              ))}
            </div>
          </div>
        </RunwayDialog>
      )}

      {dialog?.kind === "piece" && selectedPiece && (
        <RunwayDialog
          title={`Choose a size for ${selectedPiece.name}`}
          onClose={dialogClose}
          className={styles.sizeDialog}
        >
          <div className={styles.dialogTopline}>
            <div>
              <p className={styles.dialogEyebrow}>The {activeLook.edit}</p>
              <h2>{selectedPiece.name}</h2>
              <p>{selectedPiece.colorName} · {MONEY.format(selectedPiece.pricePkr)}</p>
            </div>
            <button type="button" className={styles.closeButton} aria-label="Close size selector" onClick={dialogClose}>
              <X aria-hidden="true" size={20} />
            </button>
          </div>
          <div className={styles.sizeChoices}>
            {selectedPiece.sizes.map((size) => (
              <button
                type="button"
                key={size}
                className={styles.sizeChoice}
                onClick={() => {
                  savePiece(selectedPiece, size);
                  setDialog(null);
                }}
              >
                {size}
              </button>
            ))}
          </div>
          <p className={styles.demoNote}>Sample sizes for this local demo; not live stock information.</p>
        </RunwayDialog>
      )}

      {dialog?.kind === "bundle" && (
        <RunwayDialog
          title={`Add the ${activeLook.name} full look`}
          onClose={dialogClose}
          className={styles.bundleDialog}
        >
          <div className={styles.dialogTopline}>
            <div>
              <p className={styles.dialogEyebrow}>{activeLook.edit} · 10% demo saving</p>
              <h2>Add the full look</h2>
              <p>Choose a size for each piece. Existing pieces will not be duplicated.</p>
            </div>
            <button type="button" className={styles.closeButton} aria-label="Close full-look selector" onClick={dialogClose}>
              <X aria-hidden="true" size={20} />
            </button>
          </div>
          <div className={styles.bundleChoices}>
            {activeLook.pieces.map((piece) => {
              const existing = bag.find((item) => item.pieceId === piece.id);
              return (
                <div className={styles.bundleChoice} key={piece.id}>
                  <div className={styles.bundlePieceArt}>
                    <PieceArtwork kind={piece.kind} tone={piece.tone} />
                  </div>
                  <div className={styles.bundlePieceInfo}>
                    <strong>{piece.name}</strong>
                    <span>{piece.colorName} · {MONEY.format(piece.pricePkr)}</span>
                  </div>
                  {existing ? (
                    <span className={styles.bundleExisting}>In bag · {existing.size}</span>
                  ) : (
                    <>
                      <label className={styles.visuallyHidden} htmlFor={`bundle-size-${piece.id}`}>
                        Choose size for {piece.name}
                      </label>
                      <select
                        id={`bundle-size-${piece.id}`}
                        value={bundleSizes[piece.id] ?? ""}
                        onChange={(event) => {
                          setBundleError("");
                          setBundleSizes((current) => ({
                            ...current,
                            [piece.id]: event.target.value,
                          }));
                        }}
                      >
                        <option value="">Size</option>
                        {piece.sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                      </select>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          {bundleError && <p className={styles.bundleError} role="alert">{bundleError}</p>}
          <div className={styles.bundleSummary}>
            <span>Illustrative look total</span>
            <strong>{MONEY.format(activeLook.pieces.reduce((total, piece) => total + piece.pricePkr, 0) * 0.9)}</strong>
            <small>Includes an illustrative 10% discount. No real order is created.</small>
          </div>
          <button type="button" className={styles.confirmBundle} onClick={handleAddBundle}>
            Add selected pieces to styling bag
          </button>
        </RunwayDialog>
      )}

      {dialog?.kind === "bag" && (
        <RunwayDialog
          title="Your styling bag"
          onClose={dialogClose}
          className={styles.bagDialog}
        >
          <div className={styles.dialogTopline}>
            <div>
              <p className={styles.dialogEyebrow}>Saved on this device only</p>
              <h2>Styling bag <span>({bag.length})</span></h2>
              <p>This is a local styling shortlist, not your store cart or a checkout.</p>
            </div>
            <button type="button" className={styles.closeButton} aria-label="Close styling bag" onClick={dialogClose}>
              <X aria-hidden="true" size={20} />
            </button>
          </div>
          {storageNotice && <p className={styles.storageNotice} role="status">{storageNotice}</p>}
          {bag.length === 0 ? (
            <div className={styles.emptyBag}>
              <ShoppingBag aria-hidden="true" size={28} strokeWidth={1.4} />
              <p>Your styling shortlist is empty.</p>
              <span>Choose a look and save pieces here.</span>
            </div>
          ) : (
            <>
              <div className={styles.bagItems}>
                {bag.map((item) => {
                  const look = getLookById(item.lookId);
                  return (
                    <article className={styles.bagItem} key={item.pieceId}>
                      <div className={styles.bagItemArt}>
                        <PieceArtwork kind={item.kind} tone={item.tone} />
                      </div>
                      <div className={styles.bagItemDetails}>
                        <span>{look?.name ?? "Runway look"}</span>
                        <strong>{item.name}</strong>
                        <small>{item.colorName} · Size {item.size}</small>
                      </div>
                      <div className={styles.bagItemPrice}>
                        <strong>{MONEY.format(item.pricePkr)}</strong>
                        <button
                          type="button"
                          aria-label={`Remove ${item.name} from styling bag`}
                          onClick={() => handleRemoveBagItem(item.pieceId)}
                        >
                          <Minus aria-hidden="true" size={14} /> Remove
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
              <div className={styles.bagSummary}>
                <div><span>Illustrative subtotal</span><strong>{MONEY.format(bagSubtotal)}</strong></div>
                <div><span>Full-look savings</span><strong>−{MONEY.format(bundleSavings)}</strong></div>
                <div className={styles.bagTotal}><span>Illustrative total</span><strong>{MONEY.format(bagSubtotal - bundleSavings)}</strong></div>
              </div>
              <button type="button" className={styles.exportButton} onClick={exportShortlist}>
                <Download aria-hidden="true" size={16} />
                Export styling shortlist
              </button>
            </>
          )}
        </RunwayDialog>
      )}
    </div>
  );
}

function AutoplayToggle({
  autoplay,
  disabled,
  compact = false,
  onToggle,
}: {
  autoplay: boolean;
  disabled: boolean;
  compact?: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={autoplay}
      aria-label={disabled ? "Autoplay unavailable while reduced motion is enabled" : `Autoplay ${autoplay ? "on" : "off"}`}
      title={disabled ? "Autoplay is disabled by your reduced-motion preference" : undefined}
      disabled={disabled}
      className={`${styles.autoplayToggle} ${compact ? styles.autoplayCompact : ""} ${autoplay ? styles.autoplayOn : ""}`}
      onClick={onToggle}
    >
      <span className={styles.autoplayLabel}>{autoplay ? "On" : "Auto"}</span>
      <span className={styles.autoplayTrack} aria-hidden="true">
        <span />
      </span>
      <Play aria-hidden="true" className={styles.autoplayIcon} size={12} />
    </button>
  );
}