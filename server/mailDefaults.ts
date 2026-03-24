import { SYSTEM_EMAIL } from "../config/appConfig.js";

export const mailDefaults = {
  from: `IFCDC Barbers App <${SYSTEM_EMAIL}>`,
  replyTo: SYSTEM_EMAIL
};
