import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { TRPCError } from "@trpc/server";
import { processMetricAlerts, autoResolveAlerts } from "./alertProcessor";
import { processSecurityChecks } from "./securityMonitor";

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  services: router({
    list: protectedProcedure.query(async () => {
      return db.getAllServices();
    }),
    
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const service = await db.getServiceById(input.id);
        if (!service) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Service not found" });
        }
        return service;
      }),
    
    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1),
        type: z.enum(["web_server", "database", "dns", "smtp"]),
        host: z.string().min(1),
        port: z.number().optional(),
        description: z.string().optional(),
        enabled: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.createService(input);
      }),
    
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        type: z.enum(["web_server", "database", "dns", "smtp"]).optional(),
        host: z.string().min(1).optional(),
        port: z.number().optional(),
        description: z.string().optional(),
        enabled: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...updates } = input;
        await db.updateService(id, updates);
        return { success: true };
      }),
    
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteService(input.id);
        return { success: true };
      }),
  }),

  metrics: router({
    ingest: publicProcedure
      .input(z.object({
        serviceId: z.number(),
        timestamp: z.date(),
        available: z.boolean(),
        latency: z.number().optional(),
        errorRate: z.number().optional(),
        // Web Server
        requestsPerSecond: z.number().optional(),
        statusCode4xx: z.number().optional(),
        statusCode5xx: z.number().optional(),
        activeConnections: z.number().optional(),
        // Database
        queriesPerSecond: z.number().optional(),
        transactionFailures: z.number().optional(),
        openConnections: z.number().optional(),
        cpuUsage: z.number().optional(),
        memoryUsage: z.number().optional(),
        ioLatency: z.number().optional(),
        databaseSizeGB: z.number().optional(),
        slowQueries: z.number().optional(),
        // DNS
        queriesPerSecond_dns: z.number().optional(),
        failedResolutions: z.number().optional(),
        // SMTP
        deliveryRate: z.number().optional(),
        queueLength: z.number().optional(),
        emailsPerMinute: z.number().optional(),
        rejections: z.number().optional(),
        timeouts: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        await db.insertMetric(input);
        
        // Processar alertas e verificações de segurança baseados nesta métrica
        const metric = await db.getLatestMetricByService(input.serviceId);
        if (metric) {
          await Promise.all([
            processMetricAlerts(metric),
            autoResolveAlerts(metric),
            processSecurityChecks(metric),
          ]);
        }
        
        return { success: true };
      }),
    
    getByService: protectedProcedure
      .input(z.object({
        serviceId: z.number(),
        startTime: z.date().optional(),
        endTime: z.date().optional(),
        limit: z.number().default(1000),
      }))
      .query(async ({ input }) => {
        return db.getMetricsByService(
          input.serviceId,
          input.startTime,
          input.endTime,
          input.limit
        );
      }),
    
    getLatest: protectedProcedure
      .input(z.object({ serviceId: z.number() }))
      .query(async ({ input }) => {
        return db.getLatestMetricByService(input.serviceId);
      }),
    
    getStats: protectedProcedure
      .input(z.object({
        serviceId: z.number(),
        hours: z.number().default(24),
      }))
      .query(async ({ input }) => {
        return db.getMetricsStats(input.serviceId, input.hours);
      }),
  }),

  alertRules: router({
    list: protectedProcedure.query(async () => {
      return db.getAllAlertRules();
    }),
    
    getByService: protectedProcedure
      .input(z.object({ serviceId: z.number() }))
      .query(async ({ input }) => {
        return db.getAlertRulesByService(input.serviceId);
      }),
    
    create: protectedProcedure
      .input(z.object({
        serviceId: z.number(),
        name: z.string().min(1),
        metricType: z.string().min(1),
        operator: z.enum(["gt", "lt", "eq", "gte", "lte"]),
        threshold: z.number(),
        severity: z.enum(["warning", "critical"]),
        enabled: z.boolean().optional(),
        emailNotification: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.createAlertRule(input);
      }),
    
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        metricType: z.string().min(1).optional(),
        operator: z.enum(["gt", "lt", "eq", "gte", "lte"]).optional(),
        threshold: z.number().optional(),
        severity: z.enum(["warning", "critical"]).optional(),
        enabled: z.boolean().optional(),
        emailNotification: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...updates } = input;
        await db.updateAlertRule(id, updates);
        return { success: true };
      }),
    
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteAlertRule(input.id);
        return { success: true };
      }),
  }),

  alerts: router({
    listActive: protectedProcedure.query(async () => {
      return db.getActiveAlerts();
    }),
    
    getByService: protectedProcedure
      .input(z.object({
        serviceId: z.number(),
        limit: z.number().default(100),
      }))
      .query(async ({ input }) => {
        return db.getAlertsByService(input.serviceId, input.limit);
      }),
    
    resolve: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.resolveAlert(input.id);
        return { success: true };
      }),
  }),

  security: router({
    listLogs: protectedProcedure
      .input(z.object({ limit: z.number().default(100) }))
      .query(async ({ input }) => {
        return db.getSecurityLogs(input.limit);
      }),
    
    listUnacknowledged: protectedProcedure.query(async () => {
      return db.getUnacknowledgedSecurityLogs();
    }),
    
    acknowledge: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (!ctx.user) {
          throw new TRPCError({ code: "UNAUTHORIZED" });
        }
        await db.acknowledgeSecurityLog(input.id, ctx.user.id);
        return { success: true };
      }),
    
    createLog: publicProcedure
      .input(z.object({
        serviceId: z.number().optional(),
        type: z.enum(["traffic_anomaly", "auth_failure", "config_change", "ddos_detection"]),
        severity: z.enum(["info", "warning", "critical"]),
        sourceIp: z.string().optional(),
        description: z.string(),
        metadata: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.createSecurityLog(input);
      }),
  }),

  vulnerabilities: router({
    listOpen: protectedProcedure.query(async () => {
      return db.getOpenVulnerabilities();
    }),
    
    getByService: protectedProcedure
      .input(z.object({ serviceId: z.number() }))
      .query(async ({ input }) => {
        return db.getVulnerabilitiesByService(input.serviceId);
      }),
    
    create: protectedProcedure
      .input(z.object({
        serviceId: z.number(),
        cveId: z.string().optional(),
        title: z.string().min(1),
        description: z.string(),
        severity: z.enum(["low", "medium", "high", "critical"]),
        status: z.enum(["open", "in_progress", "resolved", "accepted_risk"]).optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.createVulnerability(input);
      }),
    
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["open", "in_progress", "resolved", "accepted_risk"]).optional(),
        notes: z.string().optional(),
        resolvedAt: z.date().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...updates } = input;
        await db.updateVulnerability(id, updates);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
