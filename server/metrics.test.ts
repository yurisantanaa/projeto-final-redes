import { describe, expect, it, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import * as db from "./db";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createTestContext(): { ctx: TrpcContext; user: AuthenticatedUser } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return { ctx, user };
}

describe("Services Management", () => {
  it("should create a new service", async () => {
    const { ctx } = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const service = await caller.services.create({
      name: "Test Web Server",
      type: "web_server",
      host: "test.example.com",
      port: 443,
      description: "Test web server for unit tests",
      enabled: true,
    });

    expect(service).toBeDefined();
    expect(service.name).toBe("Test Web Server");
    expect(service.type).toBe("web_server");
    expect(service.enabled).toBe(true);
  });

  it("should list all services", async () => {
    const { ctx } = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const services = await caller.services.list();

    expect(Array.isArray(services)).toBe(true);
  });

  it("should get service by id", async () => {
    const { ctx } = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Create a service first
    const created = await caller.services.create({
      name: "Test Service for Get",
      type: "database",
      host: "db.test.com",
      enabled: true,
    });

    // Get the service
    const service = await caller.services.getById({ id: created.id });

    expect(service).toBeDefined();
    expect(service?.id).toBe(created.id);
    expect(service?.name).toBe("Test Service for Get");
  });

  it("should update a service", async () => {
    const { ctx } = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Create a service
    const created = await caller.services.create({
      name: "Original Name",
      type: "dns",
      host: "dns.test.com",
      enabled: true,
    });

    // Update it
    await caller.services.update({
      id: created.id,
      name: "Updated Name",
      description: "Updated description",
    });

    // Verify update
    const updated = await caller.services.getById({ id: created.id });
    expect(updated?.name).toBe("Updated Name");
    expect(updated?.description).toBe("Updated description");
  });
});

describe("Metrics Ingestion", () => {
  it("should ingest web server metrics", async () => {
    const { ctx } = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Create a service first
    const service = await caller.services.create({
      name: "Test Web Server for Metrics",
      type: "web_server",
      host: "api.test.com",
      enabled: true,
    });

    // Ingest metric (public procedure, no auth needed)
    const publicCaller = appRouter.createCaller({
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: () => {} } as TrpcContext["res"],
    });

    const result = await publicCaller.metrics.ingest({
      serviceId: service.id,
      timestamp: new Date(),
      available: true,
      latency: 150,
      requestsPerSecond: 450,
      errorRate: 200, // 2%
      statusCode4xx: 5,
      statusCode5xx: 2,
      activeConnections: 120,
    });

    expect(result.success).toBe(true);
  });

  it("should retrieve metrics for a service", async () => {
    const { ctx } = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Create service
    const service = await caller.services.create({
      name: "Test Service for Metrics Retrieval",
      type: "database",
      host: "db.test.com",
      enabled: true,
    });

    // Ingest some metrics
    const publicCaller = appRouter.createCaller({
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: () => {} } as TrpcContext["res"],
    });

    await publicCaller.metrics.ingest({
      serviceId: service.id,
      timestamp: new Date(),
      available: true,
      queriesPerSecond: 1200,
    });

    // Retrieve metrics
    const metrics = await caller.metrics.getByService({
      serviceId: service.id,
      startDate: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
      endDate: new Date(),
      limit: 100,
    });

    expect(Array.isArray(metrics)).toBe(true);
    expect(metrics.length).toBeGreaterThan(0);
  });

  it("should calculate service statistics", async () => {
    const { ctx } = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Create service
    const service = await caller.services.create({
      name: "Test Service for Stats",
      type: "web_server",
      host: "stats.test.com",
      enabled: true,
    });

    // Ingest multiple metrics
    const publicCaller = appRouter.createCaller({
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: () => {} } as TrpcContext["res"],
    });

    for (let i = 0; i < 5; i++) {
      await publicCaller.metrics.ingest({
        serviceId: service.id,
        timestamp: new Date(Date.now() - i * 60000), // Every minute
        available: true,
        latency: 100 + i * 10,
        errorRate: 100, // 1%
      });
    }

    // Get statistics
    const stats = await caller.metrics.getStats({
      serviceId: service.id,
      hours: 1, // Last hour
    });

    expect(stats).toBeDefined();
    expect(parseFloat(stats.uptime as string)).toBeGreaterThan(0);
    expect(stats.totalChecks).toBeGreaterThanOrEqual(5);
  });
});

