import Link from "next/link";
import { ArrowLeft, ShieldCheck, Truck } from "lucide-react";
import { CodCheckoutForm } from "@/components/checkout/CodCheckoutForm";

export default function CheckoutPage() {
  return (
    <main className="min-h-[70vh] bg-[#F4F0E8]">
      <div className="container-store space-y-7 py-8 sm:py-12">
        <Link
          href="/products"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6A655E] transition-colors hover:text-[#A52B32]"
        >
          <ArrowLeft size={15} />
          Continue shopping
        </Link>

        <header className="flex flex-col gap-5 border-b border-[#D8D1C5] pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.25em] text-[#A52B32]">
              W-Style / Secure Checkout
            </p>
            <h1 className="text-3xl font-black tracking-tight text-[#171717] sm:text-4xl lg:text-5xl">
              Complete your order<span className="text-[#A52B32]">.</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#6A655E]">
              Review your details and delivery information before placing your order.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2 border border-[#D8D1C5] bg-[#FFFDF8] px-3 py-2.5">
              <Truck size={16} className="text-[#A52B32]" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#393631]">
                Nationwide delivery
              </span>
            </div>
            <div className="flex items-center gap-2 border border-[#D8D1C5] bg-[#FFFDF8] px-3 py-2.5">
              <ShieldCheck size={16} className="text-[#A52B32]" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#393631]">
                Cash on delivery
              </span>
            </div>
          </div>
        </header>

        <CodCheckoutForm />
      </div>
    </main>
  );
}