import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import passport from "passport";
import session from "express-session";
import pgSession from "connect-pg-simple";
import { pool, db } from "./db";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { google } from "googleapis";
import { createPaypalOrder, capturePaypalOrder, loadPaypalDefault } from "./paypal";
import authRoutes, { setupGoogleStrategy } from "./routes/auth";
import bookingRoutes from "./routes/booking";
import paymentRoutes from "./routes/payments";
import adminRoutes from "./routes/admin.routes";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage";
import { registerChatRoutes } from "./replit_integrations/chat";
import multer from "multer";
import path from "path";
import { APP_CONFIG, BUSINESS_CONTACT } from "../config/appConfig.js";
import { logAudit } from "./utils/audit";
import { evaluateIncident } from "./utils/incidentAlert";
import rateLimit from "express-rate-limit";
import { jwtAuth } from "./middleware/jwtAuth";

const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: "Too many attempts, please try again later" }
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: "Too many requests, please slow down" }
});

const adminLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: "Too many admin requests" }
});

const profileStorage = multer.diskStorage({
  destination: "uploads/profile",
  filename: (req, file, cb) => {
    const user = req.user as any;
    cb(null, `${user.id}-${Date.now()}${path.extname(file.originalname)}`);
  }
});

const serviceStorage = multer.diskStorage({
  destination: "uploads/services",
  filename: (req, file, cb) => {
    cb(null, `service-${Date.now()}${path.extname(file.originalname)}`);
  }
});