describe("Alert Rules", () => {
  it("should create an alert rule", async () => {
    const { ctx } = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Create service
    const service = await caller.services.create({
      name: "Test Service for Alert Rule",
      type: "web_server",
      host: "alert.test.com",
      enabled: true,
    });

    // Create alert rule
    const rule = await caller.alertRules.create({
      serviceId: service.id,
      name: "High Latency Alert",
      metricType: "latency",
      operator: "gt",
      threshold: 500,
      severity: "critical",
      emailNotification: true,
    });

    expect(rule).toBeDefined();
    expect(rule.name).toBe("High Latency Alert");
    expect(rule.threshold).toBe(500);
    expect(rule.severity).toBe("critical");
  });

  it("should list alert rules for a service", async () => {
    const { ctx } = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Create service
    const service = await caller.services.create({
      name: "Test Service for Rule Listing",
      type: "database",
      host: "db.rules.test.com",
      enabled: true,
    });

    // Create multiple rules
    await caller.alertRules.create({
      serviceId: service.id,
      name: "Rule 1",
      metricType: "queriesPerSecond",
      operator: "gt",
      threshold: 1000,
      severity: "warning",
      emailNotification: false,
    });

    await caller.alertRules.create({
      serviceId: service.id,
      name: "Rule 2",
      metricType: "cpuUsage",
      operator: "gt",
      threshold: 80,
      severity: "critical",
      emailNotification: true,
    });

    // List rules
    const rules = await caller.alertRules.getByService({ serviceId: service.id });

    expect(Array.isArray(rules)).toBe(true);
    expect(rules.length).toBeGreaterThanOrEqual(2);
  });

  it("should trigger alert when threshold is exceeded", async () => {
    const { ctx } = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Create service
    const service = await caller.services.create({
      name: "Test Service for Alert Trigger",
      type: "web_server",
      host: "trigger.test.com",
      enabled: true,
    });

    // Create alert rule
    await caller.alertRules.create({
      serviceId: service.id,
      name: "Latency Threshold",
      metricType: "latency",
      operator: "gt",
      threshold: 300,
      severity: "critical",
      emailNotification: false,
    });

    // Ingest metric that violates rule
    const publicCaller = appRouter.createCaller({
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: () => {} } as TrpcContext["res"],
    });

    await publicCaller.metrics.ingest({
      serviceId: service.id,
      timestamp: new Date(),
      available: true,
      latency: 600, // Exceeds threshold of 300
    });

    // Check if alert was created
    const alerts = await caller.alerts.listActive({ serviceId: service.id });

    expect(alerts.length).toBeGreaterThan(0);
    const latencyAlert = alerts.find(a => a.severity === "critical");
    expect(latencyAlert).toBeDefined();
  });
});

describe("Security Monitoring", () => {
  it("should detect traffic anomaly", async () => {
    const { ctx } = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Create service
    const service = await caller.services.create({
      name: "Test Service for Traffic Anomaly",
      type: "web_server",
      host: "anomaly.test.com",
      enabled: true,
    });

    const publicCaller = appRouter.createCaller({
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: () => {} } as TrpcContext["res"],
    });

    // Ingest normal traffic
    for (let i = 0; i < 10; i++) {
      await publicCaller.metrics.ingest({
        serviceId: service.id,
        timestamp: new Date(Date.now() - (10 - i) * 60000),
        available: true,
        requestsPerSecond: 100, // Normal traffic
      });
    }

    // Ingest spike
    await publicCaller.metrics.ingest({
      serviceId: service.id,
      timestamp: new Date(),
      available: true,
      requestsPerSecond: 500, // 5x spike
    });

    // Check security logs
    const securityLogs = await caller.security.listLogs({ limit: 10 });

    const anomalyLog = securityLogs.find(
      log => log.type === "traffic_anomaly" && log.serviceId === service.id
    );

    expect(anomalyLog).toBeDefined();
  });

  it("should detect potential DDoS", async () => {
    const { ctx } = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Create service
    const service = await caller.services.create({
      name: "Test Service for DDoS Detection",
      type: "web_server",
      host: "ddos.test.com",
      enabled: true,
    });

    const publicCaller = appRouter.createCaller({
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: () => {} } as TrpcContext["res"],
    });

    // Ingest extremely high traffic (DDoS threshold)
    await publicCaller.metrics.ingest({
      serviceId: service.id,
      timestamp: new Date(),
      available: true,
      requestsPerSecond: 15000, // Exceeds DDoS threshold of 10000
    });

    // Check security logs
    const securityLogs = await caller.security.listLogs({ limit: 10 });

    const ddosLog = securityLogs.find(
      log => log.type === "ddos_detection" && log.serviceId === service.id
    );

    expect(ddosLog).toBeDefined();
    expect(ddosLog?.severity).toBe("critical");
  });
});

describe("Vulnerabilities", () => {
  it("should add vulnerability to service", async () => {
    const { ctx } = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Create service
    const service = await caller.services.create({
      name: "Test Service for Vulnerability",
      type: "database",
      host: "vuln.test.com",
      enabled: true,
    });

    // Add vulnerability
    const vuln = await caller.vulnerabilities.create({
      serviceId: service.id,
      cveId: "CVE-2024-12345",
      title: "Test Vulnerability",
      severity: "high",
      description: "Test vulnerability for unit tests",
    });

    expect(vuln).toBeDefined();
    expect(vuln.cveId).toBe("CVE-2024-12345");
    expect(vuln.severity).toBe("high");
  });

  it("should list vulnerabilities for service", async () => {
    const { ctx } = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Create service
    const service = await caller.services.create({
      name: "Test Service for Vuln Listing",
      type: "web_server",
      host: "vulnlist.test.com",
      enabled: true,
    });

    // Add vulnerabilities
    await caller.vulnerabilities.create({
      serviceId: service.id,
      cveId: "CVE-2024-11111",
      title: "Test Vuln 1",
      severity: "medium",
      description: "Test vuln 1",
    });

    await caller.vulnerabilities.create({
      serviceId: service.id,
      cveId: "CVE-2024-22222",
      title: "Test Vuln 2",
      severity: "critical",
      description: "Test vuln 2",
    });

    // List vulnerabilities
    const vulns = await caller.vulnerabilities.getByService({ serviceId: service.id });

    expect(Array.isArray(vulns)).toBe(true);
    expect(vulns.length).toBeGreaterThanOrEqual(2);
  });
});
