import axios from "axios";
import { SYSTEM_EMAIL } from "../config/appConfig.js";

export const apiClient = axios.create({
  headers: {
    "Content-Type": "application/json",
    "X-App-Email": SYSTEM_EMAIL
  }
});

apiClient.interceptors.request.use((config) => {
  console.log("📤 AXIOS REQUEST EMAIL:", SYSTEM_EMAIL);
  console.log("📤 AXIOS REQUEST URL:", config.url);
  console.log("📤 AXIOS REQUEST PAYLOAD:", config.data);
  return config;
});
