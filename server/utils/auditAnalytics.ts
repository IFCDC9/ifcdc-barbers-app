import { db } from "../db";
import { sql } from "drizzle-orm";

export const getAdminActivitySummary = async () => {
  const result = await db.execute(sql`
    SELECT
      action,
      COUNT(*) AS total,
      MAX(created_at) AS last_occurred
    FROM audit_logs
    GROUP BY action
    ORDER BY total DESC
  `);
  return result.rows;
};

export const getAdminActivityByActor = async () => {
  const result = await db.execute(sql`
    SELECT
      al.actor_id,
      u.email as actor_email,
      COUNT(*) AS total_actions
    FROM audit_logs al
    LEFT JOIN users u ON al.actor_id::text = u.id::text
    GROUP BY al.actor_id, u.email
    ORDER BY total_actions DESC
  `);
  return result.rows;
};

export const getRecentAdminActions = async (limit = 50) => {
  const result = await db.execute(sql`
    SELECT 
      al.*,
      u.email as actor_email
    FROM audit_logs al
    LEFT JOIN users u ON al.actor_id::text = u.id::text
    ORDER BY al.created_at DESC
    LIMIT ${limit}
  `);
  return result.rows;
};
