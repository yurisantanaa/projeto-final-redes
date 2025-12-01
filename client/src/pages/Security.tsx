import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Shield, AlertTriangle, Clock, CheckCircle } from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "@/_core/hooks/useAuth";

export default function Security() {
  const { user, loading: authLoading } = useAuth();
  const { data: securityLogs, isLoading } = trpc.security.listLogs.useQuery(
    { limit: 100 },
    { enabled: !!user && !authLoading }
  );
  const { data: unacknowledged } = trpc.security.listUnacknowledged.useQuery(undefined, {
    enabled: !!user && !authLoading,
  });
  const utils = trpc.useUtils();

  const acknowledgeMutation = trpc.security.acknowledge.useMutation({
    onSuccess: () => {
      utils.security.invalidate();
    },
  });

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Clock className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Carregando logs de segurança...</p>
        </div>
      </div>
    );
  }

  const criticalLogs = securityLogs?.filter(l => l.severity === "critical") || [];
  const warningLogs = securityLogs?.filter(l => l.severity === "warning") || [];
  const infoLogs = securityLogs?.filter(l => l.severity === "info") || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Segurança e Anomalias</h1>
        <p className="text-muted-foreground mt-2">
          Monitoramento de eventos de segurança e detecção de anomalias
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Eventos</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{securityLogs?.length || 0}</div>
            <p className="text-xs text-muted-foreground">últimos 100 eventos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Críticos</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{criticalLogs.length}</div>
            <p className="text-xs text-muted-foreground">requerem atenção</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avisos</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-500">{warningLogs.length}</div>
            <p className="text-xs text-muted-foreground">em observação</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Não Reconhecidos</CardTitle>
            <CheckCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-500">{unacknowledged?.length || 0}</div>
            <p className="text-xs text-muted-foreground">aguardando revisão</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Eventos de Segurança</CardTitle>
          <CardDescription>
            Histórico de detecções de anomalias e eventos de segurança
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!securityLogs || securityLogs.length === 0 ? (
            <div className="text-center py-8">
              <Shield className="h-12 w-12 mx-auto mb-4 text-green-500" />
              <p className="text-muted-foreground">Nenhum evento de segurança registrado</p>
            </div>
          ) : (
            <div className="space-y-3">
              {securityLogs.map((log) => (
                <SecurityLogCard
                  key={log.id}
                  log={log}
                  onAcknowledge={() => acknowledgeMutation.mutate({ id: log.id })}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SecurityLogCard({ log, onAcknowledge }: { log: any; onAcknowledge: () => void }) {
  const { data: service } = trpc.services.getById.useQuery(
    { id: log.serviceId },
    { enabled: !!log.serviceId }
  );

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "critical":
        return <Badge variant="destructive">Crítico</Badge>;
      case "warning":
        return <Badge className="bg-yellow-500 hover:bg-yellow-600">Aviso</Badge>;
      case "info":
        return <Badge variant="outline">Info</Badge>;
      default:
        return <Badge variant="outline">{severity}</Badge>;
    }
  };

  const getTypeBadge = (type: string) => {
    const labels: Record<string, string> = {
      traffic_anomaly: "Anomalia de Tráfego",
      auth_failure: "Falha de Autenticação",
      config_change: "Alteração de Configuração",
      ddos_detection: "Detecção de DDoS",
    };
    return <Badge variant="secondary">{labels[type] || type}</Badge>;
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              {getSeverityBadge(log.severity)}
              {getTypeBadge(log.type)}
              {service && <Badge variant="outline">{service.name}</Badge>}
              {log.acknowledged && (
                <Badge variant="outline" className="text-green-600">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Reconhecido
                </Badge>
              )}
            </div>
            <p className="text-sm mb-2">{log.description}</p>
            {log.sourceIp && (
              <p className="text-xs text-muted-foreground mb-1">
                IP de origem: <span className="font-mono">{log.sourceIp}</span>
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Detectado em: {format(new Date(log.detectedAt), "dd/MM/yyyy HH:mm:ss")}
            </p>
            {log.acknowledgedAt && log.acknowledgedBy && (
              <p className="text-xs text-muted-foreground">
                Reconhecido em: {format(new Date(log.acknowledgedAt), "dd/MM/yyyy HH:mm:ss")}
              </p>
            )}
            {log.metadata && (
              <details className="mt-2">
                <summary className="text-xs cursor-pointer text-muted-foreground hover:text-foreground">
                  Ver metadados
                </summary>
                <pre className="text-xs mt-2 p-2 bg-muted rounded overflow-auto">
                  {JSON.stringify(JSON.parse(log.metadata), null, 2)}
                </pre>
              </details>
            )}
          </div>
          {!log.acknowledged && (
            <Button
              size="sm"
              variant="outline"
              onClick={onAcknowledge}
            >
              Reconhecer
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
