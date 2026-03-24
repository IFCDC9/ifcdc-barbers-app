import { pgTable, text, varchar, integer, boolean, timestamp, numeric, serial, doublePrecision } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey(), 
  firebaseUid: text("firebase_uid").unique(),
  email: text("email").notNull().unique(),
  googleId: text("google_id").unique(),
  password: text("password"), 
  username: text("username"),
  displayName: text("display_name"),
  bio: text("bio"),
  profilePhoto: varchar("profile_photo", { length: 255 }),
  authProvider: varchar("auth_provider", { length: 50 }),
  role: varchar("role", { length: 50 }).default("client"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  googleAccessToken: text("google_access_token"),
  googleRefreshToken: text("google_refresh_token"),
  instagramUrl: text("instagram_url"),
  facebookUrl: text("facebook_url"),
  tiktokUrl: text("tiktok_url"),
  twitterUrl: text("twitter_url"),
  youtubeUrl: text("youtube_url"),
  websiteUrl: text("website_url"),
});

export const socialLinks = pgTable("social_links", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  platform: text("platform").notNull(),
  url: text("url").notNull(),
  approved: boolean("approved").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const organizations = pgTable("organizations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").unique(),
  planTier: text("plan_tier").default("free"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const services = pgTable("services", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  imageUrl: text("image_url"),
  duration: integer("duration").default(30).notNull(),
  requiresDeposit: boolean("requires_deposit").default(false).notNull(),
  depositAmount: numeric("deposit_amount", { precision: 10, scale: 2 }),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  name: text("name"),
  streetAddress: text("street_address"),
  city: text("city"),
  state: text("state"),
  zip: text("zip"),
  description: text("description"),
  latitude: numeric("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: numeric("longitude", { precision: 10, scale: 7 }).notNull(),
  notes: text("notes"),
  isActive: boolean("is_active").default(true).notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const serviceLocations = pgTable("service_locations", {
  id: serial("id").primaryKey(),
  displayName: text("display_name").notNull(),
  formattedAddress: text("formatted_address"),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const barbers = pgTable("barbers", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id),
  name: text("name").notNull(),
  bio: text("bio"),
  profilePhoto: text("profile_photo"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  role: varchar("role", { length: 20 }).default("barber"),
  status: varchar("status", { length: 20 }).default("trial"),
  subscriptionStatus: varchar("subscription_status", { length: 20 }).default("trial_active"),
  trialEndsAt: timestamp("trial_ends_at"),
  approvedAt: timestamp("approved_at"),
  approvedBy: varchar("approved_by").references(() => users.id),
});

export const barberLocations = pgTable("barber_locations", {
  id: serial("id").primaryKey(),
  barberId: integer("barber_id").notNull().references(() => barbers.id),
  locationId: integer("location_id").notNull().references(() => serviceLocations.id),
  isDefault: boolean("is_default").default(false),
  effectiveFrom: timestamp("effective_from"),
  effectiveTo: timestamp("effective_to"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const appointmentEta = pgTable("appointment_eta", {
  id: serial("id").primaryKey(),
  appointmentId: varchar("appointment_id").unique().references(() => appointments.id),
  barberLatitude: doublePrecision("barber_latitude"),
  barberLongitude: doublePrecision("barber_longitude"),
  etaMinutes: integer("eta_minutes"),
  status: text("status"), // 'en_route', 'arrived', 'expired'
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const availability = pgTable("availability", {
  id: varchar("id").primaryKey(),
  dayOfWeek: integer("day_of_week").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
});

export const appointments = pgTable("appointments", {
  id: varchar("id").primaryKey(),
  serviceId: varchar("service_id").notNull(),
  barberId: integer("barber_id").references(() => barbers.id),
  locationId: varchar("location_id"),
  customLocationLabel: text("custom_location_label"),
  clientName: text("client_name").notNull(),
  clientEmail: text("client_email").notNull(),
  clientPhone: text("client_phone"),
  scheduledAt: timestamp("scheduled_at").notNull(),
  notes: text("notes"),
  status: text("status").notNull().default("pending"), // pending, confirmed, cancelled, completed
});

export const mediaAssets = pgTable("media_assets", {
  id: varchar("id").primaryKey(),
  title: text("title"),
  description: text("description"),
  mediaType: text("media_type").notNull(), // 'image' or 'video'
  mimeType: text("mime_type"),
  fileSizeBytes: integer("file_size_bytes"),
  objectPath: text("object_path").notNull(),
  category: text("category").notNull().default("gallery"), // gallery, portfolio, promo
  isFeatured: boolean("is_featured").default(false).notNull(),
  position: integer("position").default(0).notNull(),
  uploadedBy: varchar("uploaded_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const clients = pgTable("clients", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  phone: varchar("phone", { length: 20 }).unique(),
  email: varchar("email", { length: 255 }),
  name: varchar("name", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const bookings = pgTable("bookings", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  clientId: integer("client_id").references(() => clients.id),
  serviceName: varchar("service_name", { length: 255 }),
  price: numeric("price", { precision: 10, scale: 2 }),
  appointmentTime: timestamp("appointment_time"),
  status: varchar("status", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const twilioEvents = pgTable("twilio_events", {
  id: varchar("id").primaryKey(),
  sid: text("sid"),
  channel: text("channel"), // 'voice' or 'sms'
  status: text("status"),
  fromNumber: text("from_number"),
  toNumber: text("to_number"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const messages = pgTable("messages", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  bookingId: integer("booking_id").references(() => bookings.id),
  senderRole: varchar("sender_role", { length: 20 }).notNull(), // 'admin' | 'client'
  senderId: varchar("sender_id", { length: 255 }),
  channel: varchar("channel", { length: 20 }).notNull(), // 'chat' | 'sms' | 'video'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const notifications = pgTable("notifications", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  type: varchar("type", { length: 50 }).notNull(), // 'booking', 'reminder', 'cancellation'
  recipientEmail: text("recipient_email").notNull().default("bookifcdcbarbersapp@gmail.com"),
  recipientPhone: text("recipient_phone"),
  channel: varchar("channel", { length: 20 }).notNull(), // 'email' | 'sms'
  status: varchar("status", { length: 20 }).notNull().default("pending"), // 'pending', 'sent', 'failed'
  payload: text("payload"), // JSON stringified booking data
  errorMessage: text("error_message"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const calendarLogs = pgTable("calendar_logs", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  bookingId: varchar("booking_id"),
  deliveredTo: text("delivered_to").notNull(),
  eventType: varchar("event_type", { length: 20 }).notNull().default("created"),
  status: varchar("status", { length: 20 }).notNull().default("sent"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const reminderLogs = pgTable("reminder_logs", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  bookingId: varchar("booking_id").notNull(),
  channel: varchar("channel", { length: 20 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("sent"),
  errorMessage: text("error_message"),
  sentAt: timestamp("sent_at").defaultNow().notNull(),
});

export const notificationLogs = pgTable("notification_logs", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  bookingId: varchar("booking_id").notNull(),
  payload: text("payload").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const aboutSection = pgTable("about_section", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  title: varchar("title", { length: 255 }),
  shortBio: text("short_bio"),
  longBio: text("long_bio"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  firebaseUid: true,
  email: true,
  password: true,
  username: true,
  displayName: true,
  bio: true,
  authProvider: true,
  role: true,
  isActive: true,
  googleAccessToken: true,
  googleRefreshToken: true,
});

export const insertOrganizationSchema = createInsertSchema(organizations).pick({
  name: true,
  slug: true,
  planTier: true,
});

// Allowed social media platforms
export const ALLOWED_PLATFORMS = [
  'instagram',
  'facebook',
  'tiktok',
  'twitter',
  'youtube',
  'website'
] as const;

export type SocialPlatform = typeof ALLOWED_PLATFORMS[number];

export const insertSocialLinkSchema = createInsertSchema(socialLinks).pick({
  userId: true,
  platform: true,
  url: true,
}).extend({
  platform: z.enum(ALLOWED_PLATFORMS),
});

export const insertServiceSchema = createInsertSchema(services).pick({
  name: true,
  description: true,
  price: true,
  imageUrl: true,
  duration: true,
  requiresDeposit: true,
  depositAmount: true,
  isActive: true,
}).extend({
  price: z.union([z.string(), z.number()]),
  depositAmount: z.union([z.string(), z.number()]).nullable().optional(),
});

export const insertLocationSchema = createInsertSchema(locations).pick({
  label: true,
  name: true,
  streetAddress: true,
  city: true,
  state: true,
  zip: true,
  description: true,
  latitude: true,
  longitude: true,
  notes: true,
  isActive: true,
});

export const insertServiceLocationSchema = createInsertSchema(serviceLocations).pick({
  displayName: true,
  formattedAddress: true,
  latitude: true,
  longitude: true,
  isActive: true,
});

export const insertBarberSchema = createInsertSchema(barbers).pick({
  userId: true,
  name: true,
  bio: true,
  profilePhoto: true,
  isActive: true,
});

export const insertBarberLocationSchema = createInsertSchema(barberLocations).pick({
  barberId: true,
  locationId: true,
  isDefault: true,
  effectiveFrom: true,
  effectiveTo: true,
});

export const insertAppointmentEtaSchema = createInsertSchema(appointmentEta).pick({
  appointmentId: true,
  barberLatitude: true,
  barberLongitude: true,
  etaMinutes: true,
  status: true,
  expiresAt: true,
});

export const insertAvailabilitySchema = createInsertSchema(availability).pick({
  dayOfWeek: true,
  startTime: true,
  endTime: true,
  isActive: true,
});

export const insertAppointmentSchema = createInsertSchema(appointments).pick({
  serviceId: true,
  locationId: true,
  clientName: true,
  clientEmail: true,
  clientPhone: true,
  scheduledAt: true,
  notes: true,
  status: true,
}).extend({
  scheduledAt: z.coerce.date(),
  locationId: z.string().nullable().optional(),
  clientPhone: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  status: z.string().optional(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type SocialLink = typeof socialLinks.$inferSelect;
export type InsertSocialLink = z.infer<typeof insertSocialLinkSchema>;

export type Organization = typeof organizations.$inferSelect;
export type InsertOrganization = z.infer<typeof insertOrganizationSchema>;

export type Service = typeof services.$inferSelect;
export type InsertService = z.infer<typeof insertServiceSchema>;

export type Location = typeof locations.$inferSelect;
export type InsertLocation = z.infer<typeof insertLocationSchema>;

export type ServiceLocation = typeof serviceLocations.$inferSelect;
export type InsertServiceLocation = z.infer<typeof insertServiceLocationSchema>;

export type Barber = typeof barbers.$inferSelect;
export type InsertBarber = z.infer<typeof insertBarberSchema>;

export type BarberLocation = typeof barberLocations.$inferSelect;
export type InsertBarberLocation = z.infer<typeof insertBarberLocationSchema>;

export type AppointmentEta = typeof appointmentEta.$inferSelect;
export type InsertAppointmentEta = z.infer<typeof insertAppointmentEtaSchema>;

export type Availability = typeof availability.$inferSelect;
export type InsertAvailability = z.infer<typeof insertAvailabilitySchema>;

export type Appointment = typeof appointments.$inferSelect;
export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;

export const insertMediaAssetSchema = createInsertSchema(mediaAssets).pick({
  title: true,
  description: true,
  mediaType: true,
  mimeType: true,
  fileSizeBytes: true,
  objectPath: true,
  category: true,
  isFeatured: true,
  position: true,
  uploadedBy: true,
});

export type MediaAsset = typeof mediaAssets.$inferSelect;
export type InsertMediaAsset = z.infer<typeof insertMediaAssetSchema>;

export const insertClientSchema = createInsertSchema(clients).pick({
  phone: true,
  email: true,
  name: true,
});

export type Client = typeof clients.$inferSelect;
export type InsertClient = z.infer<typeof insertClientSchema>;

export const insertBookingSchema = createInsertSchema(bookings).pick({
  clientId: true,
  serviceName: true,
  price: true,
  appointmentTime: true,
  status: true,
});

export type Booking = typeof bookings.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;

export const insertMessageSchema = createInsertSchema(messages).pick({
  bookingId: true,
  senderRole: true,
  senderId: true,
  channel: true,
  content: true,
}).extend({
  senderRole: z.enum(["admin", "client"]),
  channel: z.enum(["chat", "sms", "video"]),
});

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;

export const insertNotificationSchema = createInsertSchema(notifications).pick({
  type: true,
  recipientEmail: true,
  recipientPhone: true,
  channel: true,
  status: true,
  payload: true,
  errorMessage: true,
  sentAt: true,
}).extend({
  type: z.enum(["booking", "reminder", "cancellation"]),
  channel: z.enum(["email", "sms"]),
  status: z.enum(["pending", "sent", "failed"]).optional(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;

export const insertAboutSectionSchema = createInsertSchema(aboutSection).pick({
  title: true,
  shortBio: true,
  longBio: true,
});

export type AboutSection = typeof aboutSection.$inferSelect;
export type InsertAboutSection = z.infer<typeof insertAboutSectionSchema>;

export const settings = pgTable("settings", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const businessProfile = pgTable("business_profile", {
  id: serial("id").primaryKey(),
  appName: text("app_name").notNull().default("IFCDC BARBERS APP"),
  businessName: text("business_name").notNull().default("IFCDC BARBERS APP"),
  phone: text("phone").default("+13313168167"),
  phoneDisplay: text("phone_display").default("(331) 316-8167"),
  email: text("email"),
  address: text("address"),
  website: text("website"),
  logoUrl: text("logo_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertBusinessProfileSchema = createInsertSchema(businessProfile).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type BusinessProfile = typeof businessProfile.$inferSelect;
export type InsertBusinessProfile = z.infer<typeof insertBusinessProfileSchema>;

export const insertSettingSchema = createInsertSchema(settings).pick({
  key: true,
  value: true,
});

export type Setting = typeof settings.$inferSelect;
export type InsertSetting = z.infer<typeof insertSettingSchema>;

// Chatbot tables
export const chatConversations = pgTable("chat_conversations", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  title: text("title").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const chatMessages = pgTable("chat_messages", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  conversationId: integer("conversation_id").notNull().references(() => chatConversations.id, { onDelete: "cascade" }),
  role: varchar("role", { length: 20 }).notNull(), // 'user' | 'assistant'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertChatConversationSchema = createInsertSchema(chatConversations).omit({
  id: true,
  createdAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

export type ChatConversation = typeof chatConversations.$inferSelect;
export type InsertChatConversation = z.infer<typeof insertChatConversationSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;

export const barberReports = pgTable("barber_reports", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  barberId: integer("barber_id").notNull().references(() => barbers.id),
  reporterId: varchar("reporter_id").references(() => users.id),
  reason: varchar("reason", { length: 50 }).notNull(),
  details: text("details"),
  status: varchar("status", { length: 20 }).default("pending"),
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertBarberReportSchema = createInsertSchema(barberReports).pick({
  barberId: true,
  reporterId: true,
  reason: true,
  details: true,
});

export type BarberReport = typeof barberReports.$inferSelect;
export type InsertBarberReport = z.infer<typeof insertBarberReportSchema>;

export const conversations = pgTable("conversations", {
  id: varchar("id").primaryKey(),
  bookingId: varchar("booking_id"),
  barberId: integer("barber_id").notNull().references(() => barbers.id),
  clientId: varchar("client_id").references(() => users.id),
  status: varchar("status", { length: 20 }).default("open"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertConversationSchema = createInsertSchema(conversations).pick({
  bookingId: true,
  barberId: true,
  clientId: true,
  status: true,
});

export type Conversation = typeof conversations.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;

export const videoSessions = pgTable("video_sessions", {
  id: varchar("id").primaryKey(),
  bookingId: varchar("booking_id"),
  barberId: integer("barber_id").references(() => barbers.id),
  clientId: varchar("client_id").references(() => users.id),
  status: varchar("status", { length: 20 }).default("scheduled"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertVideoSessionSchema = createInsertSchema(videoSessions).pick({
  bookingId: true,
  barberId: true,
  clientId: true,
  status: true,
});

export type VideoSession = typeof videoSessions.$inferSelect;
export type InsertVideoSession = z.infer<typeof insertVideoSessionSchema>;

export const incidents = pgTable("incidents", {
  id: serial("id").primaryKey(),
  severity: varchar("severity", { length: 16 }),
  message: text("message"),
  actorId: integer("actor_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertIncidentSchema = createInsertSchema(incidents).omit({
  id: true,
  createdAt: true,
});

export type Incident = typeof incidents.$inferSelect;
export type InsertIncident = z.infer<typeof insertIncidentSchema>;
