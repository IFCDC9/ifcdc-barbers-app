import { Router } from "express";
import { storage } from "../storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { services } from "@shared/services";
import { pool, db } from "../db";
import { sendEmailNotifications, sendSMSNotifications, sendBookingNotifications } from "../notifications";
import { sendBookingNotification } from "../services/bookingNotification";
import { APP_CONFIG } from "../../config/appConfig.js";
import { format } from "date-fns";
import twilio from "twilio";
import { notificationLogs } from "@shared/schema";
import { broadcast } from "../websocket";

const router = Router();

const mobileBookingSchema = z.object({
  serviceName: z.coerce.string(),
  price: z.coerce.string(),
  duration: z.coerce.string(),
  phone: z.coerce.string(),
  email: z.coerce.string().email(),
  date: z.coerce.string(),
  time: z.coerce.string(),
  name: z.coerce.string().optional(),
});

const authBookingSchema = z.object({
  serviceId: z.coerce.number(),
  date: z.coerce.string(),
  time: z.coerce.string(),
});

router.post("/api/bookings", async (req, res) => {
  try {
    const parsed = mobileBookingSchema.safeParse(req.body);
    
    if (!parsed.success) {
      return res.status(400).json({ 
        error: "Invalid payload", 
        details: parsed.error.errors 
      });
    }

    const { serviceName, price, duration, phone, email, date, time, name } = parsed.data;
    const serviceConfig = services.find(
      (s) => s.id === serviceName || s.name === serviceName
    );
    if (!serviceConfig) {
      return res.status(400).json({ error: "Invalid service", message: "Unknown serviceName" });
    }
    const serviceId = serviceConfig.id;
    const normalizedServiceName = serviceConfig.name;
    const clientName = name || email.split("@")[0];

    // Basic conflict detection: prevent double-booking the same time slot.
    // (Exact match on date + time_slot as stored in DB.)
    const conflict = await pool.query(
      "SELECT id FROM bookings WHERE date=$1 AND time_slot=$2 LIMIT 1",
      [date, time]
    );
    if (conflict.rows.length > 0) {
      return res.status(409).json({ error: "SLOT_TAKEN", message: "That time slot is already booked." });
    }

    let client = await pool.query(
      "SELECT * FROM clients WHERE email=$1 OR phone=$2",
      [email, phone]
    );

    if (client.rows.length === 0) {
      client = await pool.query(
        "INSERT INTO clients (email, name, phone) VALUES ($1, $2, $3) RETURNING *",
        [email, clientName, phone]
      );
    } else {
      await pool.query(
        "UPDATE clients SET name=$1, phone=$2 WHERE id=$3",
        [clientName, phone, client.rows[0].id]
      );
    }

    const clientId = client.rows[0].id;

    const result = await pool.query(
      "INSERT INTO bookings (user_id, service_id, date, time_slot, paid) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [clientId, serviceId, date, time, false]
    );

    const bookingData = {
      id: result.rows[0].id.toString(),
      clientName,
      clientEmail: email,
      clientPhone: phone,
      serviceName: normalizedServiceName,
      scheduledAt: new Date(`${date}T${time}`),
      price,
      duration,
    };

    const booking = {
      id: result.rows[0].id.toString(),
      clientName,
      service: normalizedServiceName,
      date: format(new Date(`${date}T${time}`), "EEEE, MMMM d, yyyy"),
      time: format(new Date(`${date}T${time}`), "h:mm a"),
    };

    try {
      await sendBookingNotification(booking);
    } catch (e) {
      console.error("Booking notification failed (email password may be invalid):", e);
    }

    try {
      await sendEmailNotifications(bookingData);
    } catch (e) {
      console.error("Optional booking logic failed", e);
    }

    // Broadcast real-time alert to all connected clients
    broadcast("booking:created", {
      id: result.rows[0].id,
      clientName,
      serviceName,
      date,
      time,
      message: `New booking from ${clientName} for ${serviceName}`,
    });

    res.json({ success: true, booking: result.rows[0], client: client.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to create booking");
  }
});

router.post("/bookings", async (req, res) => {
  if (!req.isAuthenticated() || !req.user) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  
  try {
    const parsed = authBookingSchema.safeParse(req.body);
    
    if (!parsed.success) {
      return res.status(400).json({ 
        error: "Invalid payload", 
        details: parsed.error.errors 
      });
    }

    const { serviceId, date, time } = parsed.data;
    const user = req.user as any;

    const result = await pool.query(
      "INSERT INTO bookings (user_id, service_id, date, time_slot, paid) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [user.id, serviceId, date, time, false]
    );

    broadcast("booking:created", {
      id: result.rows[0].id,
      userId: user.id,
      serviceId,
      date,
      time,
      message: `New booking from ${user.email}`,
    });

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create booking" });
  }
});

router.get("/api/bookings", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM bookings ORDER BY date, time_slot");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch bookings");
  }
});

