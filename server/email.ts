import nodemailer from "nodemailer";
import path from "path";
import { SYSTEM_EMAIL, APP_CONFIG } from "../config/appConfig.js";
import { emailConfig } from "../config/email.js";
import { mailDefaults } from "./mailDefaults";
import { buildDynamicMapPinLink } from "./mapPin";

console.log("📨 email.ts LOADED", {
  bookingEmail: process.env.BOOKING_NOTIFICATION_EMAIL,
});

const EMAIL_USER = emailConfig.user || SYSTEM_EMAIL;
const EMAIL_PASS = emailConfig.pass;

// Create reusable transporter
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASS,
  },
});

console.log("EMAIL_USER:", EMAIL_USER);
console.log("EMAIL_PASS length:", EMAIL_PASS?.length || 0);
console.log("EMAIL_PASS first 4 chars:", EMAIL_PASS?.substring(0, 4) || "MISSING");

interface Attachment {
  filename: string;
  content: string;
}

// Generic send email function
export const sendEmail = async ({ to, subject, html, attachments }: { to: string; subject: string; html: string; attachments?: Attachment[] }) => {
  console.log("[EMAIL DISPATCH]", {
    to,
    subject,
  });
  try {
    const result = await transporter.sendMail({
      ...mailDefaults,
      to,
      subject,
      html,
      attachments,
    });
    console.log("✅ sendEmail SUCCESS", { to, subject });
    return result;
  } catch (err) {
    console.error("❌ sendEmail FAILURE", { to, subject, error: err });
    throw err;
  }
};

// Booking confirmation email template
export const bookingConfirmationTemplate = async ({ 
  customerName, 
  service, 
  date, 
  time, 
  barber,
  price 
}: { 
  customerName: string; 
  service: string; 
  date: string; 
  time: string; 
  barber?: string;
  price?: string;
}): Promise<string> => {
  const mapLink = await buildDynamicMapPinLink();
  
  return `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
    <h3 style="color: #C9A24D;">Appointment Confirmed</h3>
    <p>Hello ${customerName},</p>
    <p><strong>Service:</strong> ${service}</p>
    <p><strong>Date & Time:</strong> ${date} @ ${time}</p>
    ${barber ? `<p><strong>Barber:</strong> ${barber}</p>` : ''}
    ${price ? `<p><strong>Price:</strong> $${price}</p>` : ''}
    <br/>
    <div style="margin: 20px 0;">
      <a href="${mapLink}" style="display: inline-block; background-color: #C9A24D; color: #000; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
        Open Meeting Location
      </a>
    </div>
    <p style="color: #666; font-size: 14px;">Please arrive on time.</p>
    <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
    <p style="color: #666; font-size: 13px;">
      Need help? Call or text us at ${APP_CONFIG.mainPhone}<br/>
      ${APP_CONFIG.businessName}
    </p>
  </div>
`;
};

// Payment receipt email template
export const paymentReceiptTemplate = ({
  customerName,
  service,
  price,
  paymentMethod,
  receiptId
}: {
  customerName: string;
  service: string;
  price: string;
  paymentMethod: string;
  receiptId: string;
}) => `
  <div style="font-family: Arial;">
    <h2>Payment Receipt</h2>
    <p>Thank you, ${customerName}.</p>

    <ul>
      <li><strong>Service:</strong> ${service}</li>
      <li><strong>Amount Paid:</strong> $${price}</li>
      <li><strong>Payment Method:</strong> ${paymentMethod}</li>
      <li><strong>Receipt ID:</strong> ${receiptId}</li>
    </ul>

    <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
    <p style="color: #666; font-size: 13px;">
      Need help? Call or text us at ${APP_CONFIG.mainPhone}<br/>
      ${APP_CONFIG.businessName}
    </p>
  </div>
`;

interface EmailDetails {
  service: string;
  date: string;
  amount: string;
}

export const sendReceiptEmail = async (to: string, details: EmailDetails) => {
  await transporter.sendMail({
    ...mailDefaults,
    to,
    subject: `${APP_CONFIG.businessName} – Appointment Confirmation`,
    html: `
      <header style="display:flex;align-items:center;gap:12px;padding:16px;border-bottom:1px solid #e5e5e5;">
        <img src="cid:logo" alt="${APP_CONFIG.businessName} Logo" height="40" />
        <div>
          <h2 style="margin:0;">${APP_CONFIG.businessName}</h2>
          <small>Professional Grooming • Seamless Booking</small>
        </div>
      </header>
      <div style="padding:16px;">
        <p>Your appointment has been successfully confirmed.</p>
        <p><strong>Service:</strong> ${details.service}</p>
        <p><strong>Date:</strong> ${details.date}</p>
        <p><strong>Amount Paid:</strong> $${details.amount}</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="color: #666; font-size: 13px;">
          Need help? Call or text us at ${APP_CONFIG.mainPhone}<br/>
          ${APP_CONFIG.businessName}
        </p>
      </div>
    `,
    attachments: [{
      filename: "logo.png",
      path: path.join(process.cwd(), "public", "logo.png"),
      cid: "logo"
    }]
  });
};
