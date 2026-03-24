import { pool } from "./db";
import { MEETING_PIN } from "../config/appConfig.js";

interface MapPin {
  lat: number;
  lng: number;
}

export async function getMapPin(): Promise<MapPin> {
  try {
    const result = await pool.query(
      "SELECT value FROM settings WHERE key = 'meeting_pin'"
    );
    if (result.rows.length > 0) {
      return JSON.parse(result.rows[0].value);
    }
  } catch (err) {
    console.error("Failed to fetch map pin from DB:", err);
  }
  return MEETING_PIN;
}

export async function buildDynamicMapPinLink(): Promise<string> {
  const pin = await getMapPin();
  return `https://www.google.com/maps?q=${pin.lat},${pin.lng}`;
}
