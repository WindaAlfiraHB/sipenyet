import { pool } from "@/lib/db";
import { syncDokuPaymentStatus } from "@/lib/doku-sync";
import { toPublicPaymentStatus } from "@/lib/payment-status";
import { expireUnpaidQrisOrders } from "@/lib/store";

export async function GET(request, { params }) {
  try {
    const { orderId } = await params;
    const result = await pool.query(`
      SELECT o."id", o."number", p."status" AS "paymentStatus", p."method" AS "paymentMethod",
             o."trackingToken",pt."gatewayId"
      FROM "Order" o
      LEFT JOIN "Payment" p ON p."orderId" = o."id"
      LEFT JOIN "PaymentTransaction" pt ON pt."paymentId" = p."id"
      WHERE o."id" = $1 OR o."number" = $1
      LIMIT 1
    `, [String(orderId)]);
    const row = result.rows[0];
    if (!row) return Response.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
    const token = new URL(request.url).searchParams.get("token");
    if (!token || token !== row.trackingToken) {
      return Response.json({ error: "Token pelacakan tidak valid" }, { status: 403 });
    }

    let paymentStatus = row.paymentStatus;
    const synced = await syncDokuPaymentStatus({
      id: row.id,
      number: row.number,
      gatewayId: row.gatewayId,
      paymentStatus,
    });
    if (synced) paymentStatus = synced;
    if (row.paymentMethod === "QRIS") {
      const expired = await expireUnpaidQrisOrders(row.id);
      if (expired) paymentStatus = "KEDALUWARSA";
    }

    return Response.json({
      orderId: row.id,
      orderNumber: row.number,
      status: toPublicPaymentStatus(paymentStatus),
      paymentStatus,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}


