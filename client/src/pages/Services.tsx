import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Server, Database, Globe, Mail, Plus, Pencil, Trash2, Clock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function Services() {
  const { user, loading: authLoading } = useAuth();
  const { data: services, isLoading } = trpc.services.list.useQuery(undefined, {
    enabled: !!user && !authLoading,
  });
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Clock className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Carregando serviços...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gerenciamento de Serviços</h1>
          <p className="text-muted-foreground mt-2">
            Configure e gerencie os serviços monitorados
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Serviço
            </Button>
          </DialogTrigger>
          <DialogContent>
            <CreateServiceForm onSuccess={() => setIsCreateDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Serviços Cadastrados</CardTitle>
          <CardDescription>
            {services?.length || 0} serviço(s) no total
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!services || services.length === 0 ? (
            <div className="text-center py-8">
              <Server className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground mb-4">Nenhum serviço cadastrado</p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Primeiro Serviço
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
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
  const utils = trpc.useUtils();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const deleteMutation = trpc.services.delete.useMutation({
    onSuccess: () => {
      toast.success("Serviço excluído com sucesso");
      utils.services.invalidate();
      setIsDeleteDialogOpen(false);
    },
    onError: (error) => {
      toast.error(`Erro ao excluir serviço: ${error.message}`);
    },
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

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3 flex-1">
            {getServiceIcon(service.type)}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold">{service.name}</h3>
                {service.enabled ? (
                  <Badge className="bg-green-500 hover:bg-green-600">Ativo</Badge>
                ) : (
                  <Badge variant="outline">Desabilitado</Badge>
                )}
                <Badge variant="secondary">{getServiceTypeLabel(service.type)}</Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-2">
                {service.host}{service.port ? `:${service.port}` : ""}
              </p>
              {service.description && (
                <p className="text-sm text-muted-foreground">{service.description}</p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="icon">
                  <Pencil className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <EditServiceForm service={service} onSuccess={() => setIsEditDialogOpen(false)} />
              </DialogContent>
            </Dialog>

            <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="icon">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Confirmar Exclusão</DialogTitle>
                  <DialogDescription>
                    Tem certeza que deseja excluir o serviço "{service.name}"? Esta ação não pode ser desfeita e todos os dados de métricas associados serão perdidos.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => deleteMutation.mutate({ id: service.id })}
                    disabled={deleteMutation.isPending}
                  >
                    Excluir
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function CreateServiceForm({ onSuccess }: { onSuccess: () => void }) {
  const utils = trpc.useUtils();
  const [formData, setFormData] = useState({
    name: "",
    type: "web_server" as "web_server" | "database" | "dns" | "smtp",
    host: "",
    port: "",
    description: "",
    enabled: true,
  });

  const createMutation = trpc.services.create.useMutation({
    onSuccess: () => {
      toast.success("Serviço criado com sucesso");
      utils.services.invalidate();
      onSuccess();
    },
    onError: (error) => {
      toast.error(`Erro ao criar serviço: ${error.message}`);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      name: formData.name,
      type: formData.type,
      host: formData.host,
      port: formData.port ? Number(formData.port) : undefined,
      description: formData.description || undefined,
      enabled: formData.enabled,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>Adicionar Novo Serviço</DialogTitle>
        <DialogDescription>
          Configure um novo serviço para monitoramento
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-4 py-4">
        <div className="space-y-2">
          <Label htmlFor="name">Nome do Serviço</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Ex: Servidor Web Principal"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="type">Tipo de Serviço</Label>
          <Select value={formData.type} onValueChange={(value: any) => setFormData({ ...formData, type: value })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="web_server">Web Server (HTTP/HTTPS)</SelectItem>
              <SelectItem value="database">Banco de Dados</SelectItem>
              <SelectItem value="dns">DNS</SelectItem>
              <SelectItem value="smtp">SMTP</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2 space-y-2">
            <Label htmlFor="host">Host</Label>
            <Input
              id="host"
              value={formData.host}
              onChange={(e) => setFormData({ ...formData, host: e.target.value })}
              placeholder="Ex: exemplo.com ou 192.168.1.1"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="port">Porta</Label>
            <Input
              id="port"
              type="number"
              value={formData.port}
              onChange={(e) => setFormData({ ...formData, port: e.target.value })}
              placeholder="Ex: 80"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Descrição (opcional)</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Informações adicionais sobre o serviço"
            rows={3}
          />
        </div>

        <div className="flex items-center space-x-2">
          <Switch
            id="enabled"
            checked={formData.enabled}
            onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
          />
          <Label htmlFor="enabled">Habilitar monitoramento</Label>
        </div>
      </div>
      <DialogFooter>
        <Button type="submit" disabled={createMutation.isPending}>
          {createMutation.isPending ? "Criando..." : "Criar Serviço"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function EditServiceForm({ service, onSuccess }: { service: any; onSuccess: () => void }) {
  const utils = trpc.useUtils();
  const [formData, setFormData] = useState({
    name: service.name,
    type: service.type,
    host: service.host,
    port: service.port?.toString() || "",
    description: service.description || "",
    enabled: service.enabled,
  });

  const updateMutation = trpc.services.update.useMutation({
    onSuccess: () => {
      toast.success("Serviço atualizado com sucesso");
      utils.services.invalidate();
      onSuccess();
    },
    onError: (error) => {
      toast.error(`Erro ao atualizar serviço: ${error.message}`);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate({
      id: service.id,
      name: formData.name,
      type: formData.type as any,
      host: formData.host,
      port: formData.port ? Number(formData.port) : undefined,
      description: formData.description || undefined,
      enabled: formData.enabled,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>Editar Serviço</DialogTitle>
        <DialogDescription>
          Atualize as configurações do serviço
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-4 py-4">
        <div className="space-y-2">
          <Label htmlFor="edit-name">Nome do Serviço</Label>
          <Input
            id="edit-name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="edit-type">Tipo de Serviço</Label>
          <Select value={formData.type} onValueChange={(value: any) => setFormData({ ...formData, type: value })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="web_server">Web Server (HTTP/HTTPS)</SelectItem>
              <SelectItem value="database">Banco de Dados</SelectItem>
              <SelectItem value="dns">DNS</SelectItem>
              <SelectItem value="smtp">SMTP</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2 space-y-2">
            <Label htmlFor="edit-host">Host</Label>
            <Input
              id="edit-host"
              value={formData.host}
              onChange={(e) => setFormData({ ...formData, host: e.target.value })}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-port">Porta</Label>
            <Input
              id="edit-port"
              type="number"
              value={formData.port}
              onChange={(e) => setFormData({ ...formData, port: e.target.value })}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="edit-description">Descrição (opcional)</Label>
          <Textarea
            id="edit-description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={3}
          />
        </div>

        <div className="flex items-center space-x-2">
          <Switch
            id="edit-enabled"
            checked={formData.enabled}
            onCheckedChange={(checked) => setFormData({ ...formData, enabled: checked })}
          />
          <Label htmlFor="edit-enabled">Habilitar monitoramento</Label>
        </div>
      </div>
      <DialogFooter>
        <Button type="submit" disabled={updateMutation.isPending}>
          {updateMutation.isPending ? "Salvando..." : "Salvar Alterações"}
        </Button>
      </DialogFooter>
    </form>
  );
}
