import { eq, and, desc, gte, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, users, 
  services, Service, InsertService,
  metrics, Metric, InsertMetric,
  alertRules, AlertRule, InsertAlertRule,
  alerts, Alert, InsertAlert,
  securityLogs, SecurityLog, InsertSecurityLog,
  vulnerabilities, Vulnerability, InsertVulnerability
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============ User Functions ============

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============ Service Functions ============

export async function createService(service: InsertService): Promise<Service> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(services).values(service);
  const insertedId = Number(result[0].insertId);
  
  const inserted = await db.select().from(services).where(eq(services.id, insertedId)).limit(1);
  return inserted[0]!;
}

export async function getAllServices(): Promise<Service[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(services).orderBy(desc(services.createdAt));
}

export async function getServiceById(id: number): Promise<Service | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(services).where(eq(services.id, id)).limit(1);
  return result[0];
}

export async function updateService(id: number, updates: Partial<InsertService>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(services).set(updates).where(eq(services.id, id));
}

export async function deleteService(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(services).where(eq(services.id, id));
}

// ============ Metrics Functions ============

export async function insertMetric(metric: InsertMetric): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(metrics).values(metric);
}

export async function getMetricsByService(
  serviceId: number, 
  startTime?: Date, 
  endTime?: Date,
  limit: number = 1000
): Promise<Metric[]> {
  const db = await getDb();
  if (!db) return [];
  
  if (startTime && endTime) {
    return db.select()
      .from(metrics)
      .where(
        and(
          eq(metrics.serviceId, serviceId),
          gte(metrics.timestamp, startTime),
          lte(metrics.timestamp, endTime)
        )
      )
      .orderBy(desc(metrics.timestamp))
      .limit(limit);
  }
  
  return db.select()
    .from(metrics)
    .where(eq(metrics.serviceId, serviceId))
    .orderBy(desc(metrics.timestamp))
    .limit(limit);
}

export async function getLatestMetricByService(serviceId: number): Promise<Metric | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select()
    .from(metrics)
    .where(eq(metrics.serviceId, serviceId))
    .orderBy(desc(metrics.timestamp))
    .limit(1);
    
  return result[0];
}

export async function getMetricsStats(serviceId: number, hours: number = 24) {
  const db = await getDb();
  if (!db) return null;
  
  const startTime = new Date(Date.now() - hours * 60 * 60 * 1000);
  
  const result = await db.select({
    avgLatency: sql<number>`AVG(${metrics.latency})`,
    maxLatency: sql<number>`MAX(${metrics.latency})`,
    avgErrorRate: sql<number>`AVG(${metrics.errorRate})`,
    uptime: sql<number>`(SUM(CASE WHEN ${metrics.available} = 1 THEN 1 ELSE 0 END) * 100.0 / COUNT(*))`,
    totalChecks: sql<number>`COUNT(*)`,
  })
  .from(metrics)
  .where(
    and(
      eq(metrics.serviceId, serviceId),
      gte(metrics.timestamp, startTime)
    )
  );
  
  return result[0];
}

// ============ Alert Rules Functions ============

export async function createAlertRule(rule: InsertAlertRule): Promise<AlertRule> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(alertRules).values(rule);
  const insertedId = Number(result[0].insertId);
  
  const inserted = await db.select().from(alertRules).where(eq(alertRules.id, insertedId)).limit(1);
  return inserted[0]!;
}

export async function getAlertRulesByService(serviceId: number): Promise<AlertRule[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(alertRules).where(eq(alertRules.serviceId, serviceId));
}

export async function getAllAlertRules(): Promise<AlertRule[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(alertRules);
}

export async function updateAlertRule(id: number, updates: Partial<InsertAlertRule>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(alertRules).set(updates).where(eq(alertRules.id, id));
}

export async function deleteAlertRule(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.delete(alertRules).where(eq(alertRules.id, id));
}

// ============ Alerts Functions ============

export async function createAlert(alert: InsertAlert): Promise<Alert> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(alerts).values(alert);
  const insertedId = Number(result[0].insertId);
  
  const inserted = await db.select().from(alerts).where(eq(alerts.id, insertedId)).limit(1);
  return inserted[0]!;
}

export async function getActiveAlerts(): Promise<Alert[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(alerts)
    .where(eq(alerts.resolved, false))
    .orderBy(desc(alerts.triggeredAt));
}

export async function getAlertsByService(serviceId: number, limit: number = 100): Promise<Alert[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(alerts)
    .where(eq(alerts.serviceId, serviceId))
    .orderBy(desc(alerts.triggeredAt))
    .limit(limit);
}

export async function resolveAlert(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(alerts).set({
    resolved: true,
    resolvedAt: new Date(),
  }).where(eq(alerts.id, id));
}

export async function markAlertNotificationSent(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(alerts).set({
    notificationSent: true,
  }).where(eq(alerts.id, id));
}

// ============ Security Logs Functions ============

export async function createSecurityLog(log: InsertSecurityLog): Promise<SecurityLog> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(securityLogs).values(log);
  const insertedId = Number(result[0].insertId);
  
  const inserted = await db.select().from(securityLogs).where(eq(securityLogs.id, insertedId)).limit(1);
  return inserted[0]!;
}

export async function getSecurityLogs(limit: number = 100): Promise<SecurityLog[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(securityLogs)
    .orderBy(desc(securityLogs.detectedAt))
    .limit(limit);
}

export async function getUnacknowledgedSecurityLogs(): Promise<SecurityLog[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(securityLogs)
    .where(eq(securityLogs.acknowledged, false))
    .orderBy(desc(securityLogs.detectedAt));
}

export async function acknowledgeSecurityLog(id: number, userId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(securityLogs).set({
    acknowledged: true,
    acknowledgedAt: new Date(),
    acknowledgedBy: userId,
  }).where(eq(securityLogs.id, id));
}

// ============ Vulnerabilities Functions ============

export async function createVulnerability(vuln: InsertVulnerability): Promise<Vulnerability> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(vulnerabilities).values(vuln);
  const insertedId = Number(result[0].insertId);
  
  const inserted = await db.select().from(vulnerabilities).where(eq(vulnerabilities.id, insertedId)).limit(1);
  return inserted[0]!;
}

export async function getVulnerabilitiesByService(serviceId: number): Promise<Vulnerability[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(vulnerabilities)
    .where(eq(vulnerabilities.serviceId, serviceId))
    .orderBy(desc(vulnerabilities.detectedAt));
}

export async function getOpenVulnerabilities(): Promise<Vulnerability[]> {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(vulnerabilities)
    .where(eq(vulnerabilities.status, "open"))
    .orderBy(desc(vulnerabilities.severity), desc(vulnerabilities.detectedAt));
}

export async function updateVulnerability(id: number, updates: Partial<InsertVulnerability>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(vulnerabilities).set(updates).where(eq(vulnerabilities.id, id));
}
