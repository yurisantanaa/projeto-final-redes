import * as db from "./db";
import { notifyOwner } from "./_core/notification";
import type { Metric, AlertRule } from "../drizzle/schema";

/**
 * Processa uma métrica e verifica se dispara algum alerta
 */
export async function processMetricAlerts(metric: Metric): Promise<void> {
  const rules = await db.getAlertRulesByService(metric.serviceId);
  
  for (const rule of rules) {
    if (!rule.enabled) continue;
    
    const shouldTrigger = evaluateAlertRule(rule, metric);
    
    if (shouldTrigger) {
      await triggerAlert(rule, metric);
    }
  }
}

/**
 * Avalia se uma regra de alerta deve ser disparada
 */
function evaluateAlertRule(rule: AlertRule, metric: Metric): boolean {
  let metricValue: number | null = null;
  
  // Mapear o tipo de métrica para o valor correspondente
  switch (rule.metricType) {
    case "latency":
      metricValue = metric.latency;
      break;
    case "errorRate":
      metricValue = metric.errorRate;
      break;
    case "available":
      metricValue = metric.available ? 1 : 0;
      break;
    case "requestsPerSecond":
      metricValue = metric.requestsPerSecond;
      break;
    case "statusCode4xx":
      metricValue = metric.statusCode4xx;
      break;
    case "statusCode5xx":
      metricValue = metric.statusCode5xx;
      break;
    case "activeConnections":
      metricValue = metric.activeConnections;
      break;
    case "queriesPerSecond":
      metricValue = metric.queriesPerSecond;
      break;
    case "transactionFailures":
      metricValue = metric.transactionFailures;
      break;
    case "openConnections":
      metricValue = metric.openConnections;
      break;
    case "cpuUsage":
      metricValue = metric.cpuUsage;
      break;
    case "memoryUsage":
      metricValue = metric.memoryUsage;
      break;
    case "ioLatency":
      metricValue = metric.ioLatency;
      break;
    case "slowQueries":
      metricValue = metric.slowQueries;
      break;
    case "queriesPerSecond_dns":
      metricValue = metric.queriesPerSecond_dns;
      break;
    case "failedResolutions":
      metricValue = metric.failedResolutions;
      break;
    case "deliveryRate":
      metricValue = metric.deliveryRate;
      break;
    case "queueLength":
      metricValue = metric.queueLength;
      break;
    case "emailsPerMinute":
      metricValue = metric.emailsPerMinute;
      break;
    case "rejections":
      metricValue = metric.rejections;
      break;
    case "timeouts":
      metricValue = metric.timeouts;
      break;
    default:
      return false;
  }
  
  if (metricValue === null || metricValue === undefined) {
    return false;
  }
  
  // Avaliar a condição
  switch (rule.operator) {
    case "gt":
      return metricValue > rule.threshold;
    case "gte":
      return metricValue >= rule.threshold;
    case "lt":
      return metricValue < rule.threshold;
    case "lte":
      return metricValue <= rule.threshold;
    case "eq":
      return metricValue === rule.threshold;
    default:
      return false;
  }
}

/**
 * Dispara um alerta e envia notificação
 */
async function triggerAlert(rule: AlertRule, metric: Metric): Promise<void> {
  const service = await db.getServiceById(rule.serviceId);
  if (!service) return;
  
  // Verificar se já existe um alerta ativo para esta regra
  const activeAlerts = await db.getActiveAlerts();
  const existingAlert = activeAlerts.find(
    a => a.alertRuleId === rule.id && a.serviceId === rule.serviceId
  );
  
  // Se já existe um alerta ativo, não criar outro
  if (existingAlert) return;
  
  const metricValue = getMetricValue(rule.metricType, metric);
  const message = buildAlertMessage(rule, service.name, metricValue);
  
  // Criar o alerta
  const alert = await db.createAlert({
    alertRuleId: rule.id,
    serviceId: rule.serviceId,
    severity: rule.severity,
    message,
    metricValue: metricValue ?? undefined,
    resolved: false,
    notificationSent: false,
  });
  
  // Enviar notificação por e-mail se habilitado
  if (rule.emailNotification) {
    await sendAlertNotification(alert.id, service.name, message, rule.severity);
  }
}

