import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertCircle, ArrowLeft, CheckCircle, Clock, TrendingUp, AlertTriangle, Activity } from "lucide-react";
import { Link, useParams } from "wouter";
import { useMemo, useState } from "react";
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { format } from "date-fns";

export default function ServiceDetails() {
  const { user, loading: authLoading } = useAuth();
  const params = useParams();
  const serviceId = Number(params.id);
  const [timeRange, setTimeRange] = useState<24 | 168 | 720>(24); // 24h, 7d, 30d

  const queryEnabled = !!user && !authLoading;
  const { data: service, isLoading: serviceLoading } = trpc.services.getById.useQuery(
    { id: serviceId },
    { enabled: queryEnabled }
  );
  const { data: stats } = trpc.metrics.getStats.useQuery(
    { serviceId, hours: timeRange },
    { enabled: queryEnabled }
  );
  const { data: latestMetric } = trpc.metrics.getLatest.useQuery(
    { serviceId },
    { enabled: queryEnabled }
  );
  const { data: alerts } = trpc.alerts.getByService.useQuery(
    { serviceId, limit: 50 },
    { enabled: queryEnabled }
  );
  const { data: vulnerabilities } = trpc.vulnerabilities.getByService.useQuery(
    { serviceId },
    { enabled: queryEnabled }
  );

  const startTime = useMemo(() => new Date(Date.now() - timeRange * 60 * 60 * 1000), [timeRange]);
  const endTime = useMemo(() => new Date(), []);

  const { data: metrics } = trpc.metrics.getByService.useQuery(
    {
      serviceId,
      startTime,
      endTime,
      limit: 1000,
    },
    { enabled: queryEnabled }
  );

  if (authLoading || serviceLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Clock className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Carregando serviço...</p>
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-destructive" />
          <h2 className="text-2xl font-bold mb-2">Serviço não encontrado</h2>
          <Link href="/">
            <Button>Voltar ao Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  const activeAlerts = alerts?.filter(a => !a.resolved) || [];
  const criticalAlerts = activeAlerts.filter(a => a.severity === "critical");
  const warningAlerts = activeAlerts.filter(a => a.severity === "warning");

  const getStatusBadge = () => {
    if (!latestMetric) {
      return <Badge variant="outline">Sem dados</Badge>;
    }

    if (criticalAlerts.length > 0 || !latestMetric.available) {
      return (
        <Badge variant="destructive" className="gap-1">
          <AlertCircle className="h-3 w-3" />
          Crítico
        </Badge>
      );
    }

    if (warningAlerts.length > 0) {
      return (
        <Badge className="bg-yellow-500 hover:bg-yellow-600 gap-1">
          <AlertTriangle className="h-3 w-3" />
          Atenção
        </Badge>
      );
    }

    return (
      <Badge className="bg-green-500 hover:bg-green-600 gap-1">
        <CheckCircle className="h-3 w-3" />
        OK
      </Badge>
    );
  };

  const chartData = useMemo(() => {
    if (!metrics) return [];
    return metrics
      .slice()
      .reverse()
      .map(m => ({
        timestamp: format(new Date(m.timestamp), "HH:mm"),
        fullTimestamp: new Date(m.timestamp),
        latency: m.latency || 0,
        errorRate: m.errorRate ? m.errorRate / 100 : 0,
        available: m.available ? 100 : 0,
        requestsPerSecond: m.requestsPerSecond || 0,
        queriesPerSecond: m.queriesPerSecond || 0,
        cpuUsage: m.cpuUsage ? m.cpuUsage / 100 : 0,
        memoryUsage: m.memoryUsage ? m.memoryUsage / 100 : 0,
        queueLength: m.queueLength || 0,
      }));
  }, [metrics]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">{service.name}</h1>
            {getStatusBadge()}
          </div>
          <p className="text-muted-foreground mt-1">
            {service.host}{service.port ? `:${service.port}` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={timeRange === 24 ? "default" : "outline"}
            size="sm"
            onClick={() => setTimeRange(24)}
          >
            24h
          </Button>
          <Button
            variant={timeRange === 168 ? "default" : "outline"}
            size="sm"
            onClick={() => setTimeRange(168)}
          >
            7d
          </Button>
          <Button
            variant={timeRange === 720 ? "default" : "outline"}
            size="sm"
            onClick={() => setTimeRange(720)}
          >
            30d
          </Button>
        </div>
      </div>

      {/* Métricas Resumidas */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Disponibilidade</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.uptime?.toFixed(2) || 0}%</div>
            <p className="text-xs text-muted-foreground">
              últimas {timeRange}h
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Latência Média</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Math.round(stats?.avgLatency || 0)}ms</div>
            <p className="text-xs text-muted-foreground">
              máx: {Math.round(stats?.maxLatency || 0)}ms
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Erro</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(stats?.avgErrorRate || 0).toFixed(2)}%</div>
            <p className="text-xs text-muted-foreground">
              média do período
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Verificações</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalChecks || 0}</div>
            <p className="text-xs text-muted-foreground">
              coletas de métricas
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs com Gráficos e Alertas */}
      <Tabs defaultValue="metrics" className="space-y-4">
        <TabsList>
          <TabsTrigger value="metrics">Métricas</TabsTrigger>
          <TabsTrigger value="alerts">
            Alertas {activeAlerts.length > 0 && `(${activeAlerts.length})`}
          </TabsTrigger>
          <TabsTrigger value="vulnerabilities">
            Vulnerabilidades {vulnerabilities?.filter(v => v.status === "open").length || 0 > 0 && `(${vulnerabilities?.filter(v => v.status === "open").length})`}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="metrics" className="space-y-4">
          {service.type === "web_server" && <WebServerMetrics data={chartData} />}
          {service.type === "database" && <DatabaseMetrics data={chartData} />}
          {service.type === "dns" && <DnsMetrics data={chartData} />}
          {service.type === "smtp" && <SmtpMetrics data={chartData} />}
          
          <CommonMetrics data={chartData} />
        </TabsContent>

        <TabsContent value="alerts">
          <AlertsList alerts={alerts || []} />
        </TabsContent>

        <TabsContent value="vulnerabilities">
          <VulnerabilitiesList vulnerabilities={vulnerabilities || []} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function CommonMetrics({ data }: { data: any[] }) {
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Latência</CardTitle>
          <CardDescription>Tempo de resposta em milissegundos</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="timestamp" />
              <YAxis />
              <Tooltip />
              <Area type="monotone" dataKey="latency" stroke="#8884d8" fill="#8884d8" fillOpacity={0.6} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Disponibilidade</CardTitle>
          <CardDescription>Status de disponibilidade ao longo do tempo</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="timestamp" />
              <YAxis />
              <Tooltip />
              <Area type="stepAfter" dataKey="available" stroke="#10b981" fill="#10b981" fillOpacity={0.6} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </>
  );
}

