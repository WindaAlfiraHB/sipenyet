import { pool } from "@/lib/db";
import { updateGatewayPaymentStatus } from "@/lib/store";

export async function POST(request) {
  if (process.env.PAYMENT_GATEWAY_MODE !== "BETA") {
    return Response.json({ error: "Simulasi pembayaran hanya tersedia dalam mode beta" }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ error: "Payload simulasi tidak valid" }, { status: 400 });
  }
  const transactionId = typeof body.transactionId === "string" ? body.transactionId.trim() : "";
  const statusMap = { paid: "DIBAYAR", failed: "GAGAL", expired: "KEDALUWARSA" };
  if (!transactionId || !Object.hasOwn(statusMap, body.status)) {
    return Response.json({ error: "transactionId dan status valid diperlukan" }, { status: 400 });
  }
  const result = await pool.query(`
    SELECT o."id"
    FROM "PaymentTransaction" pt
    JOIN "Payment" p ON p."id"=pt."paymentId"
    JOIN "Order" o ON o."id"=p."orderId"
    WHERE pt."gatewayId"=$1
  `, [transactionId]);
  if (!result.rowCount) return Response.json({ error: "Transaksi tidak ditemukan" }, { status: 404 });
  const orderId = result.rows[0].id;
  const order = await updateGatewayPaymentStatus(orderId, transactionId, statusMap[body.status], body.status);
  return Response.json({ order });
}
