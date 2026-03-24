import { users, services, locations, availability, appointments, mediaAssets, aboutSection, type User, type InsertUser, type Service, type InsertService, type Location, type InsertLocation, type Availability, type InsertAvailability, type Appointment, type InsertAppointment, type MediaAsset, type InsertMediaAsset, type AboutSection, type InsertAboutSection } from "@shared/schema";
import { desc } from "drizzle-orm";
import { db } from "./db";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";
import { geocodeAddress, buildAddressString } from "./utils/geocode";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  getUserByFirebaseUid(firebaseUid: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  createUser(user: InsertUser & { googleId?: string }): Promise<User>;
  updateUser(id: string, user: Partial<InsertUser>): Promise<User>;

  getServices(): Promise<Service[]>;
  getService(id: string): Promise<Service | undefined>;
  createService(service: InsertService): Promise<Service>;
  updateService(id: string, service: Partial<InsertService>): Promise<Service>;
  deleteService(id: string): Promise<void>;

  getLocations(): Promise<Location[]>;
  createLocation(location: InsertLocation): Promise<Location>;
  updateLocation(id: string, location: Partial<InsertLocation>): Promise<Location>;

  getAvailability(): Promise<Availability[]>;

  getAppointments(): Promise<Appointment[]>;
  getAppointment(id: string): Promise<Appointment | undefined>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment>;
  deleteAppointment(id: string): Promise<void>;

  getMediaAssets(category?: string): Promise<MediaAsset[]>;
  getMediaAsset(id: string): Promise<MediaAsset | undefined>;
  createMediaAsset(asset: InsertMediaAsset): Promise<MediaAsset>;
  updateMediaAsset(id: string, updates: Partial<InsertMediaAsset>): Promise<MediaAsset>;
  deleteMediaAsset(id: string): Promise<void>;

  getAboutSection(): Promise<AboutSection | undefined>;
  upsertAboutSection(data: InsertAboutSection): Promise<AboutSection>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.googleId, googleId));
    return user;
  }

  async getUserByFirebaseUid(firebaseUid: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.firebaseUid, firebaseUid));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async createUser(insertUser: InsertUser & { googleId?: string }): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({ ...insertUser, id: randomUUID() })
      .returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User> {
    const [user] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async getServices(): Promise<Service[]> {
    return await db.select().from(services);
  }

  async getService(id: string): Promise<Service | undefined> {
    const [service] = await db.select().from(services).where(eq(services.id, id));
    return service;
  }

  async createService(insertService: InsertService): Promise<Service> {
    const [service] = await db
      .insert(services)
      .values({ ...insertService, id: randomUUID() })
      .returning();
    return service;
  }

  async updateService(id: string, updates: Partial<InsertService>): Promise<Service> {
    const [service] = await db
      .update(services)
      .set(updates)
      .where(eq(services.id, id))
      .returning();
    return service;
  }

  async deleteService(id: string): Promise<void> {
    await db.delete(services).where(eq(services.id, id));
  }

  async getLocations(): Promise<Location[]> {
    return await db.select().from(locations);
  }

  async createLocation(insertLocation: InsertLocation): Promise<Location> {
    const addressString = buildAddressString(insertLocation);
    let lat = insertLocation.latitude;
    let lng = insertLocation.longitude;
    
    if (addressString && (!lat || !lng)) {
      const coords = await geocodeAddress(addressString);
      if (coords) {
        lat = coords.latitude.toString();
        lng = coords.longitude.toString();
      }
    }
    
    const [location] = await db
      .insert(locations)
      .values({ 
        ...insertLocation, 
        latitude: lat || "0",
        longitude: lng || "0",
      })
      .returning();
    return location;
  }

  async updateLocation(id: string, updates: Partial<InsertLocation>): Promise<Location> {
    const addressString = buildAddressString(updates);
    let finalUpdates = { ...updates };
    
    if (addressString) {
      const coords = await geocodeAddress(addressString);
      if (coords) {
        finalUpdates.latitude = coords.latitude.toString();
        finalUpdates.longitude = coords.longitude.toString();
      }
    }
    
    const [location] = await db
      .update(locations)
      .set(finalUpdates)
      .where(eq(locations.id, parseInt(id)))
      .returning();
    return location;
  }

  async getAvailability(): Promise<Availability[]> {
    return await db.select().from(availability);
  }

  async getAppointments(): Promise<Appointment[]> {
    return await db.select().from(appointments);
  }

  async getAppointment(id: string): Promise<Appointment | undefined> {
    const [appointment] = await db.select().from(appointments).where(eq(appointments.id, id));
    return appointment;
  }

  async createAppointment(insertAppointment: InsertAppointment): Promise<Appointment> {
    const [appointment] = await db
      .insert(appointments)
      .values({ ...insertAppointment, id: randomUUID() })
      .returning();
    return appointment;
  }

  async updateAppointment(id: string, updates: Partial<InsertAppointment>): Promise<Appointment> {
    const [appointment] = await db
      .update(appointments)
      .set(updates)
      .where(eq(appointments.id, id))
      .returning();
    return appointment;
  }

  async deleteAppointment(id: string): Promise<void> {
    await db.delete(appointments).where(eq(appointments.id, id));
  }

  async getMediaAssets(category?: string): Promise<MediaAsset[]> {
    if (category) {
      return await db.select().from(mediaAssets)
        .where(eq(mediaAssets.category, category))
        .orderBy(desc(mediaAssets.createdAt));
    }
    return await db.select().from(mediaAssets).orderBy(desc(mediaAssets.createdAt));
  }

  async getMediaAsset(id: string): Promise<MediaAsset | undefined> {
    const [asset] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, id));
    return asset;
  }

  async createMediaAsset(insertAsset: InsertMediaAsset): Promise<MediaAsset> {
    const [asset] = await db
      .insert(mediaAssets)
      .values({ ...insertAsset, id: randomUUID() })
      .returning();
    return asset;
  }

  async updateMediaAsset(id: string, updates: Partial<InsertMediaAsset>): Promise<MediaAsset> {
    const [asset] = await db
      .update(mediaAssets)
      .set(updates)
      .where(eq(mediaAssets.id, id))
      .returning();
    return asset;
  }

  async deleteMediaAsset(id: string): Promise<void> {
    await db.delete(mediaAssets).where(eq(mediaAssets.id, id));
  }

  async getAboutSection(): Promise<AboutSection | undefined> {
    const [section] = await db.select().from(aboutSection).limit(1);
    return section;
  }

  async upsertAboutSection(data: InsertAboutSection): Promise<AboutSection> {
    const existing = await this.getAboutSection();
    if (existing) {
      const [updated] = await db
        .update(aboutSection)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(aboutSection.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(aboutSection)
        .values({ ...data, updatedAt: new Date() })
        .returning();
      return created;
    }
  }
}

export const storage = new DatabaseStorage();
