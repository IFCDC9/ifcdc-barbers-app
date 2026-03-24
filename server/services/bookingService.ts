import { SYSTEM_EMAIL } from "../../config/appConfig.js";
import { apiClient } from "../apiClient.js";

interface BookingData {
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  serviceName: string;
  scheduledAt: Date;
  locationName?: string;
}

export async function sendBookingToExternalAPI(bookingData: BookingData, endpoint: string) {
  console.log("📌 BOOKING FLOW EMAIL:", SYSTEM_EMAIL);

  return apiClient.post(endpoint, {
    admin_email: SYSTEM_EMAIL,
    notify_email: SYSTEM_EMAIL,
    booking: bookingData
  });
}
