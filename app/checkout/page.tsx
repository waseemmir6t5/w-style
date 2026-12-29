import { CodCheckoutForm } from "@/components/checkout/CodCheckoutForm";

export default function CheckoutPage() {
  return (
    <div className="container-store py-10 space-y-6">
      <div className="border-b border-[#e5e5e0] pb-4">
        <p className="text-xs uppercase tracking-widest text-[#5b6168]">Express Checkout</p>
        <h1 className="text-3xl font-bold tracking-tight mt-1">Cash on Delivery Checkout</h1>
      </div>
      <CodCheckoutForm />
    </div>
  );
}