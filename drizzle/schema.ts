import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, index } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Serviços monitorados (Web Server, Database, DNS, SMTP)
 */
export const services = mysqlTable("services", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  type: mysqlEnum("type", ["web_server", "database", "dns", "smtp"]).notNull(),
  host: varchar("host", { length: 255 }).notNull(),
  port: int("port"),
  description: text("description"),
  enabled: boolean("enabled").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  typeIdx: index("type_idx").on(table.type),
}));

export type Service = typeof services.$inferSelect;
export type InsertService = typeof services.$inferInsert;

/**
 * Métricas coletadas dos serviços
 */
export const metrics = mysqlTable("metrics", {
  id: int("id").autoincrement().primaryKey(),
  serviceId: int("serviceId").notNull(),
  timestamp: timestamp("timestamp").notNull(),
  
  // Métricas comuns
  available: boolean("available").notNull(),
  latency: int("latency"), // em ms
  errorRate: int("errorRate"), // percentual * 100 (ex: 5.5% = 550)
  
  // Web Server específico
  requestsPerSecond: int("requestsPerSecond"),
  statusCode4xx: int("statusCode4xx"),
  statusCode5xx: int("statusCode5xx"),
  activeConnections: int("activeConnections"),
  
  // Database específico
  queriesPerSecond: int("queriesPerSecond"),
  transactionFailures: int("transactionFailures"),
  openConnections: int("openConnections"),
  cpuUsage: int("cpuUsage"), // percentual * 100
  memoryUsage: int("memoryUsage"), // percentual * 100
  ioLatency: int("ioLatency"), // em ms
  databaseSizeGB: int("databaseSizeGB"),
  slowQueries: int("slowQueries"),
  
  // DNS específico
  queriesPerSecond_dns: int("queriesPerSecond_dns"),
  failedResolutions: int("failedResolutions"),
  
  // SMTP específico
  deliveryRate: int("deliveryRate"), // percentual * 100
  queueLength: int("queueLength"),
  emailsPerMinute: int("emailsPerMinute"),
  rejections: int("rejections"),
  timeouts: int("timeouts"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  serviceTimestampIdx: index("service_timestamp_idx").on(table.serviceId, table.timestamp),
}));

export type Metric = typeof metrics.$inferSelect;
export type InsertMetric = typeof metrics.$inferInsert;

/**
 * Regras de alertas configuradas
 */
export const alertRules = mysqlTable("alert_rules", {
  id: int("id").autoincrement().primaryKey(),
  serviceId: int("serviceId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  metricType: varchar("metricType", { length: 100 }).notNull(), // ex: "latency", "errorRate", "available"
  operator: mysqlEnum("operator", ["gt", "lt", "eq", "gte", "lte"]).notNull(),
  threshold: int("threshold").notNull(),
  severity: mysqlEnum("severity", ["warning", "critical"]).notNull(), // warning = amarelo, critical = vermelho
  enabled: boolean("enabled").default(true).notNull(),
  emailNotification: boolean("emailNotification").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  serviceIdx: index("service_idx").on(table.serviceId),
}));

export type AlertRule = typeof alertRules.$inferSelect;
export type InsertAlertRule = typeof alertRules.$inferInsert;

/**
 * Histórico de alertas disparados
 */
export const alerts = mysqlTable("alerts", {
  id: int("id").autoincrement().primaryKey(),
  alertRuleId: int("alertRuleId").notNull(),
  serviceId: int("serviceId").notNull(),
  severity: mysqlEnum("severity", ["warning", "critical"]).notNull(),
  message: text("message").notNull(),
  metricValue: int("metricValue"),
  resolved: boolean("resolved").default(false).notNull(),
  resolvedAt: timestamp("resolvedAt"),
  triggeredAt: timestamp("triggeredAt").defaultNow().notNull(),
  notificationSent: boolean("notificationSent").default(false).notNull(),
}, (table) => ({
  serviceResolvedIdx: index("service_resolved_idx").on(table.serviceId, table.resolved),
  triggeredAtIdx: index("triggered_at_idx").on(table.triggeredAt),
}));

export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = typeof alerts.$inferInsert;

/**
 * Logs de segurança e anomalias
 */
export const securityLogs = mysqlTable("security_logs", {
  id: int("id").autoincrement().primaryKey(),
  serviceId: int("serviceId"),
  type: mysqlEnum("type", ["traffic_anomaly", "auth_failure", "config_change", "ddos_detection"]).notNull(),
  severity: mysqlEnum("severity", ["info", "warning", "critical"]).notNull(),
  sourceIp: varchar("sourceIp", { length: 45 }),
  description: text("description").notNull(),
  metadata: text("metadata"), // JSON string com dados adicionais
  acknowledged: boolean("acknowledged").default(false).notNull(),
  acknowledgedAt: timestamp("acknowledgedAt"),
  acknowledgedBy: int("acknowledgedBy"),
  detectedAt: timestamp("detectedAt").defaultNow().notNull(),
}, (table) => ({
  typeIdx: index("type_idx").on(table.type),
  detectedAtIdx: index("detected_at_idx").on(table.detectedAt),
  serviceIdx: index("service_idx").on(table.serviceId),
}));

export type SecurityLog = typeof securityLogs.$inferSelect;
export type InsertSecurityLog = typeof securityLogs.$inferInsert;

/**
 * Vulnerabilidades conhecidas por serviço
 */
export const vulnerabilities = mysqlTable("vulnerabilities", {
  id: int("id").autoincrement().primaryKey(),
  serviceId: int("serviceId").notNull(),
  cveId: varchar("cveId", { length: 50 }),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  severity: mysqlEnum("severity", ["low", "medium", "high", "critical"]).notNull(),
  status: mysqlEnum("status", ["open", "in_progress", "resolved", "accepted_risk"]).default("open").notNull(),
  detectedAt: timestamp("detectedAt").defaultNow().notNull(),
  resolvedAt: timestamp("resolvedAt"),
  notes: text("notes"),
}, (table) => ({
  serviceStatusIdx: index("service_status_idx").on(table.serviceId, table.status),
  severityIdx: index("severity_idx").on(table.severity),
}));

export type Vulnerability = typeof vulnerabilities.$inferSelect;
export type InsertVulnerability = typeof vulnerabilities.$inferInsert;
