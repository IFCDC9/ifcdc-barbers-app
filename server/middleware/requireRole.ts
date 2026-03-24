import { Request, Response, NextFunction } from "express";

export default function requireRole(allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!allowedRoles.includes((req.user as any)?.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    next();
  };
}

export const requireSuperAdmin = requireRole(["super_admin"]);
export const requireAdmin = requireRole(["super_admin", "admin"]);
export const requireBarber = requireRole(["super_admin", "admin", "barber"]);
export const requireClient = requireRole(["super_admin", "admin", "barber", "client"]);
