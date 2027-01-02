
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/components/CartProvider";
import {
  OrderReceiptCard,
  type ReceiptItem,
  type ReceiptOrder,
} from "./OrderReceiptCard";
import {
  getPaymentMethodLabel,
  TRANSFER_METHODS,
  type TransferMethodCode,
} from "@/lib/payments";

type PaymentOption = {
  code: TransferMethodCode;
  label: string;
  account_hint: string;
  account_title: string;
  account_identifier: string;
  instructions: string;
};

const PAKISTAN_CITIES = [
  // Punjab
  "Ahmedpur East",
  "Ahmadpur Sial",
  "Arifwala",
  "Attock",
  "Bahawalnagar",
  "Bahawalpur",
  "Bhakkar",
  "Bhalwal",
  "Burewala",
  "Chakwal",
  "Chichawatni",
  "Chiniot",
  "Chishtian",
  "Daska",
  "Dera Ghazi Khan",
  "Faisalabad",
  "Fateh Jang",
  "Gojra",
  "Gujranwala",
  "Gujrat",
  "Hafizabad",
  "Haroonabad",
  "Jampur",
  "Jaranwala",
  "Jhang",
  "Jhelum",
  "Kabirwala",
  "Kamalia",
  "Kamoke",
  "Kasur",
  "Khanewal",
  "Kharian",
  "Khushab",
  "Kot Addu",
  "Lahore",
  "Layyah",
  "Lodhran",
  "Mandi Bahauddin",
  "Mian Channu",
  "Mianwali",
  "Multan",
  "Murree",
  "Muzaffargarh",
  "Nankana Sahib",
  "Narowal",
  "Okara",
  "Pakpattan",
  "Pattoki",
  "Rahim Yar Khan",
  "Raiwind",
  "Rawalpindi",
  "Sadiqabad",
  "Sahiwal",
  "Samundri",
  "Sargodha",
  "Shakargarh",
  "Sheikhupura",
  "Shujabad",
  "Sialkot",
  "Talagang",
  "Taxila",
  "Toba Tek Singh",
  "Vehari",
  "Wah Cantt",
  "Wazirabad",

  // Sindh
  "Badin",
  "Dadu",
  "Ghotki",
  "Hyderabad",
  "Jacobabad",
  "Jamshoro",
  "Karachi",
  "Kashmore",
  "Khairpur",
  "Kotri",
  "Larkana",
  "Matiari",
  "Mirpur Khas",
  "Nawabshah",
  "Sanghar",
  "Shikarpur",
  "Sukkur",
  "Tando Adam",
  "Tando Allahyar",
  "Thatta",
  "Umerkot",

  // Khyber Pakhtunkhwa
  "Abbottabad",
  "Bannu",
  "Battagram",
  "Charsadda",
  "Chitral",
  "Dera Ismail Khan",
  "Haripur",
  "Karak",
  "Kohat",
  "Lakki Marwat",
  "Mansehra",
  "Mardan",
  "Mingora",
  "Nowshera",
  "Peshawar",
  "Swabi",
  "Swat",
  "Tank",
  "Timergara",

  // Balochistan
  "Chaman",
  "Gwadar",
  "Hub",
  "Khuzdar",
  "Kalat",
  "Loralai",
  "Mastung",
  "Nushki",
  "Panjgur",
  "Pishin",
  "Quetta",
  "Sibi",
  "Turbat",
  "Zhob",

  // Islamabad
  "Islamabad",

  // Azad Jammu & Kashmir
  "Bagh",
  "Bhimber",
  "Kotli",
  "Mirpur",
  "Muzaffarabad",
  "CHellah Bandi",
  "Pallandri",
  "Rawalakot",

  // Gilgit-Baltistan
  "Astore",
  "Chilas",
  "Gilgit",
  "Gahkuch",
  "Hunza",
  "Khaplu",
  "Shigar",
  "Skardu",
].sort((a, b) => a.localeCompare(b));

const inputClass =
  "w-full min-w-0 border border-[#e5e5e0] bg-[var(--surface-elevated)] px-3 py-3 text-sm text-[#141414] outline-none transition focus:border-[#141414] focus:ring-2 focus:ring-[#141414]/10 disabled:cursor-not-allowed disabled:opacity-60";

