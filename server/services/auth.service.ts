import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { db } from "../db";
import { sql } from "drizzle-orm";

const JWT_SECRET = process.env.JWT_SECRET || "fallback-dev-secret-change-in-production";

interface TokenPayload {
  userId: number;
  role: string;
}

export const authService = {
  generateToken(user: { id: number; role: string }): string {
    return jwt.sign(
      { userId: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: "7d" }
    );
  },

  verifyToken(token: string): TokenPayload | null {
    try {
      return jwt.verify(token, JWT_SECRET) as TokenPayload;
    } catch {
      return null;
    }
  },

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  },

  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  },

  async findUserByEmail(email: string) {
    const result = await db.execute(
      sql`SELECT * FROM users WHERE email = ${email} LIMIT 1`
    );
    return result.rows[0] || null;
  },

  async findUserById(id: string | number) {
    const result = await db.execute(
      sql`SELECT * FROM users WHERE id = ${id} LIMIT 1`
    );
    return result.rows[0] || null;
  },

  async updateUserRole(userId: string | number, role: string) {
    await db.execute(
      sql`UPDATE users SET role = ${role} WHERE id = ${userId}`
    );
  },

  isAdmin(role: string): boolean {
    return ["admin", "super_admin"].includes(role);
  },

  isSuperAdmin(role: string): boolean {
    return role === "super_admin";
  }
};
