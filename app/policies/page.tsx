export default function PoliciesPage() {
  return (
    <div className="container-store py-12 max-w-3xl space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">Shipping, COD & Exchange Policy</h1>
      <section className="space-y-2 text-sm text-[#5b6168]">
        <h2 className="text-lg font-semibold text-[#123c32]">Cash on Delivery (COD)</h2>
        <p>
          Orders across Pakistan are dispatched with COD. Orders of PKR 6,000 or above ship free;
          orders below PKR 6,000 carry a flat PKR 250 delivery charge.
        </p>
      </section>
      <section className="space-y-2 text-sm text-[#5b6168]">
        <h2 className="text-lg font-semibold text-[#123c32]">Exchanges & Size Issues</h2>
        <p>
          Unwashed, unaltered items in original packaging are eligible for size exchange within 7
          days of delivery. Reference your <code className="text-[#123c32]">WS-...</code> order number.
        </p>
      </section>
    </div>
  );
}