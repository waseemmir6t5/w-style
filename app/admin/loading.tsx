export default function AdminLoading() {
  return (
    <main className="container-store space-y-8 py-10" aria-label="Loading admin dashboard">
      <div className="animate-pulse space-y-3">
        <div className="h-3 w-28 bg-[var(--surface-soft)]" />
        <div className="h-9 w-64 max-w-full bg-[var(--surface-soft)]" />
        <div className="h-4 w-48 bg-[var(--surface-soft)]" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="border border-[var(--surface-soft)] bg-[var(--surface-elevated)] p-5">
            <div className="h-3 w-24 animate-pulse bg-[var(--surface-soft)]" />
            <div className="mt-4 h-8 w-20 animate-pulse bg-[var(--surface-soft)]" />
            <div className="mt-3 h-3 w-32 animate-pulse bg-[var(--surface-soft)]" />
          </div>
        ))}
      </div>

      <div className="space-y-4 border border-[var(--surface-soft)] bg-[var(--surface-elevated)] p-5">
        <div className="h-5 w-48 animate-pulse bg-[var(--surface-soft)]" />
        <div className="h-10 w-full animate-pulse bg-[var(--bg)]" />
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="h-12 w-full animate-pulse bg-[var(--bg)]" />
        ))}
      </div>
    </main>
  );
}