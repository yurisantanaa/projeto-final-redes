# NetMonitor - Plataforma de Monitoramento de Serviços de Rede

**Versão:** 1.0  
**Data:** 01 de Dezembro de 2025  
**Autor:** Manus AI

---

## Visão Geral

**NetMonitor** é uma plataforma completa de monitoramento de serviços de rede que oferece visibilidade em tempo real sobre a saúde e o desempenho de infraestruturas críticas. A solução monitora servidores web (HTTP/HTTPS), bancos de dados (SQL/NoSQL), servidores DNS e servidores SMTP, fornecendo dashboards interativos, sistema de alertas configurável e detecção automática de anomalias de segurança.

### Principais Funcionalidades

- **Dashboards Responsivos**: Visualização consolidada e por serviço com gráficos interativos de métricas em tempo real
- **Sistema de Alertas Inteligente**: Regras configuráveis com notificações por e-mail e classificação por severidade (Verde/Amarelo/Vermelho)
- **Detecção de Anomalias**: Identificação automática de picos de tráfego, ataques DDoS, brute force e alterações de configuração
- **Monitoramento Multi-Serviço**: Suporte nativo para Web Servers, Bancos de Dados, DNS e SMTP com métricas específicas para cada tipo
- **Gestão de Vulnerabilidades**: Rastreamento de CVEs e vulnerabilidades conhecidas por serviço
- **Histórico Completo**: Armazenamento de métricas com consultas temporais e estatísticas agregadas

---

## Arquitetura

A plataforma utiliza uma arquitetura de três camadas:

### Frontend
- **React 19** + **TypeScript** para interface do usuário
- **Tailwind CSS 4** + **shadcn/ui** para design responsivo
- **tRPC 11** para comunicação type-safe com backend
- **Recharts** para visualizações de dados interativas

### Backend
- **Node.js 22** + **Express 4** para servidor HTTP
- **tRPC 11** para APIs type-safe
- **Drizzle ORM** para acesso ao banco de dados
- **Zod** para validação de schemas

### Banco de Dados
- **MySQL/TiDB** para persistência de métricas e configurações
- Schema otimizado com índices compostos para consultas temporais eficientes

---

## Métricas Monitoradas

### Web Server (HTTP/HTTPS)
- Disponibilidade (UP/DOWN)
- Requests por segundo (RPS)
- Latência (ms)
- Taxa de erro (4xx, 5xx)
- Conexões ativas

### Banco de Dados (SQL/NoSQL)
- Disponibilidade
- Queries por segundo (QPS)
- Taxa de falhas de transação
- Conexões abertas
- Uso de CPU, memória e I/O
- Tamanho do banco e crescimento
- Queries lentas

### DNS
- Tempo de resposta de resolução (ms)
- Taxa de erros/resoluções falhadas
- Queries por segundo
- Disponibilidade

### SMTP
- Taxa de entrega
- Tamanho da fila de e-mails
- Latência de envio
- Taxa de erros (rejeições, timeouts)
- Volume de e-mails por minuto

---

## Detecção de Segurança

A plataforma implementa monitoramento avançado de segurança:

- **Anomalias de Tráfego**: Detecção de picos súbitos baseada em análise estatística
- **Ataques DDoS**: Identificação de volume anormal de requisições
- **Brute Force**: Análise de padrões de falhas de autenticação
- **Alterações de Configuração**: Rastreamento de mudanças em arquivos críticos
- **Vulnerabilidades**: Gestão de CVEs e vulnerabilidades conhecidas

---

## Instalação Rápida

### Pré-requisitos

- Ubuntu 22.04 LTS (ou similar)
- Node.js 22.13.0+
- MySQL 8.0+ ou TiDB
- 4GB RAM mínimo (8GB recomendado)

### Passos Básicos

```bash
# 1. Clonar repositório
git clone https://github.com/seu-usuario/network-monitor.git
cd network-monitor

# 2. Instalar dependências
pnpm install

# 3. Configurar variáveis de ambiente
cp .env.example .env
nano .env  # Ajustar configurações

# 4. Executar migrações de banco
pnpm db:push

# 5. Build da aplicação
pnpm build

# 6. Iniciar servidor
pnpm start
```

Para instruções detalhadas de instalação e configuração, consulte [docs/INSTALACAO.md](docs/INSTALACAO.md).

---

## Documentação

A documentação completa do projeto está organizada em:

| Documento | Descrição |
|-----------|-----------|
| [ARQUITETURA.md](docs/ARQUITETURA.md) | Arquitetura do sistema, tecnologias utilizadas e fluxos de dados |
| [INSTALACAO.md](docs/INSTALACAO.md) | Guia completo de instalação, configuração e deploy |
| [RUNBOOKS.md](docs/RUNBOOKS.md) | Procedimentos operacionais padronizados para administração |
| [PLAYBOOKS.md](docs/PLAYBOOKS.md) | Guias de resposta a incidentes específicos |

---

## Uso

### Adicionar Serviço ao Monitoramento

1. Acesse a plataforma em `https://seu-dominio.com`
2. Faça login com Manus OAuth
3. Navegue até **Serviços** → **Adicionar Serviço**
4. Preencha os dados do serviço (nome, tipo, host, porta)
5. Configure agente de monitoramento para enviar métricas

### Enviar Métricas via API

```bash
curl -X POST https://seu-dominio.com/api/trpc/metrics.ingest \
  -H "Content-Type: application/json" \
  -d '{
    "serviceId": 1,
    "timestamp": "2025-12-01T12:00:00.000Z",
    "available": true,
    "latency": 150,
    "requestsPerSecond": 450
  }'
```

### Configurar Regra de Alerta

```javascript
// Via tRPC client
await trpc.alertRules.create.mutate({
  serviceId: 1,
  name: "Latência Alta",
  metricType: "latency",
  operator: "gt",
  threshold: 500,
  severity: "critical",
  emailNotification: true
});
```

---

## Desenvolvimento

### Scripts Disponíveis

```bash
# Desenvolvimento
pnpm dev          # Inicia servidor de desenvolvimento

# Build
pnpm build        # Build de produção

# Banco de Dados
pnpm db:push      # Gera e aplica migrações

# Testes
pnpm test         # Executa testes unitários

# Qualidade de Código
pnpm check        # Verifica tipos TypeScript
pnpm format       # Formata código com Prettier
```

### Estrutura do Projeto

```
network-monitor/
├── client/                 # Frontend React
│   ├── src/
│   │   ├── pages/         # Páginas da aplicação
│   │   ├── components/    # Componentes reutilizáveis
│   │   └── lib/           # Utilitários e configurações
│   └── public/            # Assets estáticos
├── server/                # Backend Node.js
│   ├── routers.ts         # Definição de routers tRPC
│   ├── db.ts              # Helpers de banco de dados
│   ├── alertProcessor.ts  # Processamento de alertas
│   └── securityMonitor.ts # Detecção de anomalias
├── drizzle/               # Schema e migrações do banco
│   └── schema.ts          # Definição de tabelas
├── docs/                  # Documentação
│   ├── ARQUITETURA.md
│   ├── INSTALACAO.md
│   ├── RUNBOOKS.md
│   └── PLAYBOOKS.md
└── shared/                # Código compartilhado
```

---

## Roadmap

### Versão 1.1 (Planejado)

- [ ] Interface para gerenciamento de regras de alerta
- [ ] Dashboard de vulnerabilidades com integração CVE
- [ ] Exportação de relatórios em PDF
- [ ] Suporte a múltiplos canais de notificação (Slack, Telegram)
- [ ] API pública para integração com ferramentas externas

### Versão 1.2 (Planejado)

- [ ] Monitoramento de containers (Docker, Kubernetes)
- [ ] Detecção de anomalias com Machine Learning
- [ ] Correlação automática de eventos
- [ ] Dashboards customizáveis
- [ ] Autenticação multi-fator (MFA)

---

## Contribuindo

Contribuições são bem-vindas! Para contribuir:

1. Fork o repositório
2. Crie uma branch para sua feature (`git checkout -b feature/nova-funcionalidade`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/nova-funcionalidade`)
5. Abra um Pull Request

### Diretrizes

- Mantenha código limpo e bem documentado
- Adicione testes para novas funcionalidades
- Siga os padrões de código existentes (ESLint, Prettier)
- Atualize documentação quando necessário

---

## Licença

Este projeto está licenciado sob a [MIT License](LICENSE).

---

## Suporte

Para suporte e dúvidas:

- **Documentação**: Consulte os arquivos em `/docs`
- **Issues**: Abra uma issue no GitHub
- **E-mail**: suporte@netmonitor.exemplo.com

---

## Agradecimentos

Desenvolvido com tecnologias de ponta e foco em qualidade, segurança e experiência do usuário. Agradecimentos especiais à comunidade open-source pelas ferramentas e bibliotecas utilizadas neste projeto.

---

**NetMonitor** - Monitoramento de Rede Inteligente e Confiável
