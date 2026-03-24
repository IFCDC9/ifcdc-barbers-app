import twilio from "twilio";
import nodemailer from "nodemailer";
import { format } from "date-fns";
import { bookingConfirmationTemplate } from "./email";
import { createCalendarInvite, buildICS } from "./calendar";
import { ADMIN_PHONE, SYSTEM_EMAIL, APP_CONFIG } from "../config/appConfig.js";
import { emailConfig } from "../config/email.js";
import { mailDefaults } from "./mailDefaults";
import { db } from "./db";
import { notifications, calendarLogs } from "@shared/schema";

console.log("🔔 notifications.ts EXECUTED", {
  emailTarget: process.env.BOOKING_NOTIFICATION_EMAIL,
  timestamp: new Date().toISOString(),
});

const ADMIN_NOTIFICATION_EMAIL = process.env.BOOKING_NOTIFICATION_EMAIL || process.env.NOTIFICATION_EMAIL || "admin@example.com";

if (!process.env.BOOKING_NOTIFICATION_EMAIL && !process.env.NOTIFICATION_EMAIL) {
  console.warn("⚠️ BOOKING_NOTIFICATION_EMAIL not set - using fallback. Emails will not send until configured.");
}

console.log("📬 BOOKING NOTIFICATION ROUTE", {
  resolvedEmail: ADMIN_NOTIFICATION_EMAIL,
  source: import.meta.url,
  timestamp: new Date().toISOString(),
});

function getTwilioClient() {
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  }
  return null;
}

function getEmailTransporter() {
  const EMAIL_USER = emailConfig.user || SYSTEM_EMAIL;
  const EMAIL_PASS = emailConfig.pass;
  
  if (EMAIL_PASS) {
    console.log("Creating email transporter with user:", EMAIL_USER);
    return nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS,
      },
    });
  }
  return null;
}

function formatPhone(phone: string): string {
  let formatted = phone.replace(/\D/g, "");
  if (!formatted.startsWith("1") && formatted.length === 10) {
    formatted = "1" + formatted;
  }
  return "+" + formatted;
}

export interface BookingData {
  id: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string | null;
  serviceName: string;
  scheduledAt: Date;
  barber?: string | null;
  locationName?: string | null;
  notes?: string | null;
  price?: string | null;
  eventType?: "created" | "updated";
}

// Helper to build booking summary text
function bookingSummary(booking: BookingData): string {
  const formattedDate = format(booking.scheduledAt, "EEEE, MMMM d, yyyy");
  const formattedTime = format(booking.scheduledAt, "h:mm a");
  return `New Booking:
Client: ${booking.clientName}
Email: ${booking.clientEmail}
Phone: ${booking.clientPhone || "N/A"}
Service: ${booking.serviceName}
Date: ${formattedDate} at ${formattedTime}
${booking.barber ? `Barber: ${booking.barber}` : ""}
${booking.price ? `Price: $${booking.price}` : ""}`.trim();
}

// Simple notification sender - ALWAYS call this first
export async function sendBookingNotification(booking: BookingData) {
  console.log("🔥 NOTIFICATION PIPELINE HIT");
  const emailTransporter = getEmailTransporter();
  if (!emailTransporter) {
    console.log("Email not configured, skipping notification");
    return;
  }

  await emailTransporter.sendMail({
    ...mailDefaults,
    to: SYSTEM_EMAIL,
    subject: "New Booking",
    text: bookingSummary(booking),
  });

  console.log("NOTIFICATION SENT", booking.id);
}