const uploadProfile = multer({ 
  storage: profileStorage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

const uploadServiceImage = multer({ 
  storage: serviceStorage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const PgSession = pgSession(session);
  app.use(
    session({
      store: new PgSession({
        pool,
        tableName: 'session', 
        createTableIfMissing: true,
      }),
      secret: process.env.SESSION_SECRET || "repl_secret",
      resave: false,
      saveUninitialized: false,
      cookie: {
        maxAge: 30 * 24 * 60 * 60 * 1000,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      },
    })
  );

  app.use(passport.initialize());
  app.use(passport.session());
  app.use(jwtAuth);

  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  setupGoogleStrategy();

  app.get("/health", (req, res) => {
    res.json({ status: "IFCDC Barbers App is live" });
  });

  // GET /api/location/active and /api/service-location/active
  const getActiveLocation = async (req: any, res: any) => {
    try {
      const result = await db.execute(sql`
        SELECT label, latitude, longitude, notes
        FROM locations
        WHERE is_active = true
        ORDER BY updated_at DESC
        LIMIT 1
      `);
      res.json(result.rows[0] || null);
    } catch (err) {
      console.error("Error fetching active location:", err);
      res.status(500).json({ message: "Failed to fetch location" });
    }
  };
  app.get('/api/location/active', getActiveLocation);
  app.get('/api/service-location/active', getActiveLocation);

  // PUT /api/location/active
  app.put('/api/location/active', async (req, res) => {
    try {
      const { label, latitude, longitude, notes = null } = req.body;

      await db.execute(sql`UPDATE locations SET is_active = false`);

      await db.execute(sql`
        INSERT INTO locations (label, latitude, longitude, notes, is_active)
        VALUES (${label}, ${latitude}, ${longitude}, ${notes}, true)
      `);

      res.json({ success: true });
    } catch (err) {
      console.error("Error updating active location:", err);
      res.status(500).json({ message: "Failed to update location" });
    }
  });

  // GET /api/appointment/:id/location - Cascading location lookup
  // Priority: 1. Appointment Location → 2. Barber Default Location → 3. Global Default Location
  app.get('/api/appointment/:id/location', async (req, res) => {
    try {
      const { id } = req.params;

      // Get appointment with location and barber info
      const appointmentResult = await db.execute(sql`
        SELECT a.location_id, a.barber_id, a.custom_location_label,
               l.label, l.latitude, l.longitude, l.notes
        FROM appointments a
        LEFT JOIN locations l ON a.location_id::integer = l.id
        WHERE a.id = ${id}
      `);

      if (appointmentResult.rows.length === 0) {
        return res.status(404).json({ message: "Appointment not found" });
      }

      const appointment = appointmentResult.rows[0] as any;

      // 1. Check if appointment has a specific location
      if (appointment.latitude) {
        return res.json({
          source: 'appointment',
          label: appointment.custom_location_label || appointment.label,
          latitude: appointment.latitude,
          longitude: appointment.longitude,
          notes: appointment.notes
        });
      }

      // 2. Check barber's default location
      if (appointment.barber_id) {
        const barberLocationResult = await db.execute(sql`
          SELECT sl.display_name as label, sl.latitude, sl.longitude, sl.formatted_address as notes
          FROM barber_locations bl
          JOIN service_locations sl ON bl.location_id = sl.id
          WHERE bl.barber_id = ${appointment.barber_id}
            AND bl.is_default = true
            AND sl.is_active = true
          LIMIT 1
        `);

        if (barberLocationResult.rows.length > 0) {
          const row = barberLocationResult.rows[0] as any;
          return res.json({
            source: 'barber',
            label: row.label,
            latitude: row.latitude,
            longitude: row.longitude,
            notes: row.notes
          });
        }
      }

      // 3. Fall back to global default location
      const globalResult = await db.execute(sql`
        SELECT label, latitude, longitude, notes
        FROM locations
        WHERE is_active = true
        ORDER BY updated_at DESC
        LIMIT 1
      `);

      if (globalResult.rows.length > 0) {
        const row = globalResult.rows[0] as any;
        return res.json({
          source: 'global',
          label: row.label,
          latitude: row.latitude,
          longitude: row.longitude,
          notes: row.notes
        });
      }

      res.json(null);
    } catch (err) {
      console.error("Error fetching appointment location:", err);
      res.status(500).json({ message: "Failed to fetch location" });
    }
  });

  app.use("/", authRoutes);
  app.use("/", bookingRoutes);
  app.use(paymentRoutes);
  app.use("/admin", adminRoutes);
  
  registerObjectStorageRoutes(app);
  registerChatRoutes(app);

  app.post("/api/video-sessions/start", async (req, res) => {
    try {
      const { booking_id, barber_id, client_id } = req.body;

      if (!barber_id) {
        return res.status(400).json({ error: "barber_id is required" });
      }

      const sessionId = crypto.randomUUID();
      await db.execute(sql`
        INSERT INTO video_sessions (id, booking_id, barber_id, client_id, status)
        VALUES (${sessionId}, ${booking_id || null}, ${barber_id}, ${client_id || null}, 'active')
      `);

      res.json({ session_id: sessionId, status: 'active' });
    } catch (err) {
      console.error("Error starting video session:", err);
      res.status(500).json({ error: "Failed to start video session" });
    }
  });

  app.post("/api/video-sessions/:sessionId/join", async (req, res) => {
    const { sessionId } = req.params;

    try {
      const result = await db.execute(sql`
        SELECT * FROM video_sessions WHERE id = ${sessionId} AND status = 'active'
      `);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Active session not found" });
      }

      res.json({ session_id: sessionId, status: 'joined' });
    } catch (err) {
      console.error("Error joining video session:", err);
      res.status(500).json({ error: "Failed to join video session" });
    }
  });

  app.post("/api/video-sessions/:sessionId/end", async (req, res) => {
    const { sessionId } = req.params;

    try {
      await db.execute(sql`
        UPDATE video_sessions SET status = 'ended' WHERE id = ${sessionId}
      `);

      res.json({ session_id: sessionId, status: 'ended' });
    } catch (err) {
      console.error("Error ending video session:", err);
      res.status(500).json({ error: "Failed to end video session" });
    }
  });

  app.post("/api/messages", async (req, res) => {
    try {
      const { conversation_id, sender_role, message } = req.body;

      if (!conversation_id || !sender_role || !message) {
        return res.status(400).json({ error: "conversation_id, sender_role, and message are required" });
      }

      if (!['barber', 'client'].includes(sender_role)) {
        return res.status(400).json({ error: "sender_role must be 'barber' or 'client'" });
      }

      const result = await db.execute(sql`
        INSERT INTO messages (booking_id, sender_role, content, channel)
        VALUES (${conversation_id}, ${sender_role}, ${message}, 'chat')
        RETURNING id, booking_id as conversation_id, sender_role, content as message, created_at
      `);

      res.json(result.rows[0]);
    } catch (err) {
      console.error("Error sending message:", err);
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  app.get("/api/conversations/:bookingId", async (req, res) => {
    const { bookingId } = req.params;

    try {
      const convResult = await db.execute(sql`
        SELECT * FROM conversations WHERE booking_id = ${bookingId} LIMIT 1
      `);

      if (convResult.rows.length === 0) {
        return res.status(404).json({ error: "Conversation not found" });
      }

      const conversation = convResult.rows[0] as any;

      const messagesResult = await db.execute(sql`
        SELECT id, conversation_id, sender_role, content as message, created_at
        FROM messages
        WHERE booking_id = ${conversation.id}::text
        ORDER BY created_at ASC
      `);

      res.json({
        ...conversation,
        messages: messagesResult.rows
      });
    } catch (err) {
      console.error("Error fetching conversation:", err);
      res.status(500).json({ error: "Failed to fetch conversation" });
    }
  });

  app.post("/api/reports", async (req, res) => {
    try {
      const { barber_id, reason, details } = req.body;
      const reporterId = (req.user as any)?.id || null;

      if (!barber_id || !reason) {
        return res.status(400).json({ error: "barber_id and reason are required" });
      }

      const validReasons = ['inappropriate_content', 'unprofessional', 'no_show', 'harassment', 'other'];
      if (!validReasons.includes(reason)) {
        return res.status(400).json({ error: "Invalid reason" });
      }

      await db.execute(sql`
        INSERT INTO barber_reports (barber_id, reporter_id, reason, details)
        VALUES (${barber_id}, ${reporterId}, ${reason}, ${details || null})
      `);

      res.json({ success: true });
    } catch (err) {
      console.error("Error creating report:", err);
      res.status(500).json({ error: "Failed to create report" });
    }
  });

  // Serve uploaded files statically
  const express = await import("express");
  app.use("/uploads", express.default.static("uploads"));

  // Profile photo upload
  app.post("/api/profile/photo", (req, res, next) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  }, uploadProfile.single("photo"), async (req, res) => {
    try {
      const user = req.user as any;
      const file = req.file;
      
      if (!file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const photoPath = `/uploads/profile/${file.filename}`;
      
      await pool.query(
        "UPDATE users SET profile_photo = $1 WHERE id = $2",
        [photoPath, user.id]
      );

      res.json({ success: true, photo: photoPath });
    } catch (err) {
      console.error("Error uploading profile photo:", err);
      res.status(500).json({ message: "Failed to upload photo" });
    }
  });

  // Media assets API
  app.get("/api/media", async (req, res) => {
    try {
      const category = req.query.category as string | undefined;
      const assets = await storage.getMediaAssets(category);
      res.json(assets);
    } catch (err) {
      console.error("Error fetching media:", err);
      res.status(500).json({ message: "Failed to fetch media" });
    }
  });

  const mediaUploadSchema = z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    mediaType: z.enum(["image", "video"]),
    mimeType: z.string().optional(),
    fileSizeBytes: z.number().optional(),
    objectPath: z.string().min(1, "Object path is required"),
    category: z.string().optional().default("gallery"),
  });

  app.post("/api/media", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      const validated = mediaUploadSchema.parse(req.body);

      const asset = await storage.createMediaAsset({
        title: validated.title,
        description: validated.description,
        mediaType: validated.mediaType,
        mimeType: validated.mimeType,
        fileSizeBytes: validated.fileSizeBytes,
        objectPath: validated.objectPath,
        category: validated.category,
        uploadedBy: (req.user as any).id,
      });
      
      res.status(201).json(asset);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Error creating media:", err);
      res.status(500).json({ message: "Failed to create media asset" });
    }
  });

  app.delete("/api/media/:id", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      await storage.deleteMediaAsset(req.params.id);
      res.json({ success: true });
    } catch (err) {
      console.error("Error deleting media:", err);
      res.status(500).json({ message: "Failed to delete media asset" });
    }
  });

  app.get(api.owner.getProfile.path, (req, res) => {
    if (req.isAuthenticated()) {
      res.json(req.user);
    } else {
      res.status(401).json({ message: "Unauthorized" });
    }
  });

  app.put(api.owner.updateProfile.path, async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    try {
      const input = api.owner.updateProfile.input.parse(req.body);
      // @ts-ignore - passport adds user to req
      const userId = req.user.id;
      const updatedUser = await storage.updateUser(userId, input);
      res.json(updatedUser);
    } catch (err) {
       if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
        });
      }
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get(api.services.list.path, async (req, res) => {
    const services = await storage.getServices();
    res.json(services);
  });

  app.post("/api/services/upload-image", uploadServiceImage.single("image"), async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ message: "No image uploaded" });
      }
      const imageUrl = `/uploads/services/${file.filename}`;
      res.json({ imageUrl });
    } catch (err) {
      console.error("Error uploading service image:", err);
      res.status(500).json({ message: "Failed to upload image" });
    }
  });

  app.post(api.services.create.path, uploadServiceImage.single("image"), async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    try {
      const body = req.body;
      const parsedBody = {
        name: body.name,
        description: body.description || null,
        price: Number(body.price),
        duration: body.duration ? Number(body.duration) : 30,
        requiresDeposit: body.requiresDeposit === "true" || body.requiresDeposit === true,
        depositAmount: body.depositAmount ? Number(body.depositAmount) : null,
        isActive: body.isActive !== "false" && body.isActive !== false,
        imageUrl: req.file ? `/uploads/services/${req.file.filename}` : (body.imageUrl || null),
      };
      
      const input = api.services.create.input.parse(parsedBody);
      const storageInput = {
        ...input,
        price: input.price.toFixed(2),
        depositAmount: input.depositAmount != null ? input.depositAmount.toFixed(2) : null,
      };
      const service = await storage.createService(storageInput);
      res.status(201).json(service);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
        });
      }
      console.error("Error creating service:", err);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.put(api.services.update.path, uploadServiceImage.single("image"), async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      const body = req.body;
      const parsedBody = {
        name: body.name,
        description: body.description || null,
        price: Number(body.price),
        duration: body.duration ? Number(body.duration) : 30,
        requiresDeposit: body.requiresDeposit === "true" || body.requiresDeposit === true,
        depositAmount: body.depositAmount ? Number(body.depositAmount) : null,
        isActive: body.isActive !== "false" && body.isActive !== false,
        imageUrl: req.file ? `/uploads/services/${req.file.filename}` : (body.imageUrl || null),
      };
      
      const input = api.services.update.input.parse(parsedBody);
      const storageInput = {
        ...input,
        price: input.price.toFixed(2),
        depositAmount: input.depositAmount != null ? input.depositAmount.toFixed(2) : null,
      };
      const updatedService = await storage.updateService(req.params.id, storageInput);
      if (!updatedService) {
        return res.status(404).json({ message: "Service not found" });
      }
      res.json(updatedService);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
        });
      }
      console.error("Error updating service:", err);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.delete(api.services.delete.path, async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      await storage.deleteService(req.params.id);
      res.sendStatus(200);
    } catch (err) {
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get(api.locations.list.path, async (req, res) => {
    const locations = await storage.getLocations();
    res.json(locations);
  });

  app.post(api.locations.create.path, async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    try {
      const input = api.locations.create.input.parse(req.body);
      const location = await storage.createLocation(input);
      res.status(201).json(location);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
        });
      }
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.put(api.locations.update.path, async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    try {
      const input = api.locations.update.input.parse(req.body);
      const location = await storage.updateLocation(req.params.id, input);
      if (!location) {
        return res.status(404).json({ message: "Location not found" });
      }
      res.json(location);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
        });
      }
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get(api.availability.list.path, async (req, res) => {
    const availabilityList = await storage.getAvailability();
    res.json(availabilityList);
  });

  app.post("/calendar/events", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = req.user as any;
    if (!user.googleAccessToken) {
      return res.status(400).json({ message: "Google Calendar not connected" });
    }

    try {
      const { summary, description, startDateTime, endDateTime, location } = req.body;

      if (!summary || !startDateTime || !endDateTime) {
        return res.status(400).json({ message: "summary, startDateTime, and endDateTime are required" });
      }

      const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET
      );

      oauth2Client.setCredentials({
        access_token: user.googleAccessToken,
        refresh_token: user.googleRefreshToken,
      });

      const calendar = google.calendar({ version: "v3", auth: oauth2Client });

      const response = await calendar.events.insert({
        calendarId: "primary",
        requestBody: {
          summary: summary || "IFCDC Barbers Appointment",
          description: description,
          start: { dateTime: startDateTime },
          end: { dateTime: endDateTime },
          location: location,
        },
      });

      res.status(201).json(response.data);
    } catch (err: any) {
      console.error("Calendar event insert error:", err);
      res.status(500).json({ message: err.message || "Failed to create calendar event" });
    }
  });

  app.get("/calendar/freebusy", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = req.user as any;
    if (!user.googleAccessToken) {
      return res.status(400).json({ message: "Google Calendar not connected" });
    }

    try {
      const { timeMin, timeMax } = req.query;

      if (!timeMin || !timeMax) {
        return res.status(400).json({ message: "timeMin and timeMax are required" });
      }

      const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET
      );

      oauth2Client.setCredentials({
        access_token: user.googleAccessToken,
        refresh_token: user.googleRefreshToken,
      });

      const calendar = google.calendar({ version: "v3", auth: oauth2Client });

      const response = await calendar.freebusy.query({
        requestBody: {
          timeMin: timeMin as string,
          timeMax: timeMax as string,
          items: [{ id: "primary" }],
        },
      });

      res.json(response.data);
    } catch (err: any) {
      console.error("Calendar freebusy error:", err);
      res.status(500).json({ message: err.message || "Failed to fetch calendar data" });
    }
  });

  // Simple email pipeline test (no auth required for testing)
  app.get("/test-email", async (req, res) => {
    try {
      const nodemailer = await import("nodemailer");
      const transporter = nodemailer.default.createTransport({
        service: "gmail",
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });

      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: process.env.EMAIL_USER,
        subject: "IFCDC Barbers App – Email Pipeline Test",
        text: "Email credentials are fully operational.",
      });

      res.send("Test email dispatched successfully!");
    } catch (err: any) {
      console.error("Test email error:", err);
      res.status(500).send("FAILED: " + err.message);
    }
  });

  app.get("/paypal/setup", async (req, res) => {
    await loadPaypalDefault(req, res);
  });

  app.post("/paypal/order", async (req, res) => {
    await createPaypalOrder(req, res);
  });

  app.post("/paypal/order/:orderID/capture", async (req, res) => {
    await capturePaypalOrder(req, res);
  });

  // Email alert test (admin only)
  app.get("/email-alert-test", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = req.user as any;
    if (user.role !== "admin" && user.role !== "super_admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    try {
      const { sendEmailNotifications, sendSMSNotifications } = await import("./notifications");
      await sendEmailNotifications({
        clientName: "Test Client",
        clientEmail: "test@example.com",
        serviceName: "Test Service",
        scheduledAt: new Date(),
      });
      await sendSMSNotifications({
        clientName: "Test Client",
        clientEmail: "test@example.com",
        serviceName: "Test Service",
        scheduledAt: new Date(),
      });
      res.send("NOTIFICATIONS SENT");
    } catch (err: any) {
      console.error(err);
      res.status(500).send("FAILED: " + err.message);
    }
  });

  // Quick alert test - sends to admin phone (admin only)
  app.get("/alert-test", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = req.user as any;
    if (user.role !== "admin" && user.role !== "super_admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    try {
      const twilio = await import("twilio");
      const client = twilio.default(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
      );

      const msg = await client.messages.create({
        body: "IFCDC BARBERS APP: Alert system is live.",
        from: process.env.TWILIO_PHONE_NUMBER,
        to: process.env.ADMIN_PHONE || "+17327435048"
      });

      res.send("ALERT SENT: " + msg.sid);
    } catch (err: any) {
      console.error(err);
      res.status(500).send("FAILED: " + err.message);
    }
  });

  // Test notification endpoint (admin only)
  app.post("/test-notification", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = req.user as any;
    if (user.role !== "admin" && user.role !== "super_admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ message: "Phone number required" });
    }

    try {
      const twilio = await import("twilio");
      const client = twilio.default(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
      );

      let toPhone = phone.replace(/\D/g, "");
      if (!toPhone.startsWith("1") && toPhone.length === 10) {
        toPhone = "1" + toPhone;
      }
      toPhone = "+" + toPhone;

      const message = await client.messages.create({
        body: "IFCDC BARBERS APP - Notification test successful.",
        from: process.env.TWILIO_PHONE_NUMBER,
        to: toPhone
      });

      res.json({ success: true, messageId: message.sid });
    } catch (err: any) {
      console.error(err);
      res.status(500).json({ message: err.message });
    }
  });

  // Admin notification test endpoint using mailer service
  app.get("/admin/test-notification", async (req, res) => {
    try {
      const transporter = (await import("./services/mailer")).default;
      
      await transporter.sendMail({
        from: `"IFCDC Barbers App" <${process.env.GMAIL_USER}>`,
        to: process.env.NOTIFICATION_EMAIL,
        subject: "Test Notification",
        text: "Notification system is operational.",
      });
      res.send("✅ Notification test sent");
    } catch (err: any) {
      console.error("❌ Notification test failed:", err);
      res.status(500).send("Notification failure: " + err.message);
    }
  });

  // Business contact endpoint
  app.get("/api/business/contact", (req, res) => {
    res.json({
      phone: APP_CONFIG.mainPhone,
      businessName: APP_CONFIG.businessName,
    });
  });

  // Public barbers endpoint - only returns approved barbers with active subscriptions
  app.get("/api/barbers", async (req, res) => {
    try {
      const result = await db.execute(sql`
        SELECT *
        FROM barbers
        WHERE status = 'active'
          AND subscription_status IN ('trial_active', 'paid_active')
      `);
      res.json(result.rows);
    } catch (err: any) {
      console.error("Error fetching barbers:", err);
      res.status(500).json({ message: "Failed to fetch barbers" });
    }
  });

  // Verify iOS subscription receipt and update barber status
  app.post("/api/subscriptions/verify", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { receiptData } = req.body;
    const user = req.user as any;

    if (!receiptData) {
      return res.status(400).json({ message: "Receipt data required" });
    }

    try {
      const { verifyAppleReceipt, extractEntitlement, updateBarberSubscription } = await import("./services/subscriptions");
      
      const appleResponse = await verifyAppleReceipt(receiptData);
      const entitlement = extractEntitlement(appleResponse);

      // Find barber by user ID and update subscription
      const barberResult = await db.execute(sql`
        SELECT id FROM barbers WHERE user_id = ${user.id}
      `);
      
      if (barberResult.rows.length === 0) {
        return res.status(404).json({ message: "Barber profile not found" });
      }

      const barberId = (barberResult.rows[0] as any).id;
      await updateBarberSubscription(barberId, entitlement);

      res.json({
        success: true,
        subscription_status: entitlement,
      });
    } catch (err: any) {
      console.error("Error verifying subscription:", err);
      res.status(500).json({ message: "Failed to verify subscription" });
    }
  });

  // Update business profile (admin only)
  app.put("/api/business/contact", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = req.user as any;
    if (user.role !== "admin" && user.role !== "super_admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    try {
      const { phone, phoneDisplay, businessName, email, address, website, logoUrl } = req.body;
      await db.execute(sql`
        UPDATE business_profile 
        SET phone = ${phone || '+13313168167'},
            phone_display = ${phoneDisplay || '(331) 316-8167'},
            business_name = ${businessName || 'IFCDC BARBERS APP'},
            email = ${email || null},
            address = ${address || null},
            website = ${website || null},
            logo_url = ${logoUrl || null},
            updated_at = NOW()
        WHERE id = 1
      `);
      res.json({ success: true });
    } catch (err: any) {
      console.error("Error updating business profile:", err);
      res.status(500).json({ message: err.message });
    }
  });

  // About Section routes
  app.get("/api/about", async (req, res) => {
    try {
      const result = await db.execute(sql`SELECT * FROM about_section LIMIT 1`);
      res.json(result.rows[0] || null);
    } catch (err: any) {
      console.error("Error fetching about section:", err);
      res.status(500).json({ message: err.message });
    }
  });

  // Get owner social links (public endpoint)
  app.get("/api/owner/social-links", async (req, res) => {
    try {
      // Get the first admin user's social links
      const result = await db.execute(sql`
        SELECT instagram_url, facebook_url, tiktok_url, website_url 
        FROM users 
        WHERE role = 'admin' 
        LIMIT 1
      `);
      if (result.rows.length > 0) {
        const row = result.rows[0] as any;
        res.json({
          instagramUrl: row.instagram_url || null,
          facebookUrl: row.facebook_url || null,
          tiktokUrl: row.tiktok_url || null,
          websiteUrl: row.website_url || null,
        });
      } else {
        res.json({});
      }
    } catch (err: any) {
      console.error("Error fetching owner social links:", err);
      res.status(500).json({ message: err.message });
    }
  });

  // Social Links CRUD endpoints
  const ALLOWED_PLATFORMS = ['instagram', 'facebook', 'tiktok', 'twitter', 'youtube', 'website'];

  // Get all social links for current user
  app.get("/api/social-links", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = req.user as any;
    try {
      const result = await db.execute(sql`
        SELECT * FROM social_links WHERE user_id = ${user.id} ORDER BY created_at DESC
      `);
      res.json(result.rows);
    } catch (err: any) {
      console.error("Error fetching social links:", err);
      res.status(500).json({ message: err.message });
    }
  });

  // Get social links for a specific user (public - only approved links)
  app.get("/api/users/:id/social-links", async (req, res) => {
    const { id } = req.params;
    try {
      const result = await db.execute(sql`
        SELECT id, platform, url, created_at 
        FROM social_links 
        WHERE user_id = ${id} AND approved = true 
        ORDER BY platform ASC
      `);
      res.json(result.rows);
    } catch (err: any) {
      console.error("Error fetching user social links:", err);
      res.status(500).json({ message: err.message });
    }
  });

  // Role-based platform restrictions
  const canUsePlatform = (role: string, platform: string): boolean => {
    const policy: Record<string, string[]> = {
      admin: ALLOWED_PLATFORMS,
      barber: ['instagram', 'tiktok', 'facebook'],
      user: []
    };
    return policy[role]?.includes(platform.toLowerCase()) ?? false;
  };

  // Create or update a social link
  app.post("/api/social-links", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = req.user as any;
    const { platform, url } = req.body;

    if (!platform || !url) {
      return res.status(400).json({ error: "Platform and URL are required" });
    }

    const normalizedPlatform = platform.toLowerCase();

    if (!ALLOWED_PLATFORMS.includes(normalizedPlatform)) {
      return res.status(400).json({ error: "Invalid platform" });
    }

    // Role-based platform restriction
    if (!canUsePlatform(user.role, normalizedPlatform)) {
      return res.status(403).json({ error: "Platform not allowed for role" });
    }

    // Barbers need approval, others auto-approved
    const approved = user.role === 'barber' ? false : true;

    try {
      // Upsert: update if exists, insert if not
      const existing = await db.execute(sql`
        SELECT id FROM social_links WHERE user_id = ${user.id} AND platform = ${normalizedPlatform}
      `);

      let result;
      if (existing.rows.length > 0) {
        result = await db.execute(sql`
          UPDATE social_links 
          SET url = ${url}, approved = ${approved}, updated_at = NOW()
          WHERE user_id = ${user.id} AND platform = ${normalizedPlatform}
          RETURNING *
        `);
      } else {
        result = await db.execute(sql`
          INSERT INTO social_links (user_id, platform, url, approved, created_at, updated_at)
          VALUES (${user.id}, ${normalizedPlatform}, ${url}, ${approved}, NOW(), NOW())
          RETURNING *
        `);
      }

      // Audit logging for admin actions
      if (user.role === 'admin' || user.role === 'super_admin') {
        await logAudit({
          actorId: user.id,
          action: 'UPDATED_SOCIAL_LINK',
          targetType: 'user',
          targetId: user.id,
          ipAddress: req.ip || 'unknown'
        });
      }

      res.json({ success: true, data: result.rows[0] });
    } catch (err: any) {
      console.error("Error creating/updating social link:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Update a social link
  app.put("/api/social-links/:id", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = req.user as any;
    const { id } = req.params;
    const { platform, url } = req.body;

    if (platform && !ALLOWED_PLATFORMS.includes(platform.toLowerCase())) {
      return res.status(400).json({ 
        message: `Invalid platform. Allowed: ${ALLOWED_PLATFORMS.join(', ')}` 
      });
    }

    try {
      const result = await db.execute(sql`
        UPDATE social_links 
        SET platform = COALESCE(${platform?.toLowerCase()}, platform),
            url = COALESCE(${url}, url),
            updated_at = NOW()
        WHERE id = ${id} AND user_id = ${user.id}
        RETURNING *
      `);
      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Social link not found" });
      }
      res.json(result.rows[0]);
    } catch (err: any) {
      console.error("Error updating social link:", err);
      res.status(500).json({ message: err.message });
    }
  });

  // Delete a social link
  app.delete("/api/social-links/:id", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = req.user as any;
    const { id } = req.params;

    try {
      const result = await db.execute(sql`
        DELETE FROM social_links WHERE id = ${id} AND user_id = ${user.id} RETURNING id
      `);
      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Social link not found" });
      }
      res.json({ success: true, deleted: id });
    } catch (err: any) {
      console.error("Error deleting social link:", err);
      res.status(500).json({ message: err.message });
    }
  });

  // Admin: Update any social link (approve/reject/edit)
  app.patch("/api/admin/social-links/:id", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = req.user as any;
    if (user.role !== "admin" && user.role !== "super_admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const { id } = req.params;
    const { approved, url, platform } = req.body;

    try {
      // Build dynamic update
      const updates: string[] = [];
      const values: any[] = [];

      if (typeof approved === 'boolean') {
        updates.push('approved');
        values.push(approved);
      }
      if (url) {
        updates.push('url');
        values.push(url);
      }
      if (platform && ALLOWED_PLATFORMS.includes(platform.toLowerCase())) {
        updates.push('platform');
        values.push(platform.toLowerCase());
      }

      if (updates.length === 0) {
        return res.status(400).json({ message: "No valid fields to update" });
      }

      const result = await db.execute(sql`
        UPDATE social_links 
        SET approved = COALESCE(${typeof approved === 'boolean' ? approved : null}, approved),
            url = COALESCE(${url || null}, url),
            platform = COALESCE(${platform ? platform.toLowerCase() : null}, platform),
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `);

      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Social link not found" });
      }

      // Audit log with specific action
      const auditAction = typeof approved === 'boolean' 
        ? (approved ? 'APPROVED_SOCIAL_LINK' : 'DISABLED_SOCIAL_LINK')
        : 'UPDATED_SOCIAL_LINK';
      await logAudit({
        actorId: user.id,
        action: auditAction,
        targetType: 'social_link',
        targetId: id,
        ipAddress: req.ip || 'unknown'
      });

      res.json({ success: true, data: result.rows[0] });
    } catch (err: any) {
      console.error("Error updating social link:", err);
      res.status(500).json({ message: err.message });
    }
  });

  // Admin: Get all pending social links for approval
  app.get("/api/admin/social-links/pending", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = req.user as any;
    if (user.role !== "admin" && user.role !== "super_admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    try {
      const result = await db.execute(sql`
        SELECT sl.*, u.email, u.display_name 
        FROM social_links sl
        JOIN users u ON sl.user_id = u.id
        WHERE sl.approved = false
        ORDER BY sl.created_at DESC
      `);
      res.json(result.rows);
    } catch (err: any) {
      console.error("Error fetching pending social links:", err);
      res.status(500).json({ message: err.message });
    }
  });

  // Super Admin: Promote/demote user roles
  app.post("/api/admin/users/promote", adminLimiter, async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    const currentUser = req.user as any;
    if (currentUser.role !== "super_admin") {
      return res.status(403).json({ error: "Super admin access required" });
    }

    const { userId, newRole, confirm } = req.body;
    
    if (confirm !== true) {
      return res.status(400).json({ error: "Confirmation required" });
    }
    
    const validRoles = ["client", "barber", "admin", "super_admin"];
    
    if (!validRoles.includes(newRole)) {
      return res.status(400).json({ error: "Invalid role" });
    }

    try {
      await db.execute(sql`UPDATE users SET role = ${newRole} WHERE id = ${userId}`);
      
      await logAudit({
        actorId: currentUser.id,
        action: 'PROMOTED_USER',
        targetId: userId,
        metadata: { newRole }
      });
      
      await evaluateIncident('PROMOTED_USER', currentUser.id, { targetId: userId, newRole });

      res.json({ message: "User role updated successfully" });
    } catch (err: any) {
      console.error("Error promoting user:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Admin: View audit logs
  app.get("/api/admin/audit-logs", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = req.user as any;
    if (user.role !== "admin" && user.role !== "super_admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;

    try {
      const result = await db.execute(sql`
        SELECT 
          al.id,
          al.actor_id,
          u.email as actor_email,
          u.display_name as actor_name,
          al.action,
          al.target_type,
          al.target_id,
          al.ip_address,
          al.created_at
        FROM audit_logs al
        LEFT JOIN users u ON al.actor_id = u.id
        ORDER BY al.created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `);
      res.json(result.rows);
    } catch (err: any) {
      console.error("Error fetching audit logs:", err);
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/about/update", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = req.user as any;
    if (user.role !== "admin" && user.role !== "super_admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    try {
      const { title, short_bio, long_bio, image_url } = req.body;
      
      // Save current version first
      await db.execute(sql`
        INSERT INTO about_section_versions
        (about_id, title, short_bio, long_bio, image_url)
        SELECT id, title, short_bio, long_bio, image_url
        FROM about_section WHERE id=1
      `);
      
      // Update live content
      await db.execute(
        sql`UPDATE about_section
         SET title=${title || ''}, short_bio=${short_bio || ''}, long_bio=${long_bio || ''}, image_url=${image_url || ''}, updated_at=NOW(), updated_by=${user.email || ''}
         WHERE id=1`
      );

      res.json({ success: true });
    } catch (err: any) {
      console.error("Error updating about section:", err);
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/about/rollback/:versionId", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const user = req.user as any;
    if (user.role !== "admin" && user.role !== "super_admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    try {
      const { versionId } = req.params;
      
      // Get the version to restore
      const version = await db.execute(
        sql`SELECT * FROM about_section_versions WHERE id=${versionId}`
      );
      
      if (version.rows.length === 0) {
        return res.status(404).json({ message: "Version not found" });
      }
      
      const v = version.rows[0];
      
      // Save current state before rollback
      await db.execute(sql`
        INSERT INTO about_section_versions
        (about_id, title, short_bio, long_bio, image_url)
        SELECT id, title, short_bio, long_bio, image_url
        FROM about_section WHERE id=1
      `);
      
      // Restore the selected version
      await db.execute(
        sql`UPDATE about_section 
         SET title=${v.title}, short_bio=${v.short_bio}, long_bio=${v.long_bio}, image_url=${v.image_url}, updated_at=NOW(), updated_by=${user.email}
         WHERE id=1`
      );

      res.json({ success: true });
    } catch (err: any) {
      console.error("Error rolling back about section:", err);
      res.status(500).json({ message: err.message });
    }
  });

  return httpServer;
}
