export const SYSTEM_EMAIL = process.env.NOTIFICATION_EMAIL || "813768b@gmail.com";

console.log("✅ SYSTEM EMAIL LOADED:", SYSTEM_EMAIL);

export const APP_CONFIG = Object.freeze({
  businessName: process.env.IFCDC_BUSINESS_NAME || "IFCDC BARBERS APP",
  mainPhone: process.env.IFCDC_MAIN_PHONE || "+13313168167",
});

if (!APP_CONFIG.mainPhone.startsWith("+1")) {
  throw new Error("INVALID FROM NUMBER CONFIGURED");
}

console.log("[DAY 1 CONFIG AUDIT]", {
  business: APP_CONFIG.businessName,
  phone: APP_CONFIG.mainPhone,
});

export const BUSINESS_CONTACT = {
  phoneDisplay: "(331) 316-8167",
  phoneE164: "+13313168167",
};

export const APP_NAME = "IFCDC Barbers App";
export const APP_EMAIL = "bookifcdcbarbersapp@gmail.com";
export const SUPPORT_EMAIL = "bookifcdcbarbersapp@gmail.com";
export const ADMIN_EMAIL = process.env.ADMIN_EMAIL || SYSTEM_EMAIL;
export const ADMIN_PHONE = process.env.ADMIN_PHONE || "7327435048";

export const EMAIL_CONFIG = {
  from: `"IFCDC Barbers App" <${process.env.NOTIFY_EMAIL || APP_EMAIL}>`,
  replyTo: SUPPORT_EMAIL,
};

export const APP_URL = process.env.APP_URL || "https://ifcdcbarbersapp.com";

export const SHOP_LOCATION = {
  name: "IFCDC Barbers App",
  address: "1215 Springwood Ave Suite 28, Asbury Park, NJ 07712",
  lat: 40.2204,
  lng: -74.0121
};

export const MEETING_PIN = {
  lat: 40.2204,
  lng: -74.0121
};

export function buildMapsLink() {
  return `https://www.google.com/maps/search/?api=1&query=${SHOP_LOCATION.lat},${SHOP_LOCATION.lng}`;
}

export function buildMapPinLink() {
  return `https://www.google.com/maps?q=${MEETING_PIN.lat},${MEETING_PIN.lng}`;
}
