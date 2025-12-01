# Arquitetura do Sistema NetMonitor

**Autor:** Manus AI  
**Data:** 01 de Dezembro de 2025  
**Versão:** 1.0

---

## Visão Geral

O **NetMonitor** é uma plataforma completa de monitoramento de serviços de rede projetada para oferecer visibilidade em tempo real sobre a saúde e o desempenho de infraestruturas críticas. A arquitetura foi desenvolvida com foco em escalabilidade, confiabilidade e facilidade de operação, permitindo o monitoramento simultâneo de múltiplos tipos de serviços: servidores web (HTTP/HTTPS), bancos de dados (SQL/NoSQL), servidores DNS e servidores SMTP.

A plataforma implementa um modelo de três camadas que separa claramente as responsabilidades entre apresentação, lógica de negócio e persistência de dados. Esta separação permite que cada componente evolua independentemente, facilitando manutenção e expansão futura do sistema.

---

## Arquitetura de Três Camadas

### Camada de Apresentação (Frontend)

A interface do usuário foi construída utilizando **React 19** com **TypeScript**, proporcionando uma experiência moderna e responsiva. O framework **Tailwind CSS 4** garante consistência visual e adaptabilidade a diferentes dispositivos, enquanto a biblioteca **shadcn/ui** fornece componentes de interface pré-construídos que seguem princípios de acessibilidade.

A comunicação com o backend é realizada através do **tRPC 11**, que oferece type-safety end-to-end, eliminando a necessidade de manutenção manual de contratos de API. Todas as chamadas ao servidor são tipadas em tempo de compilação, reduzindo significativamente a possibilidade de erros em produção.

O layout da aplicação utiliza o componente **DashboardLayout**, que implementa uma barra lateral de navegação persistente com quatro seções principais: Dashboard consolidado, Gerenciamento de Serviços, Alertas ativos e Eventos de Segurança. Esta estrutura permite que operadores naveguem rapidamente entre diferentes aspectos do sistema de monitoramento.

### Camada de Lógica de Negócio (Backend)

O backend é implementado em **Node.js** utilizando **Express 4** como servidor HTTP. A arquitetura de routers do tRPC organiza a lógica em módulos funcionais distintos:

**Módulo de Serviços**: Gerencia o cadastro, atualização e remoção de serviços monitorados. Cada serviço possui metadados como nome, tipo, host, porta e descrição, além de um flag de habilitação que permite desativar temporariamente o monitoramento sem perder o histórico de métricas.

**Módulo de Métricas**: Responsável pela ingestão de dados de monitoramento através de um endpoint público que aceita métricas em formato JSON. Após a inserção no banco de dados, o sistema dispara automaticamente três processos paralelos: avaliação de regras de alerta, resolução automática de alertas previamente disparados e verificações de segurança.

**Módulo de Alertas**: Implementa um sistema de regras configuráveis que permite definir condições de disparo baseadas em qualquer métrica coletada. Cada regra especifica um tipo de métrica, um operador de comparação (maior que, menor que, igual a), um threshold numérico e um nível de severidade (atenção ou crítico). Quando uma regra é violada, o sistema cria um registro de alerta e, se configurado, envia uma notificação por e-mail ao proprietário do sistema.

**Módulo de Segurança**: Processa verificações de segurança em tempo real, incluindo detecção de anomalias de tráfego, identificação de possíveis ataques DDoS, monitoramento de taxas de erro anormais e análise de padrões de falhas de autenticação. Todos os eventos de segurança são registrados com metadados detalhados para análise posterior.

### Camada de Persistência (Banco de Dados)

A persistência de dados é realizada através de um banco **MySQL/TiDB** gerenciado pelo ORM **Drizzle**. O schema foi projetado para suportar alta volumetria de métricas enquanto mantém performance adequada para consultas analíticas.

A tabela **metrics** armazena todas as métricas coletadas com timestamp preciso, permitindo análises temporais e cálculo de estatísticas agregadas. Índices compostos nas colunas `serviceId` e `timestamp` garantem que consultas por período sejam executadas eficientemente mesmo com milhões de registros.

A tabela **alerts** mantém histórico completo de todos os alertas disparados, incluindo timestamps de criação e resolução, permitindo análise de MTTR (Mean Time To Resolution) e identificação de padrões de incidentes recorrentes.

A tabela **security_logs** registra todos os eventos de segurança detectados pelo sistema, com suporte a metadados em formato JSON que permite armazenar informações contextuais específicas de cada tipo de evento sem necessidade de alterações no schema.

