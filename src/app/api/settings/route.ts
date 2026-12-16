import { NextRequest } from "next/server";
import { queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString, sanitizeNumber } from "@/lib/api-helpers";
import { requireAuth, requirePermission, isResponse } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await initDb();
  const auth = await requireAuth(req);
  if (isResponse(auth)) return auth;

  const settings = await queryOne("SELECT * FROM settings WHERE id = 1");
  return jsonOk(settings);
}

export async function PUT(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "manageSettings");
  if (isResponse(auth)) return auth;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const existing = await queryOne<Record<string, unknown>>("SELECT * FROM settings WHERE id = 1");

  const storeName = body.storeName !== undefined ? sanitizeString(body.storeName) : existing?.storeName;
  const address = body.address !== undefined ? sanitizeString(body.address) : existing?.address;
  const phone = body.phone !== undefined ? sanitizeString(body.phone) : existing?.phone;
  const logoUrl = body.logoUrl !== undefined ? sanitizeString(body.logoUrl) : existing?.logoUrl;
  const currency = body.currency !== undefined ? sanitizeString(body.currency) : existing?.currency;
  const taxRate = body.taxRate !== undefined ? sanitizeNumber(body.taxRate) : existing?.taxRate;
  const discountRate = body.discountRate !== undefined ? sanitizeNumber(body.discountRate) : existing?.discountRate;
  const receiptHeader = body.receiptHeader !== undefined ? sanitizeString(body.receiptHeader) : existing?.receiptHeader;
  const receiptFooter = body.receiptFooter !== undefined ? sanitizeString(body.receiptFooter) : existing?.receiptFooter;
  const enableCash = body.enableCash !== undefined ? Boolean(body.enableCash) : existing?.enableCash;
  const enableCard = body.enableCard !== undefined ? Boolean(body.enableCard) : existing?.enableCard;

  const settings = await queryOne(
    `UPDATE settings SET store_name=$1, address=$2, phone=$3, logo_url=$4, currency=$5,
     tax_rate=$6, discount_rate=$7, receipt_header=$8, receipt_footer=$9, enable_cash=$10, enable_card=$11
     WHERE id=1 RETURNING *`,
    [storeName, address, phone, logoUrl, currency, taxRate, discountRate, receiptHeader, receiptFooter, enableCash, enableCard],
  );
  return jsonOk(settings);
}
