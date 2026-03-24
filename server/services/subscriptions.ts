import { db } from "../db";
import { sql } from "drizzle-orm";

const TRIAL_DAYS = 7;

const APPLE_PRODUCTION_URL = "https://buy.itunes.apple.com/verifyReceipt";
const APPLE_SANDBOX_URL = "https://sandbox.itunes.apple.com/verifyReceipt";

type SubscriptionStatus = "trial_active" | "paid_active" | "expired";

interface AppleReceiptInfo {
  expires_date_ms: string;
  is_trial_period: string;
}

interface AppleReceiptResponse {
  status: number;
  latest_receipt_info?: AppleReceiptInfo[];
}

export function extractEntitlement(appleResponse: AppleReceiptResponse): SubscriptionStatus {
  const latest = appleResponse.latest_receipt_info?.slice(-1)[0];

  if (!latest) return "expired";

  const expiresAt = new Date(parseInt(latest.expires_date_ms));
  const now = new Date();

  if (expiresAt > now) {
    return latest.is_trial_period === "true" ? "trial_active" : "paid_active";
  }

  return "expired";
}

export async function verifyAppleReceipt(receiptData: string): Promise<AppleReceiptResponse> {
  const response = await fetch(APPLE_PRODUCTION_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      "receipt-data": receiptData,
      password: process.env.APPLE_SHARED_SECRET,
    }),
  });

  const data = await response.json();

  if (data.status === 21007) {
    const sandboxResponse = await fetch(APPLE_SANDBOX_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        "receipt-data": receiptData,
        password: process.env.APPLE_SHARED_SECRET,
      }),
    });
    return sandboxResponse.json();
  }

  return data;
}

export async function startBarberTrial(barberId: number) {
  return db.execute(sql`
    UPDATE barbers
    SET
      status = 'trial',
      subscription_status = 'trial_active',
      trial_ends_at = NOW() + INTERVAL '${TRIAL_DAYS} days'
    WHERE id = ${barberId}
  `);
}

export async function activatePaidSubscription(barberId: number) {
  return db.execute(sql`
    UPDATE barbers
    SET subscription_status = 'paid_active'
    WHERE id = ${barberId}
  `);
}

export async function expireSubscription(barberId: number) {
  return db.execute(sql`
    UPDATE barbers
    SET subscription_status = 'expired'
    WHERE id = ${barberId}
  `);
}

export async function updateBarberSubscription(barberId: number, entitlement: SubscriptionStatus) {
  return db.execute(sql`
    UPDATE barbers
    SET subscription_status = ${entitlement}
    WHERE id = ${barberId}
  `);
}
