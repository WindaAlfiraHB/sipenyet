const gatewayStatuses = {
  "00": ["DIBAYAR", "paid"],
  success: ["DIBAYAR", "paid"],
  succeeded: ["DIBAYAR", "paid"],
  paid: ["DIBAYAR", "paid"],
  dibayar: ["DIBAYAR", "paid"],
  "03": ["MENUNGGU", "pending"],
  pending: ["MENUNGGU", "pending"],
  menunggu: ["MENUNGGU", "pending"],
  belum_dibayar: ["MENUNGGU", "pending"],
  "04": ["DIKEMBALIKAN", "refunded"],
  refunded: ["DIKEMBALIKAN", "refunded"],
  dikembalikan: ["DIKEMBALIKAN", "refunded"],
  "05": ["GAGAL", "cancelled"],
  "06": ["GAGAL", "failed"],
  failed: ["GAGAL", "failed"],
  failure: ["GAGAL", "failed"],
  cancelled: ["GAGAL", "cancelled"],
  canceled: ["GAGAL", "cancelled"],
  gagal: ["GAGAL", "failed"],
  expired: ["KEDALUWARSA", "expired"],
  kedaluwarsa: ["KEDALUWARSA", "expired"],
};

export function mapGatewayPaymentStatus(value) {
  const key = String(value ?? "").trim().toLowerCase();
  return Object.hasOwn(gatewayStatuses, key) ? gatewayStatuses[key] : null;
}

export function toPublicPaymentStatus(value) {
  const statuses = {
    BELUM_DIBAYAR: "PENDING",
    MENUNGGU: "PENDING",
    DIBAYAR: "PAID",
    GAGAL: "FAILED",
    KEDALUWARSA: "EXPIRED",
    DIKEMBALIKAN: "REFUNDED",
  };
  return Object.hasOwn(statuses, value) ? statuses[value] : "UNKNOWN";
}
