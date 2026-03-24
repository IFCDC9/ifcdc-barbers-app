import express from "express";
import { pool, db } from "../db";
import { sql } from "drizzle-orm";
import { sendEmailNotifications, BookingData } from "../notifications";
import authMiddleware from "../middleware/authMiddleware";
import requireRole from "../middleware/requireRole";
import { getAdminActivitySummary, getAdminActivityByActor, getRecentAdminActions } from "../utils/auditAnalytics";
import { logAudit } from "../utils/audit";
import { evaluateIncident } from "../utils/incidentAlert";

const router = express.Router();

router.use(authMiddleware);
router.use(requireRole(["admin", "super_admin"]));

router.get("/analytics/summary", async (req, res) => {
  try {
    const data = await getAdminActivitySummary();
    res.json(data);
  } catch (err) {
    console.error("Error fetching analytics summary:", err);
    res.status(500).json({ error: "Failed to fetch analytics" });
  }
});

router.get("/analytics/by-actor", async (req, res) => {
  try {
    const data = await getAdminActivityByActor();
    res.json(data);
  } catch (err) {
    console.error("Error fetching analytics by actor:", err);
    res.status(500).json({ error: "Failed to fetch analytics" });
  }
});

router.get("/analytics/recent", async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const data = await getRecentAdminActions(limit);
    res.json(data);
  } catch (err) {
    console.error("Error fetching recent actions:", err);
    res.status(500).json({ error: "Failed to fetch analytics" });
  }
});

router.post("/users/promote", requireRole(["super_admin"]), async (req, res) => {
  const { userId, role } = req.body;

  try {
    await db.execute(sql`UPDATE users SET role = ${role} WHERE id = ${userId}`);
    res.json({ success: true });
  } catch (err: any) {
    console.error("Error promoting user:", err);
    res.status(500).json({ error: err.message });
  }
});

router.get("/services", async (req, res) => {
  try {
    const services = await pool.query("SELECT * FROM services");
    res.json(services.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch services");
  }
});

router.post("/services", async (req, res) => {
  const { name, full_price, deposit } = req.body;
  try {
    await pool.query(
      "INSERT INTO services (id, name, description, price, duration, is_enabled, full_price, deposit, active) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
      [name.toLowerCase().replace(/\s+/g, '-'), name, '', full_price, 30, true, full_price, deposit, true]
    );
    res.send("Service added");
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to add service");
  }
});

router.put("/services/:id", async (req, res) => {
  const { full_price, deposit } = req.body;
  try {
    await pool.query(
      "UPDATE services SET full_price=$1, deposit=$2, price=$1 WHERE id=$3",
      [full_price, deposit, req.params.id]
    );
    res.send("Service updated");
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update service");
  }
});

router.delete("/services/:id", async (req, res) => {
  try {
    await pool.query("UPDATE services SET active=false WHERE id=$1", [req.params.id]);
    res.send("Service deactivated");
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to deactivate service");
  }
});

router.get("/map-pin", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT value FROM settings WHERE key = 'meeting_pin'"
    );
    if (result.rows.length > 0) {
      res.json(JSON.parse(result.rows[0].value));
    } else {
      res.json({ lat: 40.2204, lng: -74.0121 });
    }
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch map pin");
  }
});