---

## Fluxo de Dados

### Ingestão de Métricas

O processo de ingestão de métricas segue um pipeline assíncrono que maximiza throughput enquanto mantém garantias de processamento:

1. **Recepção**: O endpoint `/api/trpc/metrics.ingest` recebe dados via POST contendo identificador do serviço, timestamp e métricas específicas do tipo de serviço.

2. **Validação**: O schema Zod valida automaticamente a estrutura dos dados recebidos, rejeitando payloads malformados antes de qualquer processamento.

3. **Persistência**: A métrica é inserida no banco de dados de forma atômica.

4. **Processamento Paralelo**: Três processos são executados simultaneamente:
   - **Avaliação de Alertas**: Todas as regras ativas para o serviço são avaliadas contra a nova métrica.
   - **Auto-Resolução**: Alertas ativos são verificados para determinar se a condição que os disparou foi normalizada.
   - **Verificações de Segurança**: Múltiplas heurísticas de segurança são aplicadas para detectar anomalias.

5. **Notificação**: Se novos alertas foram disparados e notificações por e-mail estão habilitadas, mensagens são enviadas de forma assíncrona.

### Consulta de Métricas

As consultas de métricas suportam filtragem por serviço e intervalo temporal. O sistema implementa agregações pré-calculadas para estatísticas comuns (uptime, latência média, latência máxima, taxa de erro média) que são computadas sob demanda para o período solicitado.

Para visualizações de séries temporais, o frontend solicita até 1000 pontos de dados mais recentes dentro do intervalo selecionado (24 horas, 7 dias ou 30 dias). A biblioteca **Recharts** renderiza esses dados em gráficos interativos que permitem análise visual de tendências e identificação de anomalias.

---

## Sistema de Alertas

### Arquitetura de Regras

Cada regra de alerta é definida por cinco componentes essenciais:

- **Tipo de Métrica**: Identifica qual campo da métrica será avaliado (latência, taxa de erro, disponibilidade, etc.).
- **Operador**: Define a condição de comparação (maior que, menor que, igual a, maior ou igual, menor ou igual).
- **Threshold**: Valor numérico que define o limite para disparo do alerta.
- **Severidade**: Classifica o alerta como "atenção" (amarelo) ou "crítico" (vermelho).
- **Notificação por E-mail**: Flag que determina se notificações devem ser enviadas quando o alerta é disparado.

### Processamento de Alertas

O módulo `alertProcessor.ts` implementa a lógica de avaliação de regras. Para cada métrica recebida, o sistema:

1. Recupera todas as regras ativas associadas ao serviço.
2. Extrai o valor da métrica correspondente ao tipo especificado na regra.
3. Aplica o operador de comparação entre o valor extraído e o threshold.
4. Se a condição é satisfeita e não existe alerta ativo para esta regra, cria um novo registro de alerta.
5. Envia notificação por e-mail se configurado, utilizando o helper `notifyOwner` que integra com o sistema de notificações da plataforma Manus.

### Auto-Resolução

Para evitar acúmulo de alertas obsoletos, o sistema implementa auto-resolução: após cada ingestão de métrica, todos os alertas ativos do serviço são reavaliados. Se a condição que disparou o alerta não está mais presente, o alerta é automaticamente marcado como resolvido com timestamp de resolução.

---

## Monitoramento de Segurança

### Detecção de Anomalias de Tráfego

O sistema calcula continuamente a média de tráfego (requests por segundo para web servers, queries por segundo para bancos de dados e DNS) nas últimas horas. Quando o tráfego atual excede três vezes a média histórica, um evento de anomalia é registrado com severidade "atenção".

Esta abordagem baseada em desvio estatístico adapta-se automaticamente a padrões de tráfego variáveis, evitando falsos positivos em períodos de pico legítimo enquanto detecta aumentos súbitos anormais.

### Detecção de DDoS

Thresholds absolutos são aplicados para identificar possíveis ataques distribuídos de negação de serviço:

- **Web Servers**: Mais de 10.000 requests por segundo.
- **Servidores DNS**: Mais de 5.000 queries por segundo.

Quando esses limites são ultrapassados, um evento de segurança crítico é criado imediatamente, permitindo que operadores tomem medidas defensivas.

### Monitoramento de Taxa de Erro

Taxas de erro superiores a 50% são consideradas anormais e podem indicar tanto ataques quanto falhas de configuração. O sistema registra esses eventos como críticos, facilitando investigação rápida da causa raiz.

