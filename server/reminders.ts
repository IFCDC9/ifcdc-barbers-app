import { db } from "./db";
import { appointments, reminderLogs } from "@shared/schema";
import { sendEmailNotifications, sendSMSNotifications, BookingData } from "./notifications";
import { services } from "@shared/services";
import { gte, lte, and, eq, sql } from "drizzle-orm";

const REMINDER_HOURS_BEFORE = 24;
const WINDOW_MINUTES = 5;

export async function checkAndSendReminders() {
  console.log("Checking for due reminders...");
  
  const now = new Date();
  const targetTime = now.getTime() + REMINDER_HOURS_BEFORE * 60 * 60 * 1000;
  const windowStart = new Date(targetTime - WINDOW_MINUTES * 60 * 1000);
  const windowEnd = new Date(targetTime + WINDOW_MINUTES * 60 * 1000);
  
  try {
    const upcomingAppointments = await db
      .select()
      .from(appointments)
      .where(
        and(
          gte(appointments.scheduledAt, windowStart),
          lte(appointments.scheduledAt, windowEnd),
          eq(appointments.status, "confirmed")
        )
      );

    console.log(`Found ${upcomingAppointments.length} appointments due for reminder`);

    for (const appointment of upcomingAppointments) {
      const alreadySent = await db
        .select()
        .from(reminderLogs)
        .where(eq(reminderLogs.bookingId, appointment.id))
        .limit(1);

      if (alreadySent.length > 0) {
        console.log(`Reminder already sent for ${appointment.id}`);
        continue;
      }

      const service = services.find(s => s.id === appointment.serviceId);

      const bookingData: BookingData = {
        id: appointment.id,
        clientName: appointment.clientName,
        clientEmail: appointment.clientEmail,
        clientPhone: appointment.clientPhone,
        serviceName: service?.name || appointment.serviceId,
        scheduledAt: appointment.scheduledAt,
        notes: appointment.notes,
        eventType: "created",
      };

      await sendReminderNotifications(bookingData);
    }
  } catch (err) {
    console.error("Failed to check reminders:", err);
  }
}

async function sendReminderNotifications(booking: BookingData) {
  console.log(`Sending reminder for booking ${booking.id}`);

  try {
    await sendEmailNotifications(booking);
    await logReminderDelivery(booking.id, "email", "sent");
  } catch (err) {
    console.error("Reminder email failed:", err);
    await logReminderDelivery(booking.id, "email", "failed", err instanceof Error ? err.message : "Unknown error");
  }

  if (booking.clientPhone) {
    try {
      await sendSMSNotifications(booking);
      await logReminderDelivery(booking.id, "sms", "sent");
    } catch (err) {
      console.error("Reminder SMS failed:", err);
      await logReminderDelivery(booking.id, "sms", "failed", err instanceof Error ? err.message : "Unknown error");
    }
  }
}

async function logReminderDelivery(
  bookingId: string,
  channel: string,
  status: string,
  errorMessage?: string
) {
  await db.insert(reminderLogs).values({
    bookingId,
    channel,
    status,
    errorMessage,
    sentAt: new Date(),
  });
  console.log(`Reminder logged: ${bookingId} via ${channel} - ${status}`);
}

async function expireTrials() {
  try {
    const result = await db.execute(sql`
      UPDATE barbers
      SET subscription_status = 'expired'
      WHERE subscription_status = 'trial_active'
        AND trial_ends_at < NOW()
    `);
    console.log("Expired trials check completed");
  } catch (err) {
    console.error("Failed to expire trials:", err);
  }
}

export function startReminderScheduler() {
  const CHECK_INTERVAL = 15 * 60 * 1000;
  
  console.log("Reminder scheduler started (checking every 15 minutes)");
  
  checkAndSendReminders();
  expireTrials();
  
  setInterval(() => {
    checkAndSendReminders();
    expireTrials();
  }, CHECK_INTERVAL);
}