/**
 * Obtém o valor da métrica baseado no tipo
 */
function getMetricValue(metricType: string, metric: Metric): number | null {
  const metricMap: Record<string, number | null | undefined> = {
    latency: metric.latency,
    errorRate: metric.errorRate,
    available: metric.available ? 1 : 0,
    requestsPerSecond: metric.requestsPerSecond,
    statusCode4xx: metric.statusCode4xx,
    statusCode5xx: metric.statusCode5xx,
    activeConnections: metric.activeConnections,
    queriesPerSecond: metric.queriesPerSecond,
    transactionFailures: metric.transactionFailures,
    openConnections: metric.openConnections,
    cpuUsage: metric.cpuUsage,
    memoryUsage: metric.memoryUsage,
    ioLatency: metric.ioLatency,
    slowQueries: metric.slowQueries,
    queriesPerSecond_dns: metric.queriesPerSecond_dns,
    failedResolutions: metric.failedResolutions,
    deliveryRate: metric.deliveryRate,
    queueLength: metric.queueLength,
    emailsPerMinute: metric.emailsPerMinute,
    rejections: metric.rejections,
    timeouts: metric.timeouts,
  };
  
  return metricMap[metricType] ?? null;
}

/**
 * Constrói a mensagem do alerta
 */
function buildAlertMessage(rule: AlertRule, serviceName: string, metricValue: number | null): string {
  const operatorText: Record<string, string> = {
    gt: "maior que",
    gte: "maior ou igual a",
    lt: "menor que",
    lte: "menor ou igual a",
    eq: "igual a",
  };
  
  const severityText = rule.severity === "critical" ? "CRÍTICO" : "ATENÇÃO";
  const operator = operatorText[rule.operator] || rule.operator;
  
  return `[${severityText}] ${serviceName}: ${rule.name} - ${rule.metricType} está ${operator} ${rule.threshold} (valor atual: ${metricValue ?? "N/A"})`;
}

/**
 * Envia notificação de alerta por e-mail
 */
async function sendAlertNotification(
  alertId: number,
  serviceName: string,
  message: string,
  severity: "warning" | "critical"
): Promise<void> {
  try {
    const title = severity === "critical" 
      ? `🔴 Alerta Crítico - ${serviceName}`
      : `🟡 Alerta de Atenção - ${serviceName}`;
    
    const content = `${message}\n\nData/Hora: ${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}\n\nAcesse a plataforma NetMonitor para mais detalhes.`;
    
    const success = await notifyOwner({
      title,
      content,
    });
    
    if (success) {
      await db.markAlertNotificationSent(alertId);
      console.log(`[Alert] Notificação enviada para alerta #${alertId}`);
    } else {
      console.warn(`[Alert] Falha ao enviar notificação para alerta #${alertId}`);
    }
  } catch (error) {
    console.error(`[Alert] Erro ao enviar notificação:`, error);
  }
}

/**
 * Resolve alertas automaticamente quando a condição volta ao normal
 */
export async function autoResolveAlerts(metric: Metric): Promise<void> {
  const activeAlerts = await db.getActiveAlerts();
  const serviceAlerts = activeAlerts.filter(a => a.serviceId === metric.serviceId);
  
  for (const alert of serviceAlerts) {
    const rule = await db.getAlertRulesByService(metric.serviceId).then(
      rules => rules.find(r => r.id === alert.alertRuleId)
    );
    
    if (!rule) continue;
    
    const shouldTrigger = evaluateAlertRule(rule, metric);
    
    // Se a condição não está mais presente, resolver o alerta
    if (!shouldTrigger) {
      await db.resolveAlert(alert.id);
      console.log(`[Alert] Alerta #${alert.id} resolvido automaticamente`);
    }
  }
}
