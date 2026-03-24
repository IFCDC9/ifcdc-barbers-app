import nodemailer from "nodemailer";

const TEST_EMAIL = "813768b@gmail.com";
const TEST_EMAIL_PASSWORD = process.env.TEST_EMAIL_PASSWORD;

const transporter = TEST_EMAIL_PASSWORD ? nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: TEST_EMAIL,
    pass: TEST_EMAIL_PASSWORD,
  },
}) : null;

console.log("📧 TEST MAILER:", TEST_EMAIL);
console.log("📧 TEST PASSWORD SET:", !!TEST_EMAIL_PASSWORD);

interface BookingNotificationData {
  id: string;
  clientName: string;
  service: string;
  date: string;
  time: string;
}

export async function sendBookingNotification(booking: BookingNotificationData) {
  console.log("🔥 BOOKING NOTIFICATION HIT", booking.id);

  if (!transporter) {
    console.log("❌ TEST MAILER NOT CONFIGURED");
    return;
  }

  console.log("📨 SENDING EMAIL TO:", TEST_EMAIL);

  await transporter.sendMail({
    from: TEST_EMAIL,
    to: TEST_EMAIL,
    subject: "NEW IFCDC BARBERS APP BOOKING",
    text: `
NEW BOOKING RECEIVED

Client: ${booking.clientName}
Service: ${booking.service}
Date: ${booking.date}
Time: ${booking.time}
`
  });

  console.log("✅ BOOKING EMAIL SENT", booking.id);
}
