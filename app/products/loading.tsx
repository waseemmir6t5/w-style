export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="h-6 w-48 animate-pulse rounded bg-neutral-200" />
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <div className="h-64 animate-pulse rounded bg-neutral-200" />
        <div className="h-64 animate-pulse rounded bg-neutral-200" />
        <div className="h-64 animate-pulse rounded bg-neutral-200" />
        <div className="h-64 animate-pulse rounded bg-neutral-200" />
      </div>
    </div>
  );
}
