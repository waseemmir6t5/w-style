
"use client";

import { useEffect, useId, useRef } from "react";

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function SizeGuideModal({
  open,
  onClose,
}: SizeGuideModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = closeButtonRef.current?.closest(
        '[role="dialog"]'
      );

      if (!dialog) return;

      const focusableElements = dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );

      const firstElement = focusableElements[0];
      const lastElement =
        focusableElements[focusableElements.length - 1];

      if (!firstElement || !lastElement) return;

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === lastElement
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);

      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  const measurements = [
    {
      number: "01",
      title: "Chest",
      description:
        "Wrap the measuring tape around the fullest part of your chest. Keep the tape level and comfortably snug.",
    },
    {
      number: "02",
      title: "Waist",
      description:
        "Measure around your natural waistline without pulling the tape too tight.",
    },
    {
      number: "03",
      title: "Length",
      description:
        "Measure from the highest point of your shoulder down to your desired garment length.",
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-2 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-y-auto overscroll-contain border border-[var(--line)] bg-[var(--surface-elevated)] text-[var(--ink)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--line)] p-5 sm:gap-5 sm:p-8">
          <div className="min-w-0">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">
              W-STYLE / FIT GUIDE
            </p>

            <h2
              id={titleId}
              className="text-2xl font-bold leading-tight tracking-[-0.035em] sm:text-3xl"
            >
              Find Your Fit
            </h2>

            <p
              id={descriptionId}
              className="mt-3 max-w-sm text-xs leading-6 text-[var(--muted)]"
            >
              A better fit starts with accurate measurements.
              Follow these simple guidelines before choosing your size.
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="flex h-10 w-10 shrink-0 items-center justify-center border border-[var(--line)] text-xl text-[var(--ink)] transition-colors hover:bg-[var(--surface-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            ×
          </button>
        </div>

        {/* Measuring Instructions */}
        <div className="min-w-0 px-5 sm:px-8">
          <div className="flex items-center justify-between border-b border-[var(--line)] py-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
              How to Measure
            </p>

            <span className="text-[10px] uppercase tracking-wider text-[var(--muted)]">
              3 Easy Steps
            </span>
          </div>

          <div className="divide-y divide-[var(--line)]">
            {measurements.map((measurement) => (
              <div
                key={measurement.number}
                className="flex gap-4 py-5 sm:gap-5 sm:py-6"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-[var(--line)] text-[11px] font-semibold tabular-nums text-[var(--muted)]">
                  {measurement.number}
                </span>

                <div className="min-w-0 flex-1 pt-1">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.12em]">
                    {measurement.title}
                  </h3>

                  <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
                    {measurement.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Fit Note */}
        <div className="mx-5 border-t border-[var(--line)] py-5 sm:mx-8">
          <div className="border-l-2 border-[var(--ink)] bg-[var(--surface-soft)] px-4 py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em]">
              A Quick Fit Tip
            </p>

            <p className="mt-2 text-xs leading-6 text-[var(--muted)]">
              Keep the measuring tape straight and avoid measuring
              over bulky clothing. These are general measuring
              instructions, not verified garment measurements.
            </p>
          </div>

          <p className="mt-4 text-[11px] leading-6 text-[var(--muted)]">
            For the most accurate fit, compare your measurements
            with the actual garment specifications when available.
          </p>
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-[var(--line)] p-4 sm:px-8 sm:py-6">
          <button
            type="button"
            onClick={onClose}
            className="btn-primary min-h-14 w-full text-xs font-semibold uppercase tracking-[0.14em]"
          >
            Continue Shopping
          </button>
        </div>
      </section>
    </div>
  );
}
