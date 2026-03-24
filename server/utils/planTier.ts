import { db } from "../db";
import { sql } from "drizzle-orm";

export type PlanTier = 'free' | 'pro' | 'enterprise';

export interface PlanFeatures {
  maxBarbers: number;
  maxLocations: number;
  etaTracking: boolean;
  smsNotifications: boolean;
  customBranding: boolean;
  analyticsAdvanced: boolean;
}

const PLAN_FEATURES: Record<PlanTier, PlanFeatures> = {
  free: {
    maxBarbers: 1,
    maxLocations: 1,
    etaTracking: false,
    smsNotifications: false,
    customBranding: false,
    analyticsAdvanced: false,
  },
  pro: {
    maxBarbers: 5,
    maxLocations: 3,
    etaTracking: true,
    smsNotifications: true,
    customBranding: true,
    analyticsAdvanced: false,
  },
  enterprise: {
    maxBarbers: -1, // unlimited
    maxLocations: -1, // unlimited
    etaTracking: true,
    smsNotifications: true,
    customBranding: true,
    analyticsAdvanced: true,
  },
};

export function getPlanFeatures(planTier: PlanTier): PlanFeatures {
  return PLAN_FEATURES[planTier] || PLAN_FEATURES.free;
}

export function isFeatureEnabled(planTier: PlanTier, feature: keyof PlanFeatures): boolean {
  const features = getPlanFeatures(planTier);
  const value = features[feature];
  return typeof value === 'boolean' ? value : value !== 0;
}

export function requirePro(planTier: string | null | undefined): boolean {
  return planTier === 'pro' || planTier === 'enterprise';
}

export function requireEnterprise(planTier: string | null | undefined): boolean {
  return planTier === 'enterprise';
}

export async function getOrganizationPlanTier(orgId: number): Promise<PlanTier> {
  const result = await db.execute(sql`
    SELECT plan_tier FROM organizations WHERE id = ${orgId}
  `);
  
  if (result.rows.length > 0) {
    return (result.rows[0] as any).plan_tier as PlanTier || 'free';
  }
  return 'free';
}
