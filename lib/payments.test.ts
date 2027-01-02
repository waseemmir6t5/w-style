import assert from "node:assert/strict";
import test from "node:test";
import {
  canRejectOrderPayment,
  canVerifyOrderPayment,
  getPaymentReferenceError,
} from "./payments";

test("COD accepts an empty reference but rejects a transfer reference", () => {
  assert.equal(getPaymentReferenceError("COD", ""), null);
  assert.match(
    getPaymentReferenceError("COD", "REF-123") ?? "",
    /only valid for a bank or wallet transfer/
  );
});

test("manual transfer requires a trimmed reference between 3 and 120 characters", () => {
  assert.match(getPaymentReferenceError("easypaisa", "") ?? "", /valid bank or wallet transaction reference/);
  assert.match(getPaymentReferenceError("bank_transfer", " 12 ") ?? "", /valid bank or wallet transaction reference/);
  assert.equal(getPaymentReferenceError("sadapay", "  TXN-123  "), null);
  assert.match(getPaymentReferenceError("nayapay", "x".repeat(121)) ?? "", /valid bank or wallet transaction reference/);
});

test("payment verification requires manual transfer review or delivered COD collection", () => {
  assert.equal(
    canVerifyOrderPayment({
      payment_method: "bank_transfer",
      payment_status: "awaiting_verification",
      status: "pending",
    }),
    true
  );
  assert.equal(
    canVerifyOrderPayment({
      payment_method: "COD",
      payment_status: "due_on_delivery",
      status: "pending",
    }),
    false
  );
  assert.equal(
    canVerifyOrderPayment({
      payment_method: "COD",
      payment_status: "due_on_delivery",
      status: "delivered",
    }),
    true
  );
  assert.equal(
    canRejectOrderPayment({
      payment_method: "easypaisa",
      payment_status: "awaiting_verification",
    }),
    true
  );
  assert.equal(
    canRejectOrderPayment({
      payment_method: "COD",
      payment_status: "due_on_delivery",
    }),
    false
  );
});