### Detecção de Brute Force

O módulo `securityMonitor.ts` implementa análise de padrões de falhas de autenticação. Quando mais de 20 tentativas falhadas são registradas do mesmo endereço IP em uma janela de 10 minutos, o sistema classifica o evento como possível ataque de brute force e cria um alerta crítico.

---

## Métricas por Tipo de Serviço

### Web Server (HTTP/HTTPS)

As métricas coletadas para servidores web incluem:

- **Disponibilidade**: Status binário indicando se o serviço está respondendo.
- **Latência**: Tempo de resposta em milissegundos.
- **Requests por Segundo (RPS)**: Volume de requisições HTTP/HTTPS.
- **Taxa de Erro**: Percentual de respostas com códigos 4xx ou 5xx.
- **Contadores de Erro**: Quantidade absoluta de respostas 4xx e 5xx.
- **Conexões Ativas**: Número de conexões TCP abertas simultaneamente.

### Banco de Dados (SQL/NoSQL)

Para bancos de dados, o sistema monitora:

- **Disponibilidade**: Capacidade de estabelecer conexão.
- **Queries por Segundo (QPS)**: Volume de consultas executadas.
- **Falhas de Transação**: Contagem de rollbacks e erros de transação.
- **Conexões Abertas**: Número de conexões ativas no pool.
- **Uso de CPU**: Percentual de utilização do processador.
- **Uso de Memória**: Percentual de memória RAM utilizada.
- **Latência de I/O**: Tempo de resposta de operações de disco.
- **Tamanho do Banco**: Espaço ocupado em gigabytes.
- **Queries Lentas**: Contagem de consultas que excedem threshold de performance.

### DNS

Servidores DNS são monitorados através de:

- **Disponibilidade**: Capacidade de resolver nomes.
- **Tempo de Resolução**: Latência de resposta em milissegundos.
- **Queries por Segundo**: Volume de consultas DNS.
- **Resoluções Falhadas**: Contagem de queries que não puderam ser resolvidas.

### SMTP

Para servidores de e-mail, as métricas incluem:

- **Disponibilidade**: Status do serviço SMTP.
- **Taxa de Entrega**: Percentual de e-mails entregues com sucesso.
- **Tamanho da Fila**: Número de mensagens aguardando envio.
- **Latência de Envio**: Tempo médio para processar mensagens.
- **E-mails por Minuto**: Taxa de processamento de mensagens.
- **Rejeições**: Contagem de mensagens rejeitadas por servidores de destino.
- **Timeouts**: Número de tentativas de envio que excederam tempo limite.

---

## Níveis de Alerta

O sistema implementa uma classificação tripartite de status de serviços:

### Verde (OK)

Representa operação normal. Todas as métricas estão dentro dos parâmetros esperados e nenhuma regra de alerta foi violada. Este é o estado desejado para todos os serviços em produção.

### Amarelo (Atenção)

Indica degradação que requer observação mas não ação imediata. Alertas de severidade "atenção" são disparados quando métricas se aproximam de limites críticos ou quando anomalias não-críticas são detectadas. Notificações por e-mail são enviadas para manter operadores informados, mas não há expectativa de resposta urgente.

### Vermelho (Crítico)

Sinaliza serviço degradado ou indisponível que requer intervenção imediata. Alertas críticos são disparados quando serviços ficam offline, quando taxas de erro excedem limites aceitáveis, ou quando ataques de segurança são detectados. Notificações por e-mail são enviadas imediatamente com prioridade alta.

---

## Tecnologias Utilizadas

### Frontend

| Tecnologia | Versão | Propósito |
|------------|--------|-----------|
| React | 19.1.1 | Framework de interface do usuário |
| TypeScript | 5.9.3 | Tipagem estática e segurança de tipos |
| Tailwind CSS | 4.1.14 | Framework de estilização utilitária |
| shadcn/ui | - | Biblioteca de componentes acessíveis |
| tRPC | 11.6.0 | Cliente RPC com type-safety |
| Recharts | 2.15.2 | Biblioteca de visualização de dados |
| Wouter | 3.3.5 | Roteamento client-side |
| date-fns | 4.1.0 | Manipulação de datas e timestamps |

### Backend

| Tecnologia | Versão | Propósito |
|------------|--------|-----------|
| Node.js | 22.13.0 | Runtime JavaScript server-side |
| Express | 4.21.2 | Framework HTTP |
| tRPC | 11.6.0 | Servidor RPC type-safe |
| Drizzle ORM | 0.44.5 | Object-Relational Mapping |
| Zod | 4.1.12 | Validação de schemas |
| SuperJSON | 1.13.3 | Serialização de tipos complexos |

