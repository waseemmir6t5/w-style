"use client";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container-store py-24 text-center space-y-4">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="text-sm text-[#5b6168]">{error.message || "Unexpected rendering error."}</p>
      <button type="button" onClick={reset} className="btn-primary">
        Try Again
      </button>
    </div>
  );
}