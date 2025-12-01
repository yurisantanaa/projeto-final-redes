# NetMonitor - TODO

## Backend - Banco de Dados e Schema
- [x] Definir schema de serviços monitorados (web server, database, DNS, SMTP)
- [x] Definir schema de métricas coletadas por tipo de serviço
- [x] Definir schema de alertas e regras de notificação
- [x] Definir schema de logs de segurança e anomalias
- [x] Definir schema de configurações de vulnerabilidades conhecidas

## Backend - APIs e Ingestão de Métricas
- [x] Implementar endpoint de ingestão de métricas (POST /api/metrics)
- [x] Implementar queries para consulta de métricas por serviço
- [x] Implementar queries para consulta de métricas consolidadas
- [x] Implementar queries para histórico de métricas

## Backend - Sistema de Alertas
- [x] Implementar regras de alertas (Verde/Amarelo/Vermelho)
- [x] Implementar sistema de notificação por e-mail
- [x] Implementar queries para gerenciamento de alertas ativos
- [x] Implementar histórico de alertas disparados

## Backend - Segurança e Anomalias
- [x] Implementar detecção de anomalias de tráfego (picos súbitos, DDoS)
- [x] Implementar monitoramento de falhas de autenticação (brute-force)
- [x] Implementar detecção de alterações de configuração
- [x] Implementar monitoramento de vulnerabilidades conhecidas

## Frontend - Layout e Navegação
- [x] Definir estrutura de navegação e layout principal
- [x] Implementar dashboard consolidado (visão geral de todos os serviços)
- [x] Implementar navegação entre dashboards por serviço

## Frontend - Dashboards por Serviço
- [x] Dashboard Web Server (HTTP/HTTPS)
- [x] Dashboard Banco de Dados (SQL/NoSQL)
- [x] Dashboard DNS
- [x] Dashboard SMTP

## Frontend - Visualizações e Gráficos
- [x] Gráficos de disponibilidade (uptime)
- [x] Gráficos de latência e performance
- [x] Gráficos de taxa de erro
- [x] Gráficos de volume (requests, queries, e-mails)
- [x] Indicadores de status em tempo real (Verde/Amarelo/Vermelho)

## Frontend - Segurança e Alertas
- [x] Painel de alertas ativos
- [x] Painel de anomalias de segurança
- [x] Painel de vulnerabilidades conhecidas
- [x] Histórico de incidentes

## Documentação
- [x] Documentação de arquitetura do sistema
- [x] Runbooks de operação
- [x] Playbooks de incidentes
- [x] Guia de instalação e configuração

## Testes
- [x] Testes de navegação da plataforma
- [x] Testes de uso dos dashboards
- [x] Testes de ingestão de métricas
- [x] Testes de sistema de alertas
- [x] Testes de detecção de anomalias


## Progresso Atual

### Concluído ✓
- [x] Schema de banco de dados completo
- [x] APIs de ingestão de métricas
- [x] APIs de consulta de métricas
- [x] Sistema de alertas com regras configuráveis
- [x] Notificações por e-mail
- [x] Detecção de anomalias de tráfego
- [x] Detecção de DDoS
- [x] Monitoramento de taxa de erro
- [x] Dashboard consolidado
- [x] Dashboards por tipo de serviço
- [x] Página de alertas
- [x] Página de segurança
- [x] Gerenciamento de serviços


## Correções de Bugs
- [x] Corrigir erro "data is undefined" na query metrics.getLatest quando não há métricas

- [x] Corrigir erro "Unexpected token '<', "<!doctype "... is not valid JSON" causado por timing de autenticação
