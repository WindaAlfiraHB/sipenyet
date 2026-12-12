import assert from "node:assert/strict";
import test from "node:test";
import { mapGatewayPaymentStatus, toPublicPaymentStatus } from "./payment-status.js";

test("maps gateway success, failure, and expiry to stored payment states", () => {
  assert.deepEqual(mapGatewayPaymentStatus("SUCCESS"), ["DIBAYAR", "paid"]);
  assert.deepEqual(mapGatewayPaymentStatus("06"), ["GAGAL", "failed"]);
  assert.deepEqual(mapGatewayPaymentStatus("CANCELLED"), ["GAGAL", "cancelled"]);
  assert.deepEqual(mapGatewayPaymentStatus("EXPIRED"), ["KEDALUWARSA", "expired"]);
});

test("maps stored payment states without confusing failure with expiry", () => {
  assert.equal(toPublicPaymentStatus("MENUNGGU"), "PENDING");
  assert.equal(toPublicPaymentStatus("DIBAYAR"), "PAID");
  assert.equal(toPublicPaymentStatus("GAGAL"), "FAILED");
  assert.equal(toPublicPaymentStatus("KEDALUWARSA"), "EXPIRED");
  assert.equal(toPublicPaymentStatus("DIKEMBALIKAN"), "REFUNDED");
  assert.equal(toPublicPaymentStatus(null), "UNKNOWN");
  assert.equal(mapGatewayPaymentStatus("constructor"), null);
  assert.equal(toPublicPaymentStatus("constructor"), "UNKNOWN");
});
