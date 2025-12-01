import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle, Clock, Server, Database, Globe, Mail, AlertTriangle } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const { data: services, isLoading: servicesLoading } = trpc.services.list.useQuery(undefined, {
    enabled: !!user && !authLoading,
  });
  const { data: activeAlerts } = trpc.alerts.listActive.useQuery(undefined, {
    enabled: !!user && !authLoading,
  });
  const { data: securityLogs } = trpc.security.listUnacknowledged.useQuery(undefined, {
    enabled: !!user && !authLoading,
  });

  const getServiceIcon = (type: string) => {
    switch (type) {
      case "web_server": return <Server className="h-5 w-5" />;
      case "database": return <Database className="h-5 w-5" />;
      case "dns": return <Globe className="h-5 w-5" />;
      case "smtp": return <Mail className="h-5 w-5" />;
      default: return <Server className="h-5 w-5" />;
    }
  };

  const getServiceTypeLabel = (type: string) => {
    switch (type) {
      case "web_server": return "Web Server";
      case "database": return "Banco de Dados";
      case "dns": return "DNS";
      case "smtp": return "SMTP";
      default: return type;
    }
  };

  if (authLoading || servicesLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Clock className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Carregando dashboard...</p>
        </div>
      </div>
    );
  }

  const criticalAlerts = activeAlerts?.filter(a => a.severity === "critical").length || 0;
  const warningAlerts = activeAlerts?.filter(a => a.severity === "warning").length || 0;
  const unacknowledgedSecurity = securityLogs?.length || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard de Monitoramento</h1>
        <p className="text-muted-foreground mt-2">
          Visão consolidada de todos os serviços monitorados
        </p>
      </div>

      {/* Alertas e Resumo */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Serviços Ativos</CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{services?.filter(s => s.enabled).length || 0}</div>
            <p className="text-xs text-muted-foreground">
              de {services?.length || 0} serviços cadastrados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alertas Críticos</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{criticalAlerts}</div>
            <p className="text-xs text-muted-foreground">
              requerem atenção imediata
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alertas de Atenção</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-500">{warningAlerts}</div>
            <p className="text-xs text-muted-foreground">
              em observação
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Eventos de Segurança</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-500">{unacknowledgedSecurity}</div>
            <p className="text-xs text-muted-foreground">
              não reconhecidos
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Lista de Serviços */}
      <Card>
        <CardHeader>
          <CardTitle>Serviços Monitorados</CardTitle>
          <CardDescription>
            Clique em um serviço para ver métricas detalhadas
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!services || services.length === 0 ? (
            <div className="text-center py-8">
              <Server className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground mb-4">Nenhum serviço cadastrado</p>
              <Link href="/services/new">
                <Button>Adicionar Primeiro Serviço</Button>
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ServiceCard({ service }: { service: any }) {
  const { data: latestMetric } = trpc.metrics.getLatest.useQuery({ serviceId: service.id });
  const { data: stats } = trpc.metrics.getStats.useQuery({ serviceId: service.id, hours: 24 });
  const { data: serviceAlerts } = trpc.alerts.getByService.useQuery({ serviceId: service.id, limit: 5 });

  const getServiceIcon = (type: string) => {
    switch (type) {
      case "web_server": return <Server className="h-5 w-5" />;
      case "database": return <Database className="h-5 w-5" />;
      case "dns": return <Globe className="h-5 w-5" />;
      case "smtp": return <Mail className="h-5 w-5" />;
      default: return <Server className="h-5 w-5" />;
    }
  };

  const getServiceTypeLabel = (type: string) => {
    switch (type) {
      case "web_server": return "Web Server";
      case "database": return "Banco de Dados";
      case "dns": return "DNS";
      case "smtp": return "SMTP";
      default: return type;
    }
  };

  const getStatusBadge = () => {
    if (!latestMetric) {
      return <Badge variant="outline">Sem dados</Badge>;
    }

    const activeServiceAlerts = serviceAlerts?.filter(a => !a.resolved) || [];
    const hasCritical = activeServiceAlerts.some(a => a.severity === "critical");
    const hasWarning = activeServiceAlerts.some(a => a.severity === "warning");

    if (hasCritical || !latestMetric.available) {
      return (
        <Badge variant="destructive" className="gap-1">
          <AlertCircle className="h-3 w-3" />
          Crítico
        </Badge>
      );
    }

    if (hasWarning) {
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

  return (
    <Link href={`/services/${service.id}`}>
      <Card className="cursor-pointer hover:border-primary transition-colors">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              {getServiceIcon(service.type)}
              <div>
                <CardTitle className="text-base">{service.name}</CardTitle>
                <CardDescription className="text-xs">
                  {getServiceTypeLabel(service.type)}
                </CardDescription>
              </div>
            </div>
            {getStatusBadge()}
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Host:</span>
              <span className="font-mono text-xs">{service.host}{service.port ? `:${service.port}` : ""}</span>
            </div>
            {stats && (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Uptime (24h):</span>
                  <span className="font-semibold">{typeof stats.uptime === 'string' ? parseFloat(stats.uptime).toFixed(2) : stats.uptime?.toFixed(2)}%</span>
                </div>
                {stats.avgLatency && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Latência média:</span>
                    <span>{Math.round(stats.avgLatency)}ms</span>
                  </div>
                )}
              </>
            )}
            {!service.enabled && (
              <Badge variant="outline" className="w-full justify-center">
                Desabilitado
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
