import Link from "next/link";
import { ArrowLeft, CreditCard, RefreshCw, Truck } from "lucide-react";

export default function PoliciesPage() {
  return (
    <main className="min-h-[70vh] bg-[var(--bg)]">
      <div className="container-store mx-auto max-w-4xl space-y-9 py-10 sm:py-14">
        <Link
          href="/products"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--muted)] transition-colors hover:text-[var(--accent)]"
        >
          <ArrowLeft size={15} />
          Continue shopping
        </Link>

        <header className="border-b border-[var(--line-strong)] pb-8">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.25em] text-[var(--accent)]">
            W-Style / Customer Information
          </p>
          <h1 className="max-w-2xl text-3xl font-black leading-tight tracking-tight text-[var(--ink)] sm:text-5xl">
            Shipping, Payments & Exchange Policy
            <span className="text-[var(--accent)]">.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--muted)]">
            Important information about delivery charges, available payment
            methods and eligible size exchanges for your W-Style orders.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="border border-[var(--line-strong)] bg-[var(--surface-elevated)] p-5">
            <Truck size={22} className="mb-4 text-[var(--accent)]" />
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
              Nationwide
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">Delivery across Pakistan</p>
          </div>
          <div className="border border-[var(--line-strong)] bg-[var(--surface-elevated)] p-5">
            <CreditCard size={22} className="mb-4 text-[var(--accent)]" />
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
              COD & Transfers
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">Choose an available checkout method</p>
          </div>
          <div className="border border-[var(--line-strong)] bg-[var(--surface-elevated)] p-5">
            <RefreshCw size={22} className="mb-4 text-[var(--accent)]" />
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
              7-Day Exchange
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">Eligible size exchanges</p>
          </div>
        </div>

        <div className="space-y-5">
          <section className="border border-[var(--line-strong)] bg-[var(--surface-elevated)] p-6 sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center bg-[var(--bg)] text-[var(--accent)]">
                <CreditCard size={19} />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
                  Payment & Delivery
                </p>
                <h2 className="text-xl font-black tracking-tight text-[var(--ink)]">
                  Payment Methods
                </h2>
              </div>
            </div>

            <p className="text-sm leading-7 text-[var(--muted)]">
              Cash on Delivery is available. The owner may also enable bank
              transfer, EasyPaisa, NayaPay, JazzCash or SadaPay. Only methods
              configured for the store appear at checkout.
            </p>

            <div className="mt-5 border-l-2 border-[var(--accent)] bg-[var(--bg)] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
                Manual transfer verification
              </p>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                For a bank or wallet transfer, use the recipient details shown
                at checkout and enter the transaction reference. The store
                owner verifies the payment before the order is confirmed for
                dispatch. This is not an automatic payment gateway. Never share
                your PIN or one-time password.
              </p>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="bg-[var(--bg)] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  Orders PKR 6,000+
                </p>
                <p className="mt-1 text-2xl font-black text-[var(--ink)]">Free</p>
                <p className="text-xs text-[var(--muted)]">Delivery charges</p>
              </div>
              <div className="bg-[var(--bg)] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  Orders below PKR 6,000
                </p>
                <p className="mt-1 text-2xl font-black text-[var(--ink)]">PKR 250</p>
                <p className="text-xs text-[var(--muted)]">Flat delivery charge</p>
              </div>
            </div>
          </section>

          <section className="border border-[var(--line-strong)] bg-[var(--surface-elevated)] p-6 sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center bg-[var(--bg)] text-[var(--accent)]">
                <RefreshCw size={19} />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent)]">
                  Exchanges
                </p>
                <h2 className="text-xl font-black tracking-tight text-[var(--ink)]">
                  Exchanges & Size Issues
                </h2>
              </div>
            </div>

            <p className="text-sm leading-7 text-[var(--muted)]">
              Unwashed, unaltered items in original packaging are eligible for
              size exchange within 7 days of delivery.
            </p>

            <div className="mt-5 border-l-2 border-[var(--accent)] bg-[var(--bg)] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
                Exchange reference
              </p>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                Reference your order number when requesting an exchange.
              </p>
              <code className="mt-2 inline-block bg-[var(--surface-elevated)] px-3 py-2 text-sm font-bold text-[var(--ink)]">
                WS-...
              </code>
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-3 border-t border-[var(--line-strong)] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-5 text-[var(--muted)]">
            Need to check an existing order?
          </p>
          <Link
            href="/track-order"
            className="inline-flex min-h-11 items-center justify-center bg-[var(--ink)] px-6 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent)]"
          >
            Track your order
          </Link>
        </div>
      </div>
    </main>
  );
}