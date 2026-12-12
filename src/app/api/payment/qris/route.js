import { randomUUID } from "node:crypto";
import { pool } from "@/lib/db";
import { createCheckoutPayment } from "@/lib/doku-checkout";
import { createDynamicQrisTransaction } from "@/lib/payment-gateway";
import { expireUnpaidQrisOrders } from "@/lib/store";

function paymentDetails(payload) {
  return {
    qrContent: payload?.qr_string || payload?.qrContent || payload?.qr_code || payload?.qrCode || payload?.data?.qr_string || payload?.data?.qrCode || null,
    paymentUrl: payload?.response?.payment?.url || payload?.payment?.url || null,
  };
}

function responseForTransaction(row, mode) {
  const details = paymentDetails(row.payload);
  return {
    ...details,
    invoiceNumber: mode === "DOKU" ? row.gatewayId : null,
    partnerReferenceNo: row.id,
    referenceNo: row.gatewayId,
    amount: Number(row.amount),
    expiresAt: row.expiresAt,
    mode,
  };
}

export async function POST(request) {
  let client;
  let transactionOpen = false;
  try {
    const body = await request.json().catch(() => ({}));
    const orderId = String(body.orderId || "").trim();
    const trackingToken = String(request.headers.get("x-tracking-token") || "");
    const amount = Number(body.amount);
    if (!orderId || !trackingToken || !Number.isFinite(amount) || amount <= 0) {
      return Response.json({ error: "Data pesanan dan pembayaran tidak valid" }, { status: 400 });
    }

    await expireUnpaidQrisOrders();
    client = await pool.connect();
    await client.query("BEGIN");
    transactionOpen = true;
    const orderResult = await client.query(`
      SELECT o."id",o."number",o."trackingToken",o."status" AS "orderStatus",
             p."id" AS "paymentId",p."amount",p."status" AS "paymentStatus",p."method",
             pt."gatewayId",pt."status" AS "transactionStatus",pt."payload",pt."expiresAt"
      FROM "Order" o
      JOIN "Payment" p ON p."orderId"=o."id"
      LEFT JOIN "PaymentTransaction" pt ON pt."paymentId"=p."id"
      WHERE o."id"=$1 OR o."number"=$1
      LIMIT 1
      FOR UPDATE OF o,p
    `, [orderId]);
    const order = orderResult.rows[0];
    if (!order) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return Response.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
    }
    if (order.trackingToken !== trackingToken) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return Response.json({ error: "Token pelacakan tidak valid" }, { status: 403 });
    }
    if (Number(order.amount) !== amount) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return Response.json({ error: "Nominal tidak cocok dengan pesanan" }, { status: 400 });
    }
    if (order.method !== "QRIS" || order.orderStatus !== "DITERIMA") {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return Response.json({ error: "Pesanan tidak dapat dibayar dengan QRIS" }, { status: 409 });
    }
    if (!["BELUM_DIBAYAR", "MENUNGGU"].includes(order.paymentStatus)) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return Response.json({ error: "Status pembayaran pesanan sudah berubah" }, { status: 409 });
    }

    const isBeta = process.env.PAYMENT_GATEWAY_MODE === "BETA";
    const mode = isBeta ? "BETA" : "DOKU";
    const existingIsActive = order.gatewayId
      && order.transactionStatus === "MENUNGGU"
      && (!order.expiresAt || new Date(order.expiresAt).getTime() > Date.now());
    if (existingIsActive) {
      await client.query("COMMIT");
      transactionOpen = false;
      return Response.json(responseForTransaction(order, mode));
    }

    let result;
    if (isBeta) {
      const beta = await createDynamicQrisTransaction({
        amount: Number(order.amount),
        orderNumber: order.number,
        expiresAt: new Date(Date.now() + 15 * 60000),
      });
      result = {
        referenceNo: beta.gatewayId,
        payload: beta.payload,
        expiresAt: beta.expiresAt,
      };
    } else {
      const checkout = await createCheckoutPayment({
        orderNumber: order.number,
        trackingToken: order.trackingToken,
        amount: Number(order.amount),
      });
      result = {
        referenceNo: checkout.invoiceNumber,
        payload: checkout.payload,
        expiresAt: checkout.expiresAt,
      };
    }

    const now = new Date();
    await client.query(`
      INSERT INTO "PaymentTransaction" ("id","paymentId","gatewayId","status","payload","expiresAt","createdAt","updatedAt")
      VALUES ($1,$2,$3,'MENUNGGU',$4,$5,$6,$6)
      ON CONFLICT ("paymentId") DO UPDATE
        SET "gatewayId"=EXCLUDED."gatewayId","status"='MENUNGGU',"payload"=EXCLUDED."payload",
            "expiresAt"=EXCLUDED."expiresAt","updatedAt"=EXCLUDED."updatedAt"
    `, [randomUUID(), order.paymentId, result.referenceNo, result.payload, result.expiresAt, now]);
    await client.query(`
      UPDATE "Payment" SET "status"='MENUNGGU'
      WHERE "id"=$1 AND "status" IN ('BELUM_DIBAYAR','MENUNGGU')
    `, [order.paymentId]);
    await client.query("COMMIT");
    transactionOpen = false;

    return Response.json({
      ...paymentDetails(result.payload),
      invoiceNumber: isBeta ? null : result.referenceNo,
      partnerReferenceNo: order.id,
      referenceNo: result.referenceNo,
      amount: Number(order.amount),
      expiresAt: result.expiresAt,
      mode,
    });
  } catch (error) {
    if (client && transactionOpen) await client.query("ROLLBACK");
    console.error("[DOKU] /api/payment/qris gagal:", error.message);
    return Response.json({ error: error.message || "Gagal membuat pembayaran" }, { status: 502 });
  } finally {
    client?.release();
  }
}
