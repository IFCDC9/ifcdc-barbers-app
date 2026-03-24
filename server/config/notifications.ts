if (!process.env.NOTIFICATION_EMAIL) {
  throw new Error("🚨 NOTIFICATION_EMAIL is missing from environment");
}

export const NOTIFICATION_EMAIL = process.env.NOTIFICATION_EMAIL;

console.log("📨 Notification email resolved as:", NOTIFICATION_EMAIL);
