import { db } from "../db";
import { sql } from "drizzle-orm";

interface AuditLogParams {
  actorId: number;
  action: string;
  targetId?: number | string;
  metadata?: Record<string, any>;
}

export const logAudit = async ({ actorId, action, targetId, metadata }: AuditLogParams) => {
  try {
    await db.execute(sql`
      INSERT INTO audit_logs (actor_id, action, target_id, metadata)
      VALUES (
        ${actorId}, 
        ${action}, 
        ${targetId ? String(targetId) : null}, 
        ${metadata ? JSON.stringify(metadata) : null}::jsonb
      )
    `);
  } catch (err) {
    console.error("Failed to log audit:", err);
  }
};
