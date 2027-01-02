export const TRANSFER_METHOD_CODES = [
  "bank_transfer",
  "easypaisa",
  "nayapay",
  "jazzcash",
  "sadapay",
] as const;

export const TRANSFER_METHODS = [
  { code: "bank_transfer", label: "Bank transfer", accountHint: "IBAN or account number" },
  { code: "easypaisa", label: "EasyPaisa", accountHint: "Mobile wallet number" },
  { code: "nayapay", label: "NayaPay", accountHint: "Mobile wallet number" },
  { code: "jazzcash", label: "JazzCash", accountHint: "Mobile wallet number" },
  { code: "sadapay", label: "SadaPay", accountHint: "IBAN or account number" },
] as const;

export type TransferMethodCode = (typeof TRANSFER_METHODS)[number]["code"];
export type PaymentMethodCode = "COD" | TransferMethodCode;
export type PaymentStatus =
  | "due_on_delivery"
  | "awaiting_verification"
  | "paid"
  | "rejected"
  | "cancelled";

export function getPaymentMethodLabel(code: string): string {
  if (code === "COD") return "Cash on Delivery";
  return TRANSFER_METHODS.find((method) => method.code === code)?.label ?? code;
}

export function getPaymentReferenceError(
  method: PaymentMethodCode,
  reference: string | null | undefined
): string | null {
  const cleanedReference = reference?.trim() ?? "";
  if (method === "COD") {
    return cleanedReference
      ? "A transaction reference is only valid for a bank or wallet transfer."
      : null;
  }
  if (cleanedReference.length < 3 || cleanedReference.length > 120) {
    return "Enter a valid bank or wallet transaction reference.";
  }
  return null;
}

export function canVerifyOrderPayment(order: {
  payment_method: string;
  payment_status: PaymentStatus;
  status: string;
}): boolean {
  if (order.payment_method === "COD") {
    return order.payment_status === "due_on_delivery" && order.status === "delivered";
  }
  return order.payment_status === "awaiting_verification";
}

export function canRejectOrderPayment(order: {
  payment_method: string;
  payment_status: PaymentStatus;
}): boolean {
  return order.payment_method !== "COD" && order.payment_status === "awaiting_verification";
}
