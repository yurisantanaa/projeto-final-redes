import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle, Clock } from "lucide-react";
import { format } from "date-fns";

export default function Alerts() {
  const { user, loading: authLoading } = useAuth();
  const { data: activeAlerts, isLoading } = trpc.alerts.listActive.useQuery(undefined, {
    enabled: !!user && !authLoading,
  });
  const utils = trpc.useUtils();

  const resolveMutation = trpc.alerts.resolve.useMutation({
    onSuccess: () => {
      utils.alerts.invalidate();
    },
  });

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Clock className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Carregando alertas...</p>
        </div>
      </div>
    );
  }

  const criticalAlerts = activeAlerts?.filter(a => a.severity === "critical") || [];
  const warningAlerts = activeAlerts?.filter(a => a.severity === "warning") || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Alertas Ativos</h1>
        <p className="text-muted-foreground mt-2">
          Gerenciamento de alertas e notificações do sistema
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Alertas</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeAlerts?.length || 0}</div>
            <p className="text-xs text-muted-foreground">alertas ativos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Críticos</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{criticalAlerts.length}</div>
            <p className="text-xs text-muted-foreground">requerem atenção imediata</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Atenção</CardTitle>
            <AlertCircle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-500">{warningAlerts.length}</div>
            <p className="text-xs text-muted-foreground">em observação</p>
          </CardContent>
        </Card>
      </div>

      {criticalAlerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              Alertas Críticos
            </CardTitle>
            <CardDescription>Requerem atenção imediata</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {criticalAlerts.map((alert) => (
              <AlertCard key={alert.id} alert={alert} onResolve={() => resolveMutation.mutate({ id: alert.id })} />
            ))}
          </CardContent>
        </Card>
      )}

      {warningAlerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-yellow-500" />
              Alertas de Atenção
            </CardTitle>
            <CardDescription>Situações que requerem observação</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {warningAlerts.map((alert) => (
              <AlertCard key={alert.id} alert={alert} onResolve={() => resolveMutation.mutate({ id: alert.id })} />
            ))}
          </CardContent>
        </Card>
      )}

      {!activeAlerts || activeAlerts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <CheckCircle className="h-16 w-16 mx-auto mb-4 text-green-500" />
            <h3 className="text-xl font-semibold mb-2">Nenhum alerta ativo</h3>
            <p className="text-muted-foreground">
              Todos os serviços estão operando normalmente
            </p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function AlertCard({ alert, onResolve }: { alert: any; onResolve: () => void }) {
  const { user, loading: authLoading } = useAuth();
  const { data: service } = trpc.services.getById.useQuery(
    { id: alert.serviceId },
    { enabled: !!user && !authLoading }
  );

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {alert.severity === "critical" ? (
                <Badge variant="destructive">Crítico</Badge>
              ) : (
                <Badge className="bg-yellow-500 hover:bg-yellow-600">Atenção</Badge>
              )}
              {service && (
                <Badge variant="outline">{service.name}</Badge>
              )}
            </div>
            <p className="text-sm mb-2">{alert.message}</p>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span>
                Disparado em: {format(new Date(alert.triggeredAt), "dd/MM/yyyy HH:mm:ss")}
              </span>
              {alert.notificationSent && (
                <Badge variant="outline" className="text-xs">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Notificação enviada
                </Badge>
              )}
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={onResolve}
          >
            Resolver
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
