import { expireUnpaidQrisOrders, getOrderByNumber } from "@/lib/store";
import { syncDokuPaymentStatus } from "@/lib/doku-sync";

export async function GET(request, { params }) {
  const { id } = await params;
  let order = await getOrderByNumber(id);
  if (!order) return Response.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
  const token = new URL(request.url).searchParams.get("token");
  if (!token || token !== order.trackingToken) {
    return Response.json({ error: "Token pelacakan tidak valid" }, { status: 403 });
  }

  const synced = await syncDokuPaymentStatus({
    id: order.id,
    number: order.number,
    gatewayId: order.payment?.transactionId,
    paymentStatus: order.payment?.status,
  });
  if (synced || order.payment?.method === "QRIS") {
    if (order.payment?.method === "QRIS") await expireUnpaidQrisOrders(order.id);
    const refreshed = await getOrderByNumber(id);
    if (refreshed) order = refreshed;
  }
  if (order.payment) order.payment.mode = process.env.PAYMENT_GATEWAY_MODE === "BETA" ? "BETA" : "DOKU";

  return Response.json({ order });
}
