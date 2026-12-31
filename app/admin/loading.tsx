export default function AdminLoading() {
  return (
    <main className="container-store space-y-8 py-10" aria-label="Loading admin dashboard">
      <div className="animate-pulse space-y-3">
        <div className="h-3 w-28 bg-[#E9E5DC]" />
        <div className="h-9 w-64 max-w-full bg-[#E9E5DC]" />
        <div className="h-4 w-48 bg-[#E9E5DC]" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="border border-[#E9E5DC] bg-white p-5">
            <div className="h-3 w-24 animate-pulse bg-[#E9E5DC]" />
            <div className="mt-4 h-8 w-20 animate-pulse bg-[#E9E5DC]" />
            <div className="mt-3 h-3 w-32 animate-pulse bg-[#E9E5DC]" />
          </div>
        ))}
      </div>

      <div className="space-y-4 border border-[#E9E5DC] bg-white p-5">
        <div className="h-5 w-48 animate-pulse bg-[#E9E5DC]" />
        <div className="h-10 w-full animate-pulse bg-[#F4F0E8]" />
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="h-12 w-full animate-pulse bg-[#F4F0E8]" />
        ))}
      </div>
    </main>
  );
}