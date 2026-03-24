import twilio from "twilio";
import { APP_CONFIG } from "../config/appConfig.js";

const client = process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

console.log("[SMS] Using business phone:", APP_CONFIG.mainPhone);

export const bookingConfirmationSMS = ({ service, date, time }: { service: string; date: string; time: string }) =>
  `${APP_CONFIG.businessName}: Your ${service} is confirmed for ${date} at ${time}. Please arrive on time. Questions? Call ${APP_CONFIG.mainPhone}`;

export const sendSMS = async ({ to, body }: { to: string; body: string }) => {
  if (!client) {
    console.log("Twilio not configured, skipping SMS");
    return null;
  }

  const fromPhone = process.env.TWILIO_FROM_NUMBER || process.env.TWILIO_PHONE_NUMBER || APP_CONFIG.mainPhone;

  let toPhone = to.replace(/\D/g, "");
  if (!toPhone.startsWith("1") && toPhone.length === 10) {
    toPhone = "1" + toPhone;
  }
  toPhone = "+" + toPhone;

  console.log("[SMS] Sending from:", fromPhone, "to:", toPhone);

  return client.messages.create({
    from: fromPhone,
    to: toPhone,
    body,
  });
};