const labelClass = "block space-y-2 text-xs font-semibold text-[#292d32]";

export function CodCheckoutForm() {
  const {
    items,
    subtotalPkr,
    shippingPkr,
    totalPkr,
    amountForFreeShipping,
    freeShippingEnabled,
    shippingSettingsWarning,
    clearCart,
  } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("Lahore");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | TransferMethodCode>("COD");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentOptions, setPaymentOptions] = useState<PaymentOption[]>([]);
  const [paymentOptionsError, setPaymentOptionsError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [receipt, setReceipt] = useState<{
    order: ReceiptOrder;
    items: ReceiptItem[];
    paymentDetails?: PaymentOption;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCustomerDetails() {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
        });

        if (!response.ok) return;

        const data = await response.json();

        if (cancelled || !data?.ok || !data.user) return;

        setCustomerName((prev) => prev || data.user.name || "");
        setEmail((prev) => prev || data.user.email || "");
        setPhone((prev) => prev || data.user.phone || "");
      } catch {
        // Guest checkout remains available.
      }
    }

    loadCustomerDetails();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function loadPaymentOptions() {
      try {
        const response = await fetch("/api/payment-methods", {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await response.json() as {
          ok?: boolean;
          methods?: PaymentOption[];
          error?: string;
        };
        if (!response.ok || data.ok !== true || !Array.isArray(data.methods)) {
          throw new Error(data.error || "Additional payment methods are unavailable.");
        }
        const configuredOptions = data.methods.filter((option) =>
          TRANSFER_METHODS.some(({ code }) => code === option.code) &&
          typeof option.account_title === "string" &&
          typeof option.account_identifier === "string"
        );
        setPaymentOptions(configuredOptions);
        setPaymentOptionsError("");
        setPaymentMethod((current) =>
          current === "COD" || configuredOptions.some((option) => option.code === current)
            ? current
            : "COD"
        );
      } catch (caught) {
        if (caught instanceof Error && caught.name !== "AbortError") {
          setPaymentOptionsError(caught.message);
        }
      }
    }
    void loadPaymentOptions();
    return () => controller.abort();
  }, []);

  const selectedPaymentOption = paymentOptions.find((option) => option.code === paymentMethod);

  if (receipt) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <OrderReceiptCard
          order={receipt.order}
          items={receipt.items}
          paymentDetails={receipt.paymentDetails}
        />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg space-y-4 border border-[#e5e5e0] bg-[#f7f7f5] p-8 py-16 text-center">
        <h2 className="text-xl font-bold text-[#141414]">
          Your bag is empty
        </h2>

        <p className="text-sm leading-6 text-[#5b6168]">
          Add your favourite menswear products to your bag before
          placing your order.
        </p>

        <Link
          href="/collections/shalwar-kameez"
          className="btn-primary inline-flex items-center justify-center"
        >
          Browse Menswear
        </Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (submitting) return;

    setError(null);

    const cleanName = customerName.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim();
    const cleanCity = city.trim();
    const cleanAddress = address.trim();
    const cleanNotes = notes.trim();

    if (cleanName.length < 2 || cleanName.length > 140) {
      setError("Please enter a valid full name.");
      return;
    }

    if (cleanPhone.length < 7 || cleanPhone.length > 30) {
      setError("Please enter a valid mobile number.");
      return;
    }

    if (cleanEmail && cleanEmail.length > 254) {
      setError("Please enter a valid email address.");
      return;
    }

    if (cleanCity.length < 2 || cleanCity.length > 100) {
      setError("Please enter a valid city or town.");
      return;
    }

    if (cleanAddress.length < 6 || cleanAddress.length > 500) {
      setError("Please enter a complete delivery address.");
      return;
    }

    if (cleanNotes.length > 500) {
      setError("Delivery notes cannot exceed 500 characters.");
      return;
    }

    if (paymentMethod !== "COD" && !selectedPaymentOption) {
      setError("That transfer method is not currently available. Choose another payment method.");
      return;
    }

    const cleanPaymentReference = paymentReference.trim();
    if (paymentMethod !== "COD" && (cleanPaymentReference.length < 3 || cleanPaymentReference.length > 120)) {
      setError("Enter the transaction reference from your bank or wallet transfer.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer_name: cleanName,
          phone: cleanPhone,
          email: cleanEmail,
          city: cleanCity,
          address: cleanAddress,
          notes: cleanNotes,
          payment_method: paymentMethod,
          payment_reference: paymentMethod === "COD" ? "" : cleanPaymentReference,
          items: items.map((item) => ({
            variant_id: item.variant_id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json();

      if (!res.ok || !data?.ok) {
        setError(
          data?.error ||
            "Could not place your order. Please check your details and try again."
        );
        return;
      }

      const normalizedItems: ReceiptItem[] = (
        Array.isArray(data.items) ? data.items : []
      ).map(
        (item: {
          title?: string;
          title_snapshot?: string;
          sku?: string;
          sku_snapshot?: string;
          size?: string;
          size_snapshot?: string;
          color?: string;
          color_snapshot?: string;
          quantity: number;
          unit_price_pkr: number;
        }) => ({
          title: item.title ?? item.title_snapshot ?? "Item",
          sku: item.sku ?? item.sku_snapshot ?? "",
          size: item.size ?? item.size_snapshot ?? "",
          color: item.color ?? item.color_snapshot ?? "",
          quantity: item.quantity,
          unit_price_pkr: item.unit_price_pkr,
        })
      );

      setReceipt({
        order: data.order,
        items: normalizedItems,
        paymentDetails: selectedPaymentOption,
      });

      clearCart();
    } catch {
      setError(
        "Network error while submitting your order. Your bag has been preserved. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const progressPercentage =
    amountForFreeShipping > 0
      ? Math.min(
          100,
          (subtotalPkr /
            (subtotalPkr + amountForFreeShipping)) *
            100
        )
      : 100;

  return (
    <div className="grid grid-cols-1 items-start gap-5 sm:gap-7 lg:grid-cols-12 lg:gap-8">
      {/* DELIVERY FORM */}
      <form
        onSubmit={handleSubmit}
        className="space-y-7 border border-[var(--surface-soft)] bg-[var(--surface-elevated)] p-5 shadow-sm sm:p-7 lg:col-span-7"
      >
        <div className="space-y-2 border-b border-[var(--surface-soft)] pb-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--muted)]">
            Secure Checkout
          </p>

          <h2 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
            Delivery Details
          </h2>

          <p className="text-xs leading-5 text-[#5b6168]">
            Complete your details below and choose how you want to pay.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            aria-live="polite"
            className="border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {error}
          </div>
        )}
        {shippingSettingsWarning && (
          <p role="status" className="border border-amber-700/20 bg-amber-50 p-4 text-xs leading-5 text-amber-950">
            Store shipping settings could not be refreshed. The server will confirm the final delivery charge when you place the order.
          </p>
        )}
        {paymentOptionsError && (
          <p role="status" className="border border-amber-700/20 bg-amber-50 p-4 text-xs leading-5 text-amber-950">
            Transfer methods could not be loaded. Cash on Delivery is still available.
          </p>
        )}

        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--ink)]">
            Contact Information
          </h3>

          <label className={labelClass}>
            <span>Full Name *</span>

            <input
              type="text"
              name="name"
              required
              minLength={2}
              maxLength={140}
              autoComplete="name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Your full name"
              className={inputClass}
            />
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              <span>Mobile Number *</span>

              <input
                type="tel"
                name="tel"
                required
                minLength={7}
                maxLength={30}
                autoComplete="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03001234567"
                className={inputClass}
              />

              <span className="text-[10px] font-normal text-[#777]">
                Enter your active contact number.
              </span>
            </label>

            <label className={labelClass}>
              <span>Email Address</span>

              <input
                type="email"
                name="email"
                maxLength={160}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputClass}
              />

              <span className="text-[10px] font-normal text-[#777]">
                Optional.
              </span>
            </label>
          </div>
        </div>

        <div className="space-y-4 border-t border-[var(--surface-soft)] pt-6">
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--ink)]">
            Shipping Address
          </h3>

          <label className={labelClass}>
            <span>City / Town *</span>

            <input
              type="text"
              name="city"
              required
              minLength={2}
              maxLength={80}
              list="pakistan-cities"
              autoComplete="address-level2"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Search or enter your city"
              className={inputClass}
            />

            <datalist id="pakistan-cities">
              {PAKISTAN_CITIES.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>

            <span className="text-[10px] font-normal text-[#777]">
              Can&apos;t find your city? Enter its name manually.
            </span>
          </label>

          <label className={labelClass}>
            <span>Complete Delivery Address *</span>

            <textarea
              name="street-address"
              required
              minLength={6}
              maxLength={500}
              rows={4}
              autoComplete="street-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House number, street, area, sector, phase and nearby landmark"
              className={`${inputClass} resize-y`}
            />

            <span className="text-[10px] font-normal text-[#777]">
              Include house number, area and a nearby landmark for easier delivery.
            </span>
          </label>

          <label className={labelClass}>
            <span>Delivery Notes (Optional)</span>

            <textarea
              name="delivery-notes"
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any additional delivery instructions..."
              className={`${inputClass} resize-y`}
            />

            <span className="text-right text-[10px] font-normal text-[#777]">
              {notes.length}/500
            </span>
          </label>
        </div>

        <div className="space-y-5 border-t border-[var(--surface-soft)] pt-6">
        <fieldset className="space-y-4">
          <legend className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--ink)]">
            Payment Method
          </legend>
          <label className={`flex cursor-pointer items-center gap-4 border p-4 transition-colors ${paymentMethod === "COD" ? "border-[var(--ink)] bg-[var(--bg)]" : "border-[var(--surface-soft)] bg-[var(--surface-elevated)]"}`}>
            <input
              type="radio"
              name="payment-method"
              value="COD"
              checked={paymentMethod === "COD"}
              onChange={() => {
                setPaymentMethod("COD");
                setPaymentReference("");
              }}
              className="h-4 w-4 accent-[var(--ink)]"
            />
            <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-[var(--line)] bg-[var(--surface-elevated)]">
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <path d="M2 10h20" />
              </svg>
            </div>

            <div>
              <p className="text-xs font-bold text-[#141414]">
                Cash on Delivery
              </p>
              <p className="mt-1 text-[11px] text-[#5b6168]">
                Pay the order amount when your parcel arrives.
              </p>
            </div>
          </label>

          {paymentOptions.map((option) => (
            <label
              key={option.code}
              className={`flex cursor-pointer items-center gap-4 border p-4 transition-colors ${paymentMethod === option.code ? "border-[var(--ink)] bg-[var(--bg)]" : "border-[var(--surface-soft)] bg-[var(--surface-elevated)]"}`}
            >
              <input
                type="radio"
                name="payment-method"
                value={option.code}
                checked={paymentMethod === option.code}
                onChange={() => {
                  setPaymentMethod(option.code);
                  setPaymentReference("");
                }}
                className="h-4 w-4 accent-[var(--ink)]"
              />
              <div>
                <p className="text-xs font-bold text-[#141414]">{option.label}</p>
                <p className="mt-1 text-[11px] text-[#5b6168]">
                  Transfer to the store&apos;s configured {option.label} account.
                </p>
              </div>
            </label>
          ))}
          {paymentOptions.length === 0 && (
            <p className="border border-dashed border-[var(--line)] p-4 text-xs leading-5 text-[var(--muted)]">
              Bank and wallet transfers will appear after the owner configures receiving accounts.
            </p>
          )}
        </fieldset>

        {paymentMethod !== "COD" && (
          <div className="space-y-4 border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5">
            {selectedPaymentOption && (
              <>
                <h3 className="text-sm font-semibold">Transfer details - {getPaymentMethodLabel(paymentMethod)}</h3>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div><dt className="text-xs text-[var(--muted)]">Account title</dt><dd className="mt-1 break-words font-semibold">{selectedPaymentOption.account_title}</dd></div>
                  <div><dt className="text-xs text-[var(--muted)]">Account / wallet number</dt><dd className="mt-1 break-all font-semibold">{selectedPaymentOption.account_identifier}</dd></div>
                </dl>
                {selectedPaymentOption.instructions && <p className="text-xs leading-5 text-[var(--muted)]">{selectedPaymentOption.instructions}</p>}
                <label className={`${labelClass} border-t border-[var(--line)] pt-4`}>
                  <span>Bank / wallet transaction reference *</span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={120}
                    autoComplete="off"
                    value={paymentReference}
                    onChange={(event) => setPaymentReference(event.target.value)}
                    className={inputClass}
                    placeholder="Enter the transfer reference after paying"
                  />
                  <span className="text-[10px] font-normal text-[#777]">
                    The owner manually verifies this reference before dispatch. Never share your PIN or OTP.
                  </span>
                </label>
              </>
            )}
          </div>
        )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary flex min-h-14 w-full items-center justify-center gap-2 py-4 text-sm font-bold tracking-wide transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Verifying Stock & Placing Order...
              </>
            ) : (
              `${paymentMethod === "COD" ? "Place order" : "Submit transfer for verification"} - PKR ${totalPkr.toLocaleString()}`
            )}
          </button>

          <p className="mt-3 text-center text-[10px] leading-5 text-[#777]">
            Your final payable amount is confirmed by the server when your order is placed.
          </p>
        </div>
      </form>

      {/* ORDER SUMMARY */}
      <aside className="h-fit space-y-6 border border-[var(--surface-soft)] bg-[var(--bg)] p-5 shadow-sm sm:p-6 lg:sticky lg:top-24 lg:col-span-5">
        <div className="flex items-center justify-between border-b border-[var(--line)] pb-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#141414]">
            Order Summary
          </h2>

          <span className="text-xs text-[#777]">
            {items.length} {items.length === 1 ? "Item" : "Items"}
          </span>
        </div>

        {/* FREE SHIPPING PROGRESS */}
        {amountForFreeShipping > 0 ? (
          <div className="space-y-3 border border-[#e5e5e0] bg-[var(--surface-elevated)] p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-wide">
                Free Delivery
              </p>

              <span className="text-xs font-semibold">
                PKR {amountForFreeShipping.toLocaleString()} left
              </span>
            </div>

            <div
              className="h-2 w-full overflow-hidden bg-[var(--surface-soft)]"
              role="progressbar"
              aria-label="Free delivery progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progressPercentage)}
            >
              <div
                className="h-full bg-[var(--accent)] transition-all duration-500"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>

            <p className="text-xs leading-5 text-[#5b6168]">
              Add PKR {amountForFreeShipping.toLocaleString()} more to unlock free delivery.
            </p>
          </div>
        ) : freeShippingEnabled && shippingPkr === 0 ? (
          <div className="border border-[#e5e5e0] bg-[var(--surface-elevated)] p-4">
            <p className="text-sm font-semibold text-[#141414]">
              You&apos;ve unlocked FREE delivery.
            </p>
          </div>
        ) : null}

        {/* PRODUCTS */}
        <div className="space-y-4 border-b border-[var(--surface-soft)] pb-6">
          {items.map((item) => (
            <div
              key={item.variant_id}
              className="flex justify-between gap-4 border-b border-[var(--surface-soft)] pb-3 text-sm last:border-0"
            >
              <div className="min-w-0">
                <p className="break-words font-semibold text-[#141414]">
                  {item.title}
                </p>

                <p className="mt-1 text-xs text-[#777]">
                  {item.color} · {item.size} · Qty: {item.quantity}
                </p>
              </div>

              <span className="shrink-0 whitespace-nowrap font-semibold text-[#141414]">
                PKR {(item.price_pkr * item.quantity).toLocaleString()}
              </span>
            </div>
          ))}
        </div>

        {/* TOTALS */}
        <div className="space-y-3 text-sm">
          <div className="flex justify-between text-xs text-[#5b6168]">
            <span>Subtotal</span>
            <span>PKR {subtotalPkr.toLocaleString()}</span>
          </div>

          <div className="flex justify-between text-xs text-[#5b6168]">
            <span>Delivery</span>

            <span className={shippingPkr === 0 ? "font-semibold text-green-700" : ""}>
              {shippingPkr === 0
                ? "FREE"
                : `PKR ${shippingPkr.toLocaleString()}`}
            </span>
          </div>

          <div className="flex justify-between border-t border-[var(--line)] pt-5 text-lg font-bold tracking-tight text-[var(--ink)]">
            <span>Total Payable</span>
            <span>PKR {totalPkr.toLocaleString()}</span>
          </div>

          <p className="text-[10px] leading-5 text-[#777]">
            All amounts are in Pakistani Rupees (PKR).
          </p>
        </div>
      </aside>
    </div>
  );
}

