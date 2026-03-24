#!/usr/bin/env node
/**
 * Test PostgreSQL connection. Run: node scripts/test-db-connection.js
 * If auth fails, update DATABASE_URL in .env with your actual postgres password.
 */
import "dotenv/config";
import pg from "pg";
const { Pool } = pg;

const url = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/ifcdc_barbers";
console.log("Testing connection to PostgreSQL...");

const pool = new Pool({ connectionString: url });
pool.query("SELECT 1")
  .then(() => {
    console.log("✓ Connected successfully");
    return pool.query("SELECT current_database()");
  })
  .then((r) => {
    console.log("  Database:", r.rows[0].current_database);
    pool.end();
    process.exit(0);
  })
  .catch((err) => {
    console.error("✗ Connection failed:", err.message);
    if (err.code === "28P01") {
      console.error("\n→ Password auth failed. Edit .env and set DATABASE_URL with your PostgreSQL password:");
      console.error("  DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/ifcdc_barbers");
    }
    pool.end();
    process.exit(1);
  });
