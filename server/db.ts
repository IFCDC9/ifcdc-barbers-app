import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

const DATABASE_URL = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/ifcdc_barbers";
if (!process.env.DATABASE_URL) {
  console.warn("⚠️ DATABASE_URL not set - using default postgresql://postgres:postgres@localhost:5432/ifcdc_barbers");
}

export const pool = new Pool({ connectionString: DATABASE_URL });
export const db = drizzle(pool, { schema });