### Banco de Dados

| Tecnologia | Propósito |
|------------|-----------|
| MySQL/TiDB | Armazenamento relacional de métricas e configurações |
| Drizzle Kit | Gerenciamento de migrações de schema |

---

## Escalabilidade e Performance

### Estratégias de Otimização

O sistema foi projetado com as seguintes otimizações de performance:

**Índices Compostos**: Todas as tabelas que armazenam séries temporais possuem índices compostos em `(serviceId, timestamp)`, permitindo que consultas por período sejam executadas com complexidade logarítmica mesmo em tabelas com milhões de registros.

**Processamento Assíncrono**: Alertas e verificações de segurança são processados de forma não-bloqueante, permitindo que o endpoint de ingestão retorne rapidamente sem aguardar conclusão de todas as análises.

**Agregações Sob Demanda**: Estatísticas como uptime e latência média são calculadas em tempo de consulta utilizando funções agregadas do banco de dados, evitando necessidade de manutenção de tabelas de agregação pré-computadas.

**Limitação de Resultados**: Consultas de séries temporais são limitadas a 1000 pontos de dados, evitando transferência excessiva de dados para o frontend e garantindo renderização fluida de gráficos.

### Considerações de Escala

Para ambientes de alta volumetria, as seguintes estratégias podem ser implementadas:

- **Particionamento Temporal**: Tabela de métricas pode ser particionada por mês ou trimestre, permitindo que dados antigos sejam arquivados ou eliminados sem impacto em performance.
- **Agregação Pré-Computada**: Para dashboards que exibem estatísticas de longo prazo, jobs periódicos podem pré-calcular agregações diárias/semanais.
- **Cache de Consultas**: Implementação de camada de cache (Redis) para consultas frequentes de estatísticas.
- **Sharding por Serviço**: Em cenários com milhares de serviços, o banco pode ser particionado horizontalmente por hash do `serviceId`.

---

## Segurança

### Autenticação e Autorização

O sistema utiliza **Manus OAuth** para autenticação de usuários. Após login bem-sucedido, um cookie de sessão assinado com **JWT** é estabelecido, permitindo que requisições subsequentes sejam autenticadas sem necessidade de re-autenticação.

Todos os endpoints de consulta e gerenciamento são protegidos por `protectedProcedure`, que valida a presença e integridade do token de sessão antes de processar a requisição. Apenas o endpoint de ingestão de métricas (`metrics.ingest`) é público, permitindo que agentes de monitoramento externos enviem dados sem autenticação.

### Proteção de Dados

Senhas e credenciais sensíveis são armazenadas como variáveis de ambiente e nunca são expostas no código-fonte ou em logs. O sistema utiliza conexões HTTPS em produção, garantindo que dados em trânsito sejam criptografados.

Notificações por e-mail são enviadas através da API integrada da plataforma Manus, que gerencia credenciais SMTP de forma centralizada e segura.

### Auditoria

Todos os eventos de segurança são registrados na tabela `security_logs` com timestamp preciso, permitindo análise forense em caso de incidentes. Logs incluem endereço IP de origem quando aplicável, facilitando rastreamento de atividades suspeitas.

---

## Extensibilidade

A arquitetura modular do NetMonitor facilita adição de novos tipos de serviços e métricas:

1. **Novo Tipo de Serviço**: Adicionar enum no schema `services.type` e criar campos específicos na tabela `metrics`.
2. **Novas Métricas**: Adicionar colunas na tabela `metrics` e atualizar schema Zod de validação.
3. **Novas Regras de Alerta**: Sistema de alertas é genérico e suporta qualquer métrica numérica sem modificações.
4. **Novos Tipos de Verificação de Segurança**: Implementar função no módulo `securityMonitor.ts` e adicionar ao array de verificações paralelas.

---

## Conclusão

O NetMonitor implementa uma arquitetura robusta e escalável para monitoramento de serviços de rede, combinando ingestão de métricas em tempo real, sistema de alertas configurável, detecção automática de anomalias de segurança e interface de usuário intuitiva. A separação clara de responsabilidades entre camadas, o uso de tecnologias modernas e type-safe, e a atenção a performance e segurança garantem que a plataforma possa crescer e evoluir conforme as necessidades operacionais aumentam.