router.get("/bookings/my", async (req, res) => {
  if (!req.isAuthenticated() || !req.user) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  try {
    const bookings = await pool.query(`
      SELECT b.*, s.name AS service
      FROM bookings b
      LEFT JOIN services s ON b.service_id = s.id
      WHERE b.user_id = $1
      ORDER BY b.date DESC, b.time_slot DESC
    `, [(req.user as any).id]);

    res.json(bookings.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

router.get("/api/my-bookings/:email", async (req, res) => {
  try {
    const bookings = await pool.query(`
      SELECT b.*, s.name AS service
      FROM bookings b
      JOIN services s ON b.service_id = s.id
      JOIN users u ON b.user_id = u.id
      WHERE u.email = $1
      ORDER BY b.date, b.time_slot
    `, [req.params.email]);

    res.json(bookings.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch bookings");
  }
});

router.get(api.appointments.list.path, async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const appointmentsList = await storage.getAppointments();
  res.json(appointmentsList);
});

router.get(api.appointments.get.path, async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const appointment = await storage.getAppointment(req.params.id);
  if (!appointment) {
    return res.status(404).json({ message: "Appointment not found" });
  }
  res.json(appointment);
});

router.post(api.appointments.create.path, async (req, res) => {
  try {
    const input = api.appointments.create.input.parse(req.body);
    const appointment = await storage.createAppointment(input);
    
    console.log("✅ BOOKING CREATED — NOTIFICATION SHOULD FIRE NOW", {
      bookingId: appointment?.id,
      timestamp: new Date().toISOString(),
    });

    const service = services.find(s => s.id === input.serviceId);
    const locations = await storage.getLocations();
    const location = input.locationId ? locations.find(l => l.id === input.locationId) : null;

    const notificationData = {
      id: appointment.id,
      clientName: input.clientName,
      clientEmail: input.clientEmail,
      clientPhone: input.clientPhone,
      serviceName: service?.name || input.serviceId,
      scheduledAt: new Date(input.scheduledAt),
      locationName: location?.name,
      notes: input.notes,
      eventType: "created" as const,
    };

    const notificationResults = await sendBookingNotifications(notificationData);

    console.log("[NOTIFICATION RESULT]", {
      bookingId: appointment.id,
      notificationResults,
    });

    await db.insert(notificationLogs).values({
      bookingId: appointment.id,
      payload: JSON.stringify(notificationResults),
      createdAt: new Date(),
    });

    // Broadcast real-time alert to all connected clients
    broadcast("booking:created", {
      id: appointment.id,
      clientName: input.clientName,
      serviceName: service?.name || input.serviceId,
      scheduledAt: input.scheduledAt,
      message: `New appointment from ${input.clientName} for ${service?.name || input.serviceId}`,
    });

    res.status(201).json(appointment);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({
        message: err.errors[0].message,
      });
    }
    console.error("Failed to create appointment:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

router.put(api.appointments.update.path, async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  try {
    const input = api.appointments.update.input.parse(req.body);
    const appointment = await storage.updateAppointment(req.params.id, input);
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    console.log("BOOKING UPDATED EVENT FIRED", appointment.id);

    const service = services.find(s => s.id === appointment.serviceId);
    const locations = await storage.getLocations();
    const location = appointment.locationId ? locations.find(l => l.id === appointment.locationId) : null;

    const notificationData = {
      id: appointment.id,
      clientName: appointment.clientName,
      clientEmail: appointment.clientEmail,
      clientPhone: appointment.clientPhone,
      serviceName: service?.name || appointment.serviceId,
      scheduledAt: new Date(appointment.scheduledAt),
      locationName: location?.name,
      notes: appointment.notes,
      eventType: "updated" as const,
    };

    const notificationResults = await sendBookingNotifications(notificationData);

    console.log("[NOTIFICATION RESULT]", {
      bookingId: appointment.id,
      notificationResults,
    });

    await db.insert(notificationLogs).values({
      bookingId: appointment.id,
      payload: JSON.stringify(notificationResults),
      createdAt: new Date(),
    });

    res.json(appointment);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({
        message: err.errors[0].message,
      });
    }
    res.status(500).json({ message: "Internal Server Error" });
  }
});

router.delete(api.appointments.delete.path, async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  try {
    await storage.deleteAppointment(req.params.id);
    res.sendStatus(200);
  } catch (err) {
    res.status(500).json({ message: "Internal Server Error" });
  }
});

router.post("/api/twilio/voice", async (req, res) => {
  const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice">
    Thank you for calling IFCDC Barbers App.
    If we miss your call, you will receive a text to book instantly.
  </Say>
</Response>`;
  
  res.type("text/xml");
  res.send(twiml);
});

router.post("/api/twilio/missed-call", async (req, res) => {
  const from = req.body.From;
  const fromPhone = process.env.TWILIO_FROM_NUMBER || process.env.TWILIO_PHONE_NUMBER;
  
  if (from && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && fromPhone) {
    try {
      const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      await twilioClient.messages.create({
        from: fromPhone,
        to: from,
        body: "Sorry we missed your call. You can reply here or book directly in the app."
      });
      console.log("Missed call SMS sent to", from);
    } catch (err) {
      console.error("Failed to send missed call SMS:", err);
    }
  }
  
  res.type("text/xml");
  res.send("<Response></Response>");
});

router.post("/api/twilio/sms", async (req, res) => {
  const incoming = (req.body.Body || "").toLowerCase();
  const from = req.body.From;
  const fromPhone = process.env.TWILIO_FROM_NUMBER || process.env.TWILIO_PHONE_NUMBER;

  let reply = "Thanks for texting us. How can we help?";

  if (incoming.includes("book")) {
    reply = "You can book directly in the app or reply with your preferred time.";
  }

  if (from && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && fromPhone) {
    try {
      const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      await twilioClient.messages.create({
        from: fromPhone,
        to: from,
        body: reply
      });
      console.log("SMS reply sent to", from);
    } catch (err) {
      console.error("Failed to send SMS reply:", err);
    }
  }

  res.type("text/xml");
  res.send("<Response></Response>");
});

router.post("/api/twilio/events", async (req, res) => {
  console.log("TWILIO EVENT RECEIVED", req.body);
  try {
    const { CallSid, CallStatus, MessageSid, MessageStatus, From, To } = req.body;

    const sid = CallSid || MessageSid;
    const channel = CallSid ? "voice" : "sms";
    const status = CallStatus || MessageStatus;

    await pool.query(
      "INSERT INTO twilio_events (id, sid, channel, status, from_number, to_number, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)",
      [crypto.randomUUID(), sid, channel, status, From, To, new Date()]
    );
    console.log(`Logged Twilio ${channel} event:`, status, "from", From);

    const missed = ["no-answer", "busy", "failed"].includes(CallStatus) && req.body.CallDuration === "0";
    if (missed) {
      const fromPhone = process.env.TWILIO_FROM_NUMBER || process.env.TWILIO_PHONE_NUMBER;
      
      if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && fromPhone) {
        try {
          const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
          await twilioClient.messages.create({
            from: fromPhone,
            to: From,
            body: "Sorry we missed your call. You can reply here or book directly in the app."
          });
          console.log("Missed call SMS sent to", From);
        } catch (smsErr) {
          console.error("Failed to send missed call SMS:", smsErr instanceof Error ? smsErr.message : smsErr);
        }
      }
    }

    res.sendStatus(200);
  } catch (err) {
    console.error("Failed to handle Twilio event:", err);
    res.sendStatus(200);
  }
});

export default router;
