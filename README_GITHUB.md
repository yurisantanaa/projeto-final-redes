# NetMonitor - Plataforma de Monitoramento de Serviços de Rede

Plataforma completa de monitoramento de serviços de rede (Web Server, Banco de Dados, DNS, SMTP) com dashboards interativos, sistema de alertas e detecção de anomalias de segurança.

## 🚀 Funcionalidades

### Monitoramento de Serviços
- **Web Server (HTTP/HTTPS)**: Disponibilidade, RPS, latência, taxa de erro, conexões ativas
- **Banco de Dados**: QPS, conexões, CPU/memória, slow queries, tamanho do banco
- **DNS**: Tempo de resposta, taxa de erro, queries por segundo
- **SMTP**: Taxa de entrega, tamanho da fila, latência de envio, volume de e-mails

### Sistema de Alertas
- **3 Níveis de Severidade**: Verde (OK), Amarelo (Atenção), Vermelho (Crítico)
- **Notificações por E-mail**: Alertas automáticos baseados em regras configuráveis
- **Resolução de Alertas**: Interface para gerenciar e resolver alertas ativos

### Segurança e Anomalias
- Detecção de picos de tráfego e possíveis ataques DDoS
- Monitoramento de tentativas de brute-force
- Alertas de alterações de configuração
- Rastreamento de vulnerabilidades conhecidas (CVEs)

### Dashboards Interativos
- Dashboard consolidado com visão geral de todos os serviços
- Dashboards específicos por tipo de serviço com gráficos detalhados
- Visualização de métricas em tempo real
- Gráficos de tendência e histórico

## 🛠️ Tecnologias Utilizadas

### Frontend
- **React 19** + **TypeScript**
- **Tailwind CSS 4** para estilização
- **tRPC** para comunicação type-safe com backend
- **Recharts** para visualização de dados
- **shadcn/ui** para componentes de interface

### Backend
- **Node.js** + **Express**
- **tRPC 11** para APIs type-safe
- **Drizzle ORM** para acesso ao banco de dados
- **MySQL/TiDB** como banco de dados
- **Zod** para validação de dados

### Testes
- **Vitest** para testes unitários
- 15 testes cobrindo funcionalidades principais

## 📋 Pré-requisitos

- Node.js 22.x ou superior
- MySQL 8.x ou TiDB
- pnpm (gerenciador de pacotes)

## 🔧 Instalação e Configuração

### 1. Clone o repositório
```bash
git clone https://github.com/yurisantanaa/projeto-final-redes.git
cd projeto-final-redes
```

### 2. Instale as dependências
```bash
pnpm install
```

### 3. Configure o Banco de Dados

Crie um banco de dados MySQL/TiDB e configure a string de conexão.

### 4. Configure Variáveis de Ambiente

Este projeto usa várias variáveis de ambiente. Crie um arquivo `.env` na raiz do projeto com as seguintes variáveis:

```env
# Banco de Dados
DATABASE_URL=mysql://usuario:senha@localhost:3306/network_monitor

# Autenticação (gere uma chave secreta aleatória)
JWT_SECRET=sua-chave-secreta-aqui

# OAuth (se estiver usando autenticação OAuth)
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://portal.manus.im

# Informações do Proprietário
OWNER_OPEN_ID=seu-open-id
OWNER_NAME=Seu Nome

# Aplicação
VITE_APP_ID=network-monitor
VITE_APP_TITLE=NetMonitor
VITE_APP_LOGO=/logo.png

# APIs Manus (se estiver usando serviços Manus)
BUILT_IN_FORGE_API_URL=https://forge.manus.im
BUILT_IN_FORGE_API_KEY=sua-chave-api
VITE_FRONTEND_FORGE_API_KEY=sua-chave-frontend
VITE_FRONTEND_FORGE_API_URL=https://forge.manus.im

# Analytics (opcional)
VITE_ANALYTICS_ENDPOINT=
VITE_ANALYTICS_WEBSITE_ID=
```

**Nota**: Algumas variáveis são específicas da plataforma Manus. Se você estiver executando localmente sem Manus, pode omitir as variáveis relacionadas ao OAuth e APIs Manus, mas precisará implementar sua própria autenticação.

### 5. Execute as Migrações
```bash
pnpm db:push
```

### 6. Inicie o Servidor
```bash
pnpm dev
```

A aplicação estará disponível em `http://localhost:3000`

## 🧪 Executar Testes

```bash
pnpm test
```

## 📚 Documentação

A documentação completa está disponível na pasta `docs/`:

- **[ARQUITETURA.md](docs/ARQUITETURA.md)**: Arquitetura do sistema e fluxos de dados
- **[INSTALACAO.md](docs/INSTALACAO.md)**: Guia detalhado de instalação e configuração
- **[RUNBOOKS.md](docs/RUNBOOKS.md)**: Procedimentos operacionais padronizados
- **[PLAYBOOKS.md](docs/PLAYBOOKS.md)**: Guias de resposta a incidentes

## 🔌 API de Ingestão de Métricas

Para enviar métricas para a plataforma, use o endpoint tRPC:

```typescript
// Exemplo de ingestão de métrica para Web Server
await trpc.metrics.ingest.mutate({
  serviceId: 1,
  timestamp: new Date(),
  available: true,
  latency: 45,
  requestsPerSecond: 120,
  statusCode4xx: 5,
  statusCode5xx: 0,
  activeConnections: 50
});

// Exemplo para Banco de Dados
await trpc.metrics.ingest.mutate({
  serviceId: 2,
  timestamp: new Date(),
  available: true,
  latency: 12,
  queriesPerSecond: 450,
  openConnections: 25,
  cpuUsage: 45.5,
  memoryUsage: 62.3,
  slowQueries: 2
});
```

## 📊 Estrutura do Projeto

```
network-monitor/
├── client/                 # Frontend React
│   ├── src/
│   │   ├── pages/         # Páginas da aplicação
│   │   ├── components/    # Componentes reutilizáveis
│   │   └── lib/           # Utilitários e configurações
├── server/                # Backend Node.js
│   ├── routers.ts         # Definição das APIs tRPC
│   ├── db.ts              # Queries do banco de dados
│   ├── alertProcessor.ts  # Processamento de alertas
│   └── securityMonitor.ts # Monitoramento de segurança
├── drizzle/               # Schema e migrações do banco
│   └── schema.ts          # Definição das tabelas
├── docs/                  # Documentação
├── shared/                # Código compartilhado
└── tests/                 # Testes unitários
```

## 🎯 Roadmap

- [ ] Implementar agentes de monitoramento para coleta automática de métricas
- [ ] Adicionar suporte para mais tipos de serviços (Redis, MongoDB, etc.)
- [ ] Implementar webhooks para integração com ferramentas externas
- [ ] Adicionar exportação de relatórios em PDF
- [ ] Criar aplicativo mobile para visualização de alertas

## 🤝 Contribuindo

Contribuições são bem-vindas! Para contribuir:

1. Faça um fork do projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📝 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 👥 Autor

**Yuri Santana**
- GitHub: [@yurisantanaa](https://github.com/yurisantanaa)
- Email: yuri.buenos@gmail.com

## 🙏 Agradecimentos

Projeto desenvolvido como trabalho final da disciplina de Redes de Computadores.

---

**NetMonitor** - Monitoramento de Serviços de Rede Simplificado 🚀
