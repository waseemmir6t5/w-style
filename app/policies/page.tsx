import Link from "next/link";
import { ArrowLeft, CreditCard, RefreshCw, Truck } from "lucide-react";

export default function PoliciesPage() {
  return (
    <main className="min-h-[70vh] bg-[#F4F0E8]">
      <div className="container-store mx-auto max-w-4xl space-y-9 py-10 sm:py-14">
        <Link
          href="/products"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6A655E] transition-colors hover:text-[#A52B32]"
        >
          <ArrowLeft size={15} />
          Continue shopping
        </Link>

        <header className="border-b border-[#D8D1C5] pb-8">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.25em] text-[#A52B32]">
            W-Style / Customer Information
          </p>
          <h1 className="max-w-2xl text-3xl font-black leading-tight tracking-tight text-[#171717] sm:text-5xl">
            Shipping, COD & Exchange Policy
            <span className="text-[#A52B32]">.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#6A655E]">
            Important information about delivery charges, payment on delivery
            and eligible size exchanges for your W-Style orders.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="border border-[#D8D1C5] bg-[#FFFDF8] p-5">
            <Truck size={22} className="mb-4 text-[#A52B32]" />
            <p className="text-xs font-bold uppercase tracking-wider text-[#171717]">
              Nationwide
            </p>
            <p className="mt-1 text-xs text-[#6A655E]">Delivery across Pakistan</p>
          </div>
          <div className="border border-[#D8D1C5] bg-[#FFFDF8] p-5">
            <CreditCard size={22} className="mb-4 text-[#A52B32]" />
            <p className="text-xs font-bold uppercase tracking-wider text-[#171717]">
              Cash on Delivery
            </p>
            <p className="mt-1 text-xs text-[#6A655E]">Pay when your order arrives</p>
          </div>
          <div className="border border-[#D8D1C5] bg-[#FFFDF8] p-5">
            <RefreshCw size={22} className="mb-4 text-[#A52B32]" />
            <p className="text-xs font-bold uppercase tracking-wider text-[#171717]">
              7-Day Exchange
            </p>
            <p className="mt-1 text-xs text-[#6A655E]">Eligible size exchanges</p>
          </div>
        </div>

        <div className="space-y-5">
          <section className="border border-[#D8D1C5] bg-[#FFFDF8] p-6 sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center bg-[#F4F0E8] text-[#A52B32]">
                <CreditCard size={19} />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#A52B32]">
                  Payment & Delivery
                </p>
                <h2 className="text-xl font-black tracking-tight text-[#171717]">
                  Cash on Delivery (COD)
                </h2>
              </div>
            </div>

            <p className="text-sm leading-7 text-[#6A655E]">
              Orders across Pakistan are dispatched with Cash on Delivery.
              Orders of PKR 6,000 or above ship free; orders below PKR 6,000
              carry a flat PKR 250 delivery charge.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="bg-[#F4F0E8] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6A655E]">
                  Orders PKR 6,000+
                </p>
                <p className="mt-1 text-2xl font-black text-[#171717]">Free</p>
                <p className="text-xs text-[#6A655E]">Delivery charges</p>
              </div>
              <div className="bg-[#F4F0E8] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#6A655E]">
                  Orders below PKR 6,000
                </p>
                <p className="mt-1 text-2xl font-black text-[#171717]">PKR 250</p>
                <p className="text-xs text-[#6A655E]">Flat delivery charge</p>
              </div>
            </div>
          </section>

          <section className="border border-[#D8D1C5] bg-[#FFFDF8] p-6 sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center bg-[#F4F0E8] text-[#A52B32]">
                <RefreshCw size={19} />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#A52B32]">
                  Exchanges
                </p>
                <h2 className="text-xl font-black tracking-tight text-[#171717]">
                  Exchanges & Size Issues
                </h2>
              </div>
            </div>

            <p className="text-sm leading-7 text-[#6A655E]">
              Unwashed, unaltered items in original packaging are eligible for
              size exchange within 7 days of delivery.
            </p>

            <div className="mt-5 border-l-2 border-[#A52B32] bg-[#F4F0E8] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#171717]">
                Exchange reference
              </p>
              <p className="mt-2 text-sm leading-6 text-[#6A655E]">
                Reference your order number when requesting an exchange.
              </p>
              <code className="mt-2 inline-block bg-white px-3 py-2 text-sm font-bold text-[#171717]">
                WS-...
              </code>
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#D8D1C5] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-[#6A655E]">
            Need to check an existing order?
          </p>
          <Link
            href="/track-order"
            className="inline-flex min-h-11 items-center justify-center bg-[#171717] px-6 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#A52B32]"
          >
            Track your order
          </Link>
        </div>
      </div>
    </main>
  );
}