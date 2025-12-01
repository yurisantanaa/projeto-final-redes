import * as db from "./db";
import type { Metric } from "../drizzle/schema";

/**
 * Configurações de thresholds para detecção de anomalias
 */
const THRESHOLDS = {
  // Anomalias de tráfego
  TRAFFIC_SPIKE_MULTIPLIER: 3, // 3x o normal
  TRAFFIC_SPIKE_WINDOW_HOURS: 1,
  
  // DDoS detection
  DDOS_RPS_THRESHOLD: 10000, // requests por segundo
  DDOS_QPS_THRESHOLD: 5000,  // queries por segundo
  
  // Falhas de autenticação
  AUTH_FAILURE_THRESHOLD: 10, // falhas em curto período
  AUTH_FAILURE_WINDOW_MINUTES: 5,
  
  // Brute force detection
  BRUTE_FORCE_THRESHOLD: 20,
  BRUTE_FORCE_WINDOW_MINUTES: 10,
};

/**
 * Detecta anomalias de tráfego (picos súbitos)
 */
export async function detectTrafficAnomalies(metric: Metric): Promise<void> {
  const service = await db.getServiceById(metric.serviceId);
  if (!service) return;

  // Obter métricas das últimas horas para comparação
  const windowStart = new Date(Date.now() - THRESHOLDS.TRAFFIC_SPIKE_WINDOW_HOURS * 60 * 60 * 1000);
  const recentMetrics = await db.getMetricsByService(
    metric.serviceId,
    windowStart,
    new Date(),
    100
  );

  if (recentMetrics.length < 10) return; // Dados insuficientes

  // Calcular média de requests/queries
  let avgTraffic = 0;
  let currentTraffic = 0;

  if (service.type === "web_server" && metric.requestsPerSecond) {
    avgTraffic = recentMetrics.reduce((sum, m) => sum + (m.requestsPerSecond || 0), 0) / recentMetrics.length;
    currentTraffic = metric.requestsPerSecond;
  } else if (service.type === "database" && metric.queriesPerSecond) {
    avgTraffic = recentMetrics.reduce((sum, m) => sum + (m.queriesPerSecond || 0), 0) / recentMetrics.length;
    currentTraffic = metric.queriesPerSecond;
  } else if (service.type === "dns" && metric.queriesPerSecond_dns) {
    avgTraffic = recentMetrics.reduce((sum, m) => sum + (m.queriesPerSecond_dns || 0), 0) / recentMetrics.length;
    currentTraffic = metric.queriesPerSecond_dns;
  }

  // Detectar pico súbito
  if (avgTraffic > 0 && currentTraffic > avgTraffic * THRESHOLDS.TRAFFIC_SPIKE_MULTIPLIER) {
    await db.createSecurityLog({
      serviceId: metric.serviceId,
      type: "traffic_anomaly",
      severity: "warning",
      description: `Pico súbito de tráfego detectado: ${currentTraffic.toFixed(0)} req/s (média: ${avgTraffic.toFixed(0)} req/s, ${(currentTraffic / avgTraffic).toFixed(1)}x acima do normal)`,
      metadata: JSON.stringify({
        currentTraffic,
        avgTraffic,
        multiplier: currentTraffic / avgTraffic,
        timestamp: metric.timestamp,
      }),
    });
  }
}

/**
 * Detecta possíveis ataques DDoS
 */
export async function detectDDoS(metric: Metric): Promise<void> {
  const service = await db.getServiceById(metric.serviceId);
  if (!service) return;

  let isDDoS = false;
  let trafficValue = 0;

  if (service.type === "web_server" && metric.requestsPerSecond) {
    if (metric.requestsPerSecond > THRESHOLDS.DDOS_RPS_THRESHOLD) {
      isDDoS = true;
      trafficValue = metric.requestsPerSecond;
    }
  } else if (service.type === "dns" && metric.queriesPerSecond_dns) {
    if (metric.queriesPerSecond_dns > THRESHOLDS.DDOS_QPS_THRESHOLD) {
      isDDoS = true;
      trafficValue = metric.queriesPerSecond_dns;
    }
  }

  if (isDDoS) {
    await db.createSecurityLog({
      serviceId: metric.serviceId,
      type: "ddos_detection",
      severity: "critical",
      description: `Possível ataque DDoS detectado: ${trafficValue.toFixed(0)} requisições/s excede o threshold de segurança`,
      metadata: JSON.stringify({
        trafficValue,
        threshold: service.type === "web_server" ? THRESHOLDS.DDOS_RPS_THRESHOLD : THRESHOLDS.DDOS_QPS_THRESHOLD,
        timestamp: metric.timestamp,
      }),
    });
  }
}

/**
 * Monitora taxa de erros anormalmente alta (pode indicar ataque ou problema de configuração)
 */
