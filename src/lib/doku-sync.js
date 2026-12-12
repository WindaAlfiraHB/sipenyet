import { checkCheckoutStatus } from "@/lib/doku-checkout";
import { mapGatewayPaymentStatus } from "@/lib/payment-status";
import { updateGatewayPaymentStatus } from "@/lib/store";

const lastSync = new Map();
const SYNC_INTERVAL_MS = 5000;

// Cek status ke DOKU dan perbarui DB saat masih MENUNGGU (mengatasi localhost tanpa webhook).
export async function syncDokuPaymentStatus({ id, number, gatewayId, paymentStatus }) {
  if (process.env.PAYMENT_GATEWAY_MODE !== "DOKU" || paymentStatus !== "MENUNGGU" || !gatewayId) return null;
  const last = lastSync.get(id) || 0;
  if (Date.now() - last < SYNC_INTERVAL_MS) return null;
  lastSync.set(id, Date.now());
  try {
    const check = await checkCheckoutStatus(number);
    const mapped = mapGatewayPaymentStatus(check.status);
    if (mapped && mapped[0] !== "MENUNGGU" && mapped[0] !== paymentStatus) {
      await updateGatewayPaymentStatus(id, gatewayId, mapped[0], mapped[1]);
      return mapped[0];
    }
  } catch (error) {
    console.error("[DOKU] sync status gagal:", error.message);
  }
  return null;
}