router.post("/map-pin", async (req, res) => {
  const { lat, lng } = req.body;
  
  if (typeof lat !== "number" || typeof lng !== "number") {
    return res.status(400).json({ error: "lat and lng must be numbers" });
  }

  try {
    await pool.query(
      `INSERT INTO settings (key, value, updated_at) 
       VALUES ('meeting_pin', $1, NOW()) 
       ON CONFLICT (key) 
       DO UPDATE SET value = $1, updated_at = NOW()`,
      [JSON.stringify({ lat, lng })]
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update map pin");
  }
});

router.patch("/bookings/:id/status", async (req, res) => {
  const { status } = req.body;
  const bookingId = parseInt(req.params.id, 10);

  if (!status || isNaN(bookingId)) {
    return res.status(400).json({ error: "Invalid booking ID or status" });
  }

  try {
    await pool.query(
      "UPDATE bookings SET status = $1 WHERE id = $2",
      [status, bookingId]
    );
    res.sendStatus(200);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to update booking status");
  }
});

router.get("/bookings", async (_req, res) => {
  try {
    const bookings = await db.execute(sql`
      SELECT 
        b.id,
        COALESCE(c.name, u.name, 'Unknown') as client_name,
        COALESCE(s.name, 'Unknown Service') as service,
        b.date,
        b.time_slot as time,
        COALESCE(b.status, CASE WHEN b.paid = true THEN 'confirmed' ELSE 'pending' END) as status,
        b.created_at
      FROM bookings b
      LEFT JOIN clients c ON b.user_id = c.id
      LEFT JOIN users u ON b.user_id::text = u.id
      LEFT JOIN services s ON b.service_id::text = s.id
      ORDER BY b.date DESC, b.time_slot DESC
    `);
    
    const formatted = bookings.rows.map(row => ({
      id: row.id,
      clientName: row.client_name,
      service: row.service,
      date: row.date,
      time: row.time,
      status: row.status,
      createdAt: row.created_at
    }));
    
    res.json(formatted);
  } catch (err) {
    console.error(err);
    res.status(500).send("Failed to fetch bookings");
  }
});

router.get("/barbers", async (req, res) => {
  const status = req.query.status as string | undefined;

  try {
    let result;
    if (status) {
      result = await db.execute(sql`
        SELECT 
          b.id,
          b.profile_photo as profile_image,
          b.name as display_name,
          b.status,
          b.subscription_status,
          b.trial_ends_at,
          b.created_at,
          (SELECT COUNT(*) FROM services WHERE is_active = true) as services_count
        FROM barbers b
        WHERE b.status = ${status}
        ORDER BY b.created_at DESC
      `);
    } else {
      result = await db.execute(sql`
        SELECT 
          b.id,
          b.profile_photo as profile_image,
          b.name as display_name,
          b.status,
          b.subscription_status,
          b.trial_ends_at,
          b.created_at,
          (SELECT COUNT(*) FROM services WHERE is_active = true) as services_count
        FROM barbers b
        ORDER BY b.created_at DESC
      `);
    }
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch barbers" });
  }
});

router.post("/barbers/:id/approve", async (req, res) => {
  const barberId = parseInt(req.params.id, 10);
  const adminId = (req.user as any)?.id;

  if (isNaN(barberId)) {
    return res.status(400).json({ error: "Invalid barber ID" });
  }

  try {
    await db.execute(sql`
      UPDATE barbers
      SET
        status = 'active',
        approved_at = NOW(),
        approved_by = ${adminId}
      WHERE id = ${barberId}
        AND subscription_status IN ('trial_active', 'paid_active')
    `);

    res.json({ success: true, message: "Barber approved and live" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to approve barber" });
  }
});

router.post("/barbers/:id/reject", async (req, res) => {
  const barberId = parseInt(req.params.id, 10);
  const adminId = (req.user as any)?.id;

  if (isNaN(barberId)) {
    return res.status(400).json({ error: "Invalid barber ID" });
  }

  try {
    await db.execute(sql`
      UPDATE barbers
      SET status = 'rejected'
      WHERE id = ${barberId}
    `);

    res.json({ success: true, message: "Barber rejected" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to reject barber" });
  }
});

router.post("/barbers/:id/suspend", async (req, res) => {
  const barberId = parseInt(req.params.id, 10);

  if (isNaN(barberId)) {
    return res.status(400).json({ error: "Invalid barber ID" });
  }

  try {
    await db.execute(sql`
      UPDATE barbers
      SET status = 'suspended'
      WHERE id = ${barberId}
    `);

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to suspend barber" });
  }
});

router.post("/test-email", async (req, res) => {
  const { email } = req.body;
  
  if (!email) {
    return res.status(400).json({ error: "Email address required" });
  }

  try {
    const testBooking: BookingData = {
      id: "test-" + Date.now(),
      clientName: "Test Client",
      clientEmail: email,
      clientPhone: null,
      serviceName: "Test Haircut",
      scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      barber: "Test Barber",
      locationName: "Main Shop",
      notes: "This is a test email",
      price: "25.00",
    };

    const result = await sendEmailNotifications(testBooking);
    
    res.json({
      success: true,
      message: "Test email sent",
      results: result,
    });
  } catch (err) {
    console.error("Test email failed:", err);
    res.status(500).json({
      error: "Failed to send test email",
      details: err instanceof Error ? err.message : "Unknown error",
    });
  }
});

export default router;
