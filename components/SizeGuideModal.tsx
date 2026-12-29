"use client";

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function SizeGuideModal({ open, onClose }: SizeGuideModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Size guide"
        className="w-full max-w-md bg-white p-6 text-[#111315]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold">Size Guide</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
          <li>Chest: measure around the fullest part.</li>
          <li>Waist: measure around your natural waistline.</li>
          <li>Length: measure from the top of the shoulder downwards.</li>
        </ul>
        <button type="button" onClick={onClose} className="mt-5 w-full bg-[#111315] py-2 text-sm text-white">
          Close
        </button>
      </div>
    </div>
  );
}
