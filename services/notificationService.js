import { APP_CONFIG } from "../config/appConfig.js";
import { sendSMS } from "../server/sms.js";
import { sendEmail } from "../server/email.js";

export const NOTIFY_EMAIL = process.env.NOTIFICATION_EMAIL || "813768b@gmail.com";

export { sendBookingNotifications } from "../server/notifications.js";

export async function sendBookingNotification({
  customerPhone,
  customerEmail,
  message,
}) {
  const results = [];

  if (customerPhone) {
    try {
      await sendSMS({
        to: customerPhone,
        from: APP_CONFIG.mainPhone,
        body: message,
      });
      results.push({ channel: "sms", status: "success" });
    } catch (err) {
      results.push({
        channel: "sms",
        status: "failure",
        error: err.message,
      });
    }
  }

  if (customerEmail) {
    try {
      await sendEmail({
        to: customerEmail,
        subject: `Appointment Confirmed | ${APP_CONFIG.businessName}`,
        body: message,
      });
      results.push({ channel: "email", status: "success" });
    } catch (err) {
      results.push({
        channel: "email",
        status: "failure",
        error: err.message,
      });
    }
  }

  return results;
}