export async function sendEmailNotifications(booking: BookingData) {
  console.log("📨 EMAIL FUNCTION ENTERED", {
    to: process.env.BOOKING_NOTIFICATION_EMAIL,
    file: import.meta.url,
    timestamp: new Date().toISOString(),
  });
  console.log("📧 BOOKING EMAIL DEBUG", {
    recipient: booking.clientEmail,
    resolvedFromEnv: process.env.BOOKING_NOTIFICATION_EMAIL,
    timestamp: new Date().toISOString(),
  });
  console.log("SENDING EMAIL TO:", booking.clientEmail);
  
  const formattedDate = format(booking.scheduledAt, "EEEE, MMMM d, yyyy");
  const formattedTime = format(booking.scheduledAt, "h:mm a");
  
  const emailTransporter = getEmailTransporter();
  if (!emailTransporter) {
    console.log("Email not configured, skipping email notifications");
    return { adminSent: false, clientSent: false, error: "Email not configured" };
  }

  const results = { adminSent: false, clientSent: false, errors: [] as string[] };

  const adminEmailText = `New IFCDC Barbers App booking received.
Client: ${booking.clientName}
Date: ${formattedDate} at ${formattedTime}
Service: ${booking.serviceName}`;

  const adminEmailHtml = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">New IFCDC Barbers App booking received.</h2>
      <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <p><strong>Client:</strong> ${booking.clientName}</p>
        <p><strong>Date:</strong> ${formattedDate} at ${formattedTime}</p>
        <p><strong>Service:</strong> ${booking.serviceName}</p>
      </div>
    </div>
  `;

  console.log("📧 BOOKING EMAIL TO:", ADMIN_NOTIFICATION_EMAIL);
  console.log("🚀 ATTEMPTING TO SEND EMAIL NOW");
  console.log("🚀 EMAIL SEND ATTEMPT", {
    to: process.env.BOOKING_NOTIFICATION_EMAIL,
    file: import.meta.url,
  });
  
  try {
    const result = await emailTransporter.sendMail({
      ...mailDefaults,
      to: ADMIN_NOTIFICATION_EMAIL,
      subject: "New Booking Received",
      text: adminEmailText,
      html: adminEmailHtml,
    });
    console.log("✅ EMAIL SENT", result.messageId);
    results.adminSent = true;
    console.log("Admin email notification sent to", ADMIN_NOTIFICATION_EMAIL);
    await db.insert(notifications).values({
      type: "booking",
      recipientEmail: SYSTEM_EMAIL,
      channel: "email",
      status: "sent",
      payload: JSON.stringify(booking),
      sentAt: new Date(),
    });
  } catch (err) {
    console.error("❌ EMAIL FAILED", err);
    results.errors.push(`Admin email failed: ${err instanceof Error ? err.message : "Unknown error"}`);
    await db.insert(notifications).values({
      type: "booking",
      recipientEmail: SYSTEM_EMAIL,
      channel: "email",
      status: "failed",
      payload: JSON.stringify(booking),
      errorMessage: err instanceof Error ? err.message : "Unknown error",
    });
  }

  // ALWAYS SEND NOTIFICATION FIRST (priority)
  try {
    const clientEmailHtml = await bookingConfirmationTemplate({
      customerName: booking.clientName,
      service: booking.serviceName,
      date: formattedDate,
      time: formattedTime,
      barber: booking.barber || undefined,
      price: booking.price || undefined,
    });

    // Build calendar invite (optional feature)
    let calendarInvite: string | null = null;
    try {
      const year = booking.scheduledAt.getFullYear();
      const month = booking.scheduledAt.getMonth() + 1;
      const day = booking.scheduledAt.getDate();
      const hour = booking.scheduledAt.getHours();
      const minute = booking.scheduledAt.getMinutes();
      const endHour = hour + 1;

      calendarInvite = await buildICS({
        id: booking.id,
        service: booking.serviceName,
        clientName: booking.clientName,
        barber: booking.barber || "IFCDC Barbers",
        start: [year, month, day, hour, minute],
        end: [year, month, day, endHour, minute],
      });
    } catch (calErr) {
      console.error("Calendar invite generation failed:", calErr);
    }

    // Send email with or without calendar attachment
    const emailOptions: any = {
      ...mailDefaults,
      to: booking.clientEmail,
      subject: "Your Appointment Is Confirmed",
      html: clientEmailHtml,
    };

    if (calendarInvite) {
      emailOptions.attachments = [
        {
          filename: "appointment.ics",
          content: calendarInvite,
          contentType: "text/calendar",
        },
      ];
    }

    await emailTransporter.sendMail(emailOptions);
    results.clientSent = true;
    console.log("Client confirmation email sent to", booking.clientEmail);
    
    await db.insert(notifications).values({
      type: "booking",
      recipientEmail: booking.clientEmail,
      channel: "email",
      status: "sent",
      payload: JSON.stringify(booking),
      sentAt: new Date(),
    });

    // Log calendar invite status (optional feature logging)
    const eventType = booking.eventType || "created";
    try {
      await db.insert(calendarLogs).values({
        bookingId: booking.id,
        deliveredTo: booking.clientEmail,
        eventType,
        status: calendarInvite ? "sent" : "skipped",
      });
      if (calendarInvite) {
        console.log(`Calendar invite (${eventType}) logged for`, booking.clientEmail);
      }
    } catch (logErr) {
      console.error("Calendar logging failed:", logErr);
    }
  } catch (err) {
    console.error("Failed to send client email:", err);
    results.errors.push(`Client email failed: ${err instanceof Error ? err.message : "Unknown error"}`);
    await db.insert(notifications).values({
      type: "booking",
      recipientEmail: booking.clientEmail,
      channel: "email",
      status: "failed",
      payload: JSON.stringify(booking),
      errorMessage: err instanceof Error ? err.message : "Unknown error",
    });
  }

  return results;
}

export async function sendSMSNotifications(booking: BookingData) {
  const formattedDate = format(booking.scheduledAt, "EEEE, MMMM d, yyyy");
  const formattedTime = format(booking.scheduledAt, "h:mm a");
  
  const twilioClient = getTwilioClient();
  const fromPhone = process.env.TWILIO_FROM_NUMBER || process.env.TWILIO_PHONE_NUMBER;
  const businessPhone = APP_CONFIG.mainPhone;
  
  if (!twilioClient || !fromPhone) {
    console.log("Twilio not configured, skipping SMS notifications");
    return { adminSent: false, clientSent: false, error: "Twilio not configured" };
  }

  const results = { adminSent: false, clientSent: false, errors: [] as string[] };

  try {
    await twilioClient.messages.create({
      body: `New booking: ${booking.clientName} – ${booking.serviceName} on ${formattedDate} @ ${formattedTime}`,
      from: fromPhone,
      to: formatPhone(ADMIN_PHONE),
    });
    results.adminSent = true;
    console.log("Admin SMS notification sent to", ADMIN_PHONE);
    await db.insert(notifications).values({
      type: "booking",
      recipientEmail: SYSTEM_EMAIL,
      recipientPhone: ADMIN_PHONE,
      channel: "sms",
      status: "sent",
      payload: JSON.stringify(booking),
      sentAt: new Date(),
    });
  } catch (err) {
    console.error("Failed to send admin SMS:", err);
    results.errors.push(`Admin SMS failed: ${err instanceof Error ? err.message : "Unknown error"}`);
    await db.insert(notifications).values({
      type: "booking",
      recipientEmail: SYSTEM_EMAIL,
      recipientPhone: ADMIN_PHONE,
      channel: "sms",
      status: "failed",
      payload: JSON.stringify(booking),
      errorMessage: err instanceof Error ? err.message : "Unknown error",
    });
  }

  if (booking.clientPhone) {
    try {
      await twilioClient.messages.create({
        body: `Your appointment is confirmed for ${formattedDate} at ${formattedTime}.\nQuestions? Call or text ${businessPhone}.`,
        from: fromPhone,
        to: formatPhone(booking.clientPhone),
      });
      results.clientSent = true;
      console.log("Client confirmation SMS sent to", booking.clientPhone);
      await db.insert(notifications).values({
        type: "booking",
        recipientEmail: booking.clientEmail,
        recipientPhone: booking.clientPhone,
        channel: "sms",
        status: "sent",
        payload: JSON.stringify(booking),
        sentAt: new Date(),
      });
    } catch (err) {
      console.error("Failed to send client SMS:", err);
      results.errors.push(`Client SMS failed: ${err instanceof Error ? err.message : "Unknown error"}`);
      await db.insert(notifications).values({
        type: "booking",
        recipientEmail: booking.clientEmail,
        recipientPhone: booking.clientPhone,
        channel: "sms",
        status: "failed",
        payload: JSON.stringify(booking),
        errorMessage: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  return results;
}

export async function sendBookingNotifications(booking: BookingData) {
  console.log("=== Starting booking notifications ===");
  
  const [emailResults, smsResults] = await Promise.all([
    sendEmailNotifications(booking),
    sendSMSNotifications(booking),
  ]);

  return {
    email: emailResults,
    sms: smsResults,
  };
}

export async function sendClientConfirmation(booking: BookingData) {
  return sendBookingNotifications(booking);
}