export async function detectAbnormalErrorRate(metric: Metric): Promise<void> {
  const service = await db.getServiceById(metric.serviceId);
  if (!service) return;

  // Taxa de erro > 50% é considerada anormal
  if (metric.errorRate && metric.errorRate > 5000) { // 50% * 100
    await db.createSecurityLog({
      serviceId: metric.serviceId,
      type: "traffic_anomaly",
      severity: "critical",
      description: `Taxa de erro anormalmente alta detectada: ${(metric.errorRate / 100).toFixed(2)}% - possível ataque ou falha de configuração`,
      metadata: JSON.stringify({
        errorRate: metric.errorRate / 100,
        timestamp: metric.timestamp,
      }),
    });
  }
}

/**
 * Detecta crescimento anormal da fila de e-mails (possível spam ou ataque)
 */
export async function detectEmailQueueAnomaly(metric: Metric): Promise<void> {
  const service = await db.getServiceById(metric.serviceId);
  if (!service || service.type !== "smtp") return;

  // Fila com mais de 1000 e-mails pode indicar problema
  if (metric.queueLength && metric.queueLength > 1000) {
    await db.createSecurityLog({
      serviceId: metric.serviceId,
      type: "traffic_anomaly",
      severity: "warning",
      description: `Fila de e-mails anormalmente grande: ${metric.queueLength} mensagens pendentes - possível spam ou ataque`,
      metadata: JSON.stringify({
        queueLength: metric.queueLength,
        timestamp: metric.timestamp,
      }),
    });
  }
}

/**
 * Processa todas as verificações de segurança para uma métrica
 */
export async function processSecurityChecks(metric: Metric): Promise<void> {
  try {
    await Promise.all([
      detectTrafficAnomalies(metric),
      detectDDoS(metric),
      detectAbnormalErrorRate(metric),
      detectEmailQueueAnomaly(metric),
    ]);
  } catch (error) {
    console.error("[Security] Erro ao processar verificações de segurança:", error);
  }
}

/**
 * Simula detecção de falhas de autenticação
 * (Em produção, isso seria integrado com logs de autenticação reais)
 */
export async function reportAuthFailure(
  serviceId: number,
  sourceIp: string,
  username?: string
): Promise<void> {
  await db.createSecurityLog({
    serviceId,
    type: "auth_failure",
    severity: "warning",
    sourceIp,
    description: `Falha de autenticação detectada${username ? ` para usuário: ${username}` : ""} do IP: ${sourceIp}`,
    metadata: JSON.stringify({
      username,
      sourceIp,
      timestamp: new Date(),
    }),
  });
}

/**
 * Detecta tentativas de brute force baseado em múltiplas falhas do mesmo IP
 */
export async function detectBruteForce(): Promise<void> {
  const recentLogs = await db.getSecurityLogs(1000);
  const authFailures = recentLogs.filter(log => log.type === "auth_failure");

  // Agrupar por IP
  const failuresByIp = new Map<string, typeof authFailures>();
  
  for (const failure of authFailures) {
    if (!failure.sourceIp) continue;
    
    const existing = failuresByIp.get(failure.sourceIp) || [];
    existing.push(failure);
    failuresByIp.set(failure.sourceIp, existing);
  }

  // Verificar se algum IP excedeu o threshold
  const windowStart = new Date(Date.now() - THRESHOLDS.BRUTE_FORCE_WINDOW_MINUTES * 60 * 1000);

  for (const [ip, failures] of Array.from(failuresByIp.entries())) {
    const recentFailures = failures.filter((f: typeof authFailures[0]) => new Date(f.detectedAt) > windowStart);
    
    if (recentFailures.length >= THRESHOLDS.BRUTE_FORCE_THRESHOLD) {
      // Verificar se já não existe um log de brute force recente para este IP
      const existingBruteForce = recentLogs.find(
        log => log.type === "auth_failure" && 
               log.sourceIp === ip && 
               log.description.includes("Brute force") &&
               new Date(log.detectedAt) > windowStart
      );

      if (!existingBruteForce) {
        await db.createSecurityLog({
          serviceId: recentFailures[0]!.serviceId,
          type: "auth_failure",
          severity: "critical",
          sourceIp: ip,
          description: `Possível ataque de brute force detectado: ${recentFailures.length} tentativas de autenticação falhadas do IP ${ip} em ${THRESHOLDS.BRUTE_FORCE_WINDOW_MINUTES} minutos`,
          metadata: JSON.stringify({
            failureCount: recentFailures.length,
            windowMinutes: THRESHOLDS.BRUTE_FORCE_WINDOW_MINUTES,
            firstFailure: recentFailures[recentFailures.length - 1]?.detectedAt,
            lastFailure: recentFailures[0]?.detectedAt,
          }),
        });
      }
    }
  }
}

/**
 * Reporta alteração de configuração
 */
export async function reportConfigChange(
  serviceId: number,
  description: string,
  changedBy?: string
): Promise<void> {
  await db.createSecurityLog({
    serviceId,
    type: "config_change",
    severity: "info",
    description: `Alteração de configuração: ${description}${changedBy ? ` por ${changedBy}` : ""}`,
    metadata: JSON.stringify({
      changedBy,
      timestamp: new Date(),
    }),
  });
}