function WebServerMetrics({ data }: { data: any[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Requests por Segundo</CardTitle>
        <CardDescription>Volume de requisições HTTP/HTTPS</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="timestamp" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="requestsPerSecond" stroke="#8b5cf6" name="RPS" />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

function DatabaseMetrics({ data }: { data: any[] }) {
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Queries por Segundo</CardTitle>
          <CardDescription>Volume de consultas ao banco de dados</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="timestamp" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="queriesPerSecond" stroke="#f59e0b" name="QPS" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Uso de Recursos</CardTitle>
          <CardDescription>CPU e Memória (%)</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="timestamp" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="cpuUsage" stroke="#ef4444" name="CPU %" />
              <Line type="monotone" dataKey="memoryUsage" stroke="#3b82f6" name="Memória %" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </>
  );
}

function DnsMetrics({ data }: { data: any[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Queries DNS por Segundo</CardTitle>
        <CardDescription>Volume de consultas DNS</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="timestamp" />
            <YAxis />
            <Tooltip />
            <Area type="monotone" dataKey="queriesPerSecond" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.6} />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

function SmtpMetrics({ data }: { data: any[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Fila de E-mails</CardTitle>
        <CardDescription>Tamanho da fila de envio</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="timestamp" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="queueLength" fill="#ec4899" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

function AlertsList({ alerts }: { alerts: any[] }) {
  const utils = trpc.useUtils();
  const resolveMutation = trpc.alerts.resolve.useMutation({
    onSuccess: () => {
      utils.alerts.invalidate();
    },
  });

  if (alerts.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
          <p className="text-muted-foreground">Nenhum alerta registrado para este serviço</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {alerts.map((alert) => (
        <Card key={alert.id}>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  {alert.severity === "critical" ? (
                    <Badge variant="destructive">Crítico</Badge>
                  ) : (
                    <Badge className="bg-yellow-500 hover:bg-yellow-600">Atenção</Badge>
                  )}
                  {alert.resolved && <Badge variant="outline">Resolvido</Badge>}
                </div>
                <p className="text-sm mb-2">{alert.message}</p>
                <p className="text-xs text-muted-foreground">
                  Disparado em: {format(new Date(alert.triggeredAt), "dd/MM/yyyy HH:mm:ss")}
                </p>
                {alert.resolvedAt && (
                  <p className="text-xs text-muted-foreground">
                    Resolvido em: {format(new Date(alert.resolvedAt), "dd/MM/yyyy HH:mm:ss")}
                  </p>
                )}
              </div>
              {!alert.resolved && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => resolveMutation.mutate({ id: alert.id })}
                  disabled={resolveMutation.isPending}
                >
                  Resolver
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function VulnerabilitiesList({ vulnerabilities }: { vulnerabilities: any[] }) {
  if (vulnerabilities.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
          <p className="text-muted-foreground">Nenhuma vulnerabilidade registrada para este serviço</p>
        </CardContent>
      </Card>
    );
  }

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "critical":
        return <Badge variant="destructive">Crítica</Badge>;
      case "high":
        return <Badge className="bg-orange-500 hover:bg-orange-600">Alta</Badge>;
      case "medium":
        return <Badge className="bg-yellow-500 hover:bg-yellow-600">Média</Badge>;
      case "low":
        return <Badge variant="outline">Baixa</Badge>;
      default:
        return <Badge variant="outline">{severity}</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "open":
        return <Badge variant="destructive">Aberta</Badge>;
      case "in_progress":
        return <Badge className="bg-blue-500 hover:bg-blue-600">Em Progresso</Badge>;
      case "resolved":
        return <Badge className="bg-green-500 hover:bg-green-600">Resolvida</Badge>;
      case "accepted_risk":
        return <Badge variant="outline">Risco Aceito</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-3">
      {vulnerabilities.map((vuln) => (
        <Card key={vuln.id}>
          <CardContent className="pt-6">
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    {getSeverityBadge(vuln.severity)}
                    {getStatusBadge(vuln.status)}
                    {vuln.cveId && (
                      <Badge variant="outline" className="font-mono text-xs">
                        {vuln.cveId}
                      </Badge>
                    )}
                  </div>
                  <h4 className="font-semibold mb-1">{vuln.title}</h4>
                  <p className="text-sm text-muted-foreground mb-2">{vuln.description}</p>
                  <p className="text-xs text-muted-foreground">
                    Detectada em: {format(new Date(vuln.detectedAt), "dd/MM/yyyy HH:mm")}
                  </p>
                  {vuln.resolvedAt && (
                    <p className="text-xs text-muted-foreground">
                      Resolvida em: {format(new Date(vuln.resolvedAt), "dd/MM/yyyy HH:mm")}
                    </p>
                  )}
                  {vuln.notes && (
                    <p className="text-xs mt-2 p-2 bg-muted rounded">
                      <strong>Notas:</strong> {vuln.notes}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
