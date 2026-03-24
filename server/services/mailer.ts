import nodemailer from "nodemailer";
import { emailConfig } from "../../config/email.js";
import { SYSTEM_EMAIL } from "../../config/appConfig.js";

const EMAIL_USER = emailConfig.user || SYSTEM_EMAIL;
const EMAIL_PASS = emailConfig.pass;

const transporter = EMAIL_PASS ? nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASS,
  },
}) : null;

export function getMailer() {
  if (!transporter) {
    console.log("Email not configured - EMAIL_PASS is missing");
    return null;
  }
  return transporter;
}

export default transporter;
