
export function AnnouncementBar() {
  return (
    <div
      role="region"
      aria-label="Shipping announcement"
      className="relative w-full overflow-hidden bg-[var(--accent-dark)] px-3 py-2.5 text-center text-white sm:px-4"
    >
      <p className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-[9px] font-medium uppercase tracking-[0.12em] sm:text-[11px] sm:tracking-[0.16em]">
        <span className="text-white/75">Complimentary delivery</span>

        <span
          aria-hidden="true"
          className="hidden h-3 w-px bg-[var(--surface-elevated)]/30 sm:block"
        />

        <span>
          Cash on Delivery shipping across Pakistan
        </span>

        <span
          aria-hidden="true"
          className="hidden h-3 w-px bg-[var(--surface-elevated)]/30 sm:block"
        />

        <span className="font-semibold text-white">
          Orders PKR 6,000+
        </span>

        <span className="text-white/50">·</span>

        <span className="text-white/75">
          Flat PKR 250 below
        </span>
      </p>
    </div>
  );
}
