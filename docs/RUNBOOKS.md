# Runbooks de Operação - NetMonitor

**Autor:** Manus AI  
**Data:** 01 de Dezembro de 2025  
**Versão:** 1.0

---

## Introdução

Este documento contém procedimentos operacionais padronizados (runbooks) para administração e manutenção da plataforma NetMonitor. Cada runbook descreve passo a passo como executar tarefas comuns de operação, garantindo consistência e reduzindo tempo de resposta em situações críticas.

---

## Runbook 1: Adicionar Novo Serviço ao Monitoramento

### Objetivo

Cadastrar um novo serviço na plataforma para iniciar coleta de métricas e monitoramento de saúde.

### Pré-requisitos

- Acesso autenticado à plataforma NetMonitor
- Informações do serviço: nome, tipo, host, porta (opcional)

### Procedimento

1. Acesse a plataforma NetMonitor através do navegador web.

2. Faça login utilizando suas credenciais Manus OAuth.

3. No menu lateral, clique em **"Serviços"**.

4. Clique no botão **"Adicionar Serviço"** no canto superior direito.

5. Preencha o formulário com as seguintes informações:
   - **Nome do Serviço**: Identificador descritivo (ex: "Servidor Web Principal")
   - **Tipo de Serviço**: Selecione entre Web Server, Banco de Dados, DNS ou SMTP
   - **Host**: Endereço IP ou nome de domínio (ex: "192.168.1.100" ou "api.exemplo.com")
   - **Porta**: Número da porta (opcional, ex: 80, 443, 3306, 53, 25)
   - **Descrição**: Informações adicionais sobre o serviço (opcional)
   - **Habilitar monitoramento**: Marque esta opção para iniciar coleta imediata

6. Clique em **"Criar Serviço"**.

7. Verifique que o serviço aparece na lista de serviços cadastrados.

8. Configure o agente de monitoramento externo para enviar métricas para o endpoint:
   ```
   POST https://[seu-dominio]/api/trpc/metrics.ingest
   ```

### Validação

- O serviço deve aparecer no dashboard consolidado
- Após envio da primeira métrica, o card do serviço deve exibir status atualizado
- Verificar que não há erros nos logs do servidor

### Rollback

Se necessário remover o serviço:

1. Acesse **Serviços** no menu lateral
2. Localize o serviço na lista
3. Clique no ícone de lixeira
4. Confirme a exclusão

**Atenção**: A exclusão de um serviço remove permanentemente todo o histórico de métricas associado.

---

## Runbook 2: Configurar Regra de Alerta

### Objetivo

Criar uma regra de alerta para monitorar automaticamente condições específicas de um serviço.

### Pré-requisitos

- Serviço já cadastrado na plataforma
- Conhecimento dos thresholds apropriados para a métrica desejada

### Procedimento

1. Acesse a plataforma NetMonitor.

2. No dashboard consolidado, clique no card do serviço desejado para acessar a página de detalhes.

3. Navegue até a aba **"Alertas"**.

4. Clique em **"Adicionar Regra de Alerta"** (se disponível na interface, caso contrário, utilize a API diretamente).

5. Configure a regra com os seguintes parâmetros:
   - **Nome da Regra**: Descrição clara (ex: "Latência Alta - Servidor Web")
   - **Tipo de Métrica**: Selecione a métrica a monitorar (latência, errorRate, available, etc.)
   - **Operador**: Escolha a condição (maior que, menor que, igual a, etc.)
   - **Threshold**: Valor numérico que dispara o alerta
   - **Severidade**: "Atenção" (amarelo) ou "Crítico" (vermelho)
   - **Notificação por E-mail**: Marque para receber e-mails quando o alerta disparar

6. Clique em **"Criar Regra"**.

### Exemplo de Configuração

Para alertar quando latência exceder 500ms:

- **Nome**: "Latência Crítica"
- **Tipo de Métrica**: `latency`
- **Operador**: `gt` (maior que)
- **Threshold**: `500`
- **Severidade**: `critical`
- **Notificação por E-mail**: `true`

### Validação

- A regra deve aparecer na lista de regras ativas do serviço
- Quando uma métrica violar a regra, um alerta deve ser criado automaticamente
- Se notificações estão habilitadas, um e-mail deve ser enviado

### Ajustes

Para modificar uma regra existente:

1. Localize a regra na lista
2. Clique em **"Editar"**
3. Atualize os parâmetros desejados
4. Salve as alterações

---

## Runbook 3: Investigar Alerta Crítico

### Objetivo

Responder rapidamente a um alerta crítico, identificar a causa raiz e tomar ações corretivas.

### Pré-requisitos

- Notificação de alerta recebida por e-mail ou visualizada no dashboard

### Procedimento

1. **Reconhecimento Inicial**
   - Acesse a plataforma NetMonitor
   - Navegue até **"Alertas"** no menu lateral
   - Identifique o alerta crítico na lista de alertas ativos

2. **Análise Contextual**
   - Clique no badge do serviço associado ao alerta para acessar a página de detalhes
   - Observe o gráfico de métricas recentes para identificar quando o problema começou
   - Verifique se há múltiplos alertas simultâneos (pode indicar problema sistêmico)

3. **Verificação de Disponibilidade**
   - Se o alerta indica indisponibilidade, tente acessar o serviço manualmente
   - Verifique logs do servidor/aplicação para mensagens de erro
   - Confirme conectividade de rede (ping, traceroute)

4. **Análise de Métricas**
   - Para alertas de latência: Verifique gráficos de CPU, memória e I/O do servidor
   - Para alertas de taxa de erro: Analise logs de aplicação para stack traces
   - Para alertas de tráfego: Verifique se há pico legítimo ou possível ataque

5. **Correlação com Segurança**
   - Acesse **"Segurança"** no menu lateral
   - Verifique se há eventos de segurança correlacionados (DDoS, brute force, anomalias)
   - Se houver, considere medidas defensivas (bloqueio de IPs, rate limiting)

6. **Ação Corretiva**
   - Execute procedimentos específicos do playbook de incidentes (ver documento PLAYBOOKS.md)
   - Documente ações tomadas em sistema de tickets ou wiki interno
   - Monitore métricas para confirmar que problema foi resolvido

7. **Resolução do Alerta**
   - Após confirmar normalização do serviço, clique em **"Resolver"** no alerta
   - Adicione notas sobre a causa raiz e ações tomadas (se interface suportar)

### Validação

- Alerta deve ser marcado como resolvido
- Métricas do serviço devem retornar a níveis normais
- Não devem haver novos alertas disparados para a mesma condição

### Escalação

Se o problema não puder ser resolvido em 15 minutos:

1. Notifique equipe de plantão via canal de comunicação estabelecido
2. Considere ativar plano de contingência (failover, escalonamento de recursos)
3. Documente timeline do incidente para análise post-mortem

---

## Runbook 4: Reconhecer Evento de Segurança

### Objetivo

Processar e reconhecer eventos de segurança detectados automaticamente pelo sistema.

### Pré-requisitos

- Evento de segurança registrado na plataforma

### Procedimento

1. Acesse **"Segurança"** no menu lateral.

2. Revise a lista de eventos não reconhecidos (badge laranja indica quantidade).

3. Para cada evento:
   - Leia a descrição completa
   - Verifique severidade (Info, Aviso, Crítico)
   - Analise metadados clicando em **"Ver metadados"**

4. **Para Anomalias de Tráfego**:
   - Verifique se há justificativa legítima (campanha de marketing, evento planejado)
   - Se legítimo, reconheça o evento
   - Se suspeito, investigue logs de acesso e considere medidas defensivas

5. **Para Detecções de DDoS**:
   - Confirme se tráfego é malicioso analisando padrões de IP de origem
   - Ative proteção DDoS no firewall/CDN se disponível
   - Considere bloqueio temporário de ranges de IP suspeitos
   - Reconheça o evento após tomar medidas

6. **Para Falhas de Autenticação**:
   - Verifique se é tentativa legítima de usuário que esqueceu senha
   - Para brute force detectado, confirme bloqueio de IP no firewall
   - Notifique usuário afetado se houver comprometimento de conta
   - Reconheça o evento após investigação

7. **Para Alterações de Configuração**:
   - Confirme que mudança foi autorizada e documentada
   - Verifique se não houve impacto negativo em métricas
   - Reconheça o evento

8. Clique em **"Reconhecer"** no evento após análise.

### Validação

- Evento deve ser marcado como reconhecido
- Badge de eventos não reconhecidos deve decrementar
- Timestamp de reconhecimento e usuário devem ser registrados

### Documentação

Mantenha log de eventos de segurança significativos em sistema de auditoria corporativo, incluindo:

- Tipo de evento
- Data/hora de detecção
- Ações tomadas
- Resultado da investigação

---

## Runbook 5: Exportar Relatório de Métricas

### Objetivo

Gerar relatório de desempenho de serviços para análise ou apresentação.

### Pré-requisitos

- Acesso à plataforma NetMonitor
- Conhecimento do período desejado para análise

### Procedimento

1. Acesse a página de detalhes do serviço desejado.

2. Selecione o intervalo temporal usando os botões **24h**, **7d** ou **30d**.

3. **Captura de Tela dos Gráficos**:
   - Utilize ferramenta de captura de tela do sistema operacional
   - Capture cada gráfico relevante (latência, disponibilidade, taxa de erro, etc.)
   - Salve as imagens com nomes descritivos

4. **Extração de Estatísticas**:
   - Anote os valores exibidos nos cards de resumo:
     - Disponibilidade (%)
     - Latência média e máxima (ms)
     - Taxa de erro média (%)
     - Total de verificações

5. **Compilação do Relatório**:
   - Crie documento em formato Markdown, Word ou Google Docs
   - Inclua:
     - Nome do serviço e período analisado
     - Estatísticas agregadas
     - Gráficos capturados
     - Análise de tendências
     - Incidentes significativos (alertas disparados)
     - Recomendações de melhoria

### Exemplo de Estrutura de Relatório

```markdown
# Relatório de Desempenho - Servidor Web Principal
**Período**: 01/11/2025 a 30/11/2025

## Resumo Executivo
- Disponibilidade: 99.87%
- Latência Média: 145ms
- Taxa de Erro: 0.23%

## Análise Detalhada
[Inserir gráficos e análise]

## Incidentes
- 15/11: Indisponibilidade de 12 minutos (causa: manutenção planejada)
- 22/11: Pico de latência (causa: atualização de banco de dados)

## Recomendações
- Implementar cache para reduzir latência
- Aumentar capacidade de processamento para suportar picos
```

### Validação

- Relatório deve conter todas as informações relevantes
- Gráficos devem ser legíveis e contextualizados
- Análise deve ser objetiva e baseada em dados

---

## Runbook 6: Backup e Restauração de Configurações

### Objetivo

Realizar backup das configurações de serviços e regras de alerta para recuperação em caso de falha.

### Pré-requisitos

- Acesso ao banco de dados MySQL/TiDB
- Permissões de leitura/escrita no banco

### Procedimento de Backup

1. **Conectar ao Banco de Dados**:
   ```bash
   mysql -h [host] -u [usuario] -p [nome_banco]
   ```

2. **Exportar Tabelas de Configuração**:
   ```bash
   mysqldump -h [host] -u [usuario] -p [nome_banco] \
     services alert_rules vulnerabilities > backup_config_$(date +%Y%m%d).sql
   ```

3. **Verificar Arquivo de Backup**:
   ```bash
   ls -lh backup_config_*.sql
   ```

4. **Armazenar em Local Seguro**:
   - Copie o arquivo para storage externo (S3, Google Drive, etc.)
   - Mantenha múltiplas versões (retenção de 30 dias recomendada)

### Procedimento de Restauração

1. **Conectar ao Banco de Dados**:
   ```bash
   mysql -h [host] -u [usuario] -p [nome_banco]
   ```

2. **Restaurar Tabelas**:
   ```bash
   mysql -h [host] -u [usuario] -p [nome_banco] < backup_config_20251201.sql
   ```

3. **Verificar Integridade**:
   ```sql
   SELECT COUNT(*) FROM services;
   SELECT COUNT(*) FROM alert_rules;
   SELECT COUNT(*) FROM vulnerabilities;
   ```

4. **Reiniciar Servidor de Aplicação**:
   ```bash
   pnpm run start
   ```

### Validação

- Serviços devem aparecer corretamente no dashboard
- Regras de alerta devem estar ativas
- Não devem haver erros nos logs de aplicação

### Frequência Recomendada

- **Backups Automáticos**: Diários às 02:00 AM
- **Backups Manuais**: Antes de alterações significativas de configuração

---

## Runbook 7: Atualização da Plataforma

### Objetivo

Atualizar a plataforma NetMonitor para nova versão com segurança e mínima interrupção.

### Pré-requisitos

- Acesso SSH ao servidor
- Backup recente do banco de dados
- Janela de manutenção agendada

### Procedimento

1. **Preparação**:
   ```bash
   # Realizar backup completo
   mysqldump -h [host] -u [usuario] -p [nome_banco] > backup_pre_update_$(date +%Y%m%d).sql
   
   # Criar checkpoint do código atual
   cd /home/ubuntu/network-monitor
   git tag -a v$(date +%Y%m%d) -m "Pre-update checkpoint"
   ```

2. **Obter Nova Versão**:
   ```bash
   # Se usando Git
   git pull origin main
   
   # Ou baixar pacote de atualização
   wget https://releases.netmonitor.com/latest.tar.gz
   tar -xzf latest.tar.gz
   ```

3. **Instalar Dependências**:
   ```bash
   pnpm install
   ```

4. **Executar Migrações de Banco**:
   ```bash
   pnpm db:push
   ```

5. **Executar Testes**:
   ```bash
   pnpm test
   ```

6. **Build de Produção**:
   ```bash
   pnpm build
   ```

7. **Reiniciar Serviço**:
   ```bash
   pm2 restart network-monitor
   # Ou
   systemctl restart network-monitor
   ```

8. **Verificação Pós-Atualização**:
   - Acesse a plataforma via navegador
   - Verifique que dashboard carrega corretamente
   - Teste criação de novo serviço
   - Confirme que alertas continuam funcionando
   - Verifique logs para erros

### Rollback

Se a atualização falhar:

1. **Restaurar Código Anterior**:
   ```bash
   git checkout v[data_anterior]
   pnpm install
   pnpm build
   ```

2. **Restaurar Banco de Dados**:
   ```bash
   mysql -h [host] -u [usuario] -p [nome_banco] < backup_pre_update_[data].sql
   ```

3. **Reiniciar Serviço**:
   ```bash
   pm2 restart network-monitor
   ```

### Validação

- Plataforma deve estar acessível
- Todas as funcionalidades devem operar normalmente
- Logs não devem conter erros críticos
- Métricas continuam sendo ingeridas

---

## Runbook 8: Monitoramento de Performance do Sistema

### Objetivo

Verificar saúde e performance da própria plataforma NetMonitor.

### Pré-requisitos

- Acesso SSH ao servidor
- Ferramentas de monitoramento instaladas (htop, iostat, netstat)

### Procedimento

1. **Verificar Uso de CPU**:
   ```bash
   top -b -n 1 | head -20
   ```
   - Uso normal: < 70%
   - Alerta se: > 85%

2. **Verificar Uso de Memória**:
   ```bash
   free -h
   ```
   - Uso normal: < 80%
   - Alerta se: > 90%

3. **Verificar Espaço em Disco**:
   ```bash
   df -h
   ```
   - Uso normal: < 75%
   - Alerta se: > 85%

4. **Verificar Conexões de Banco de Dados**:
   ```bash
   mysql -h [host] -u [usuario] -p -e "SHOW PROCESSLIST;"
   ```
   - Conexões normais: < 50
   - Alerta se: > 100

5. **Verificar Logs de Aplicação**:
   ```bash
   tail -100 /var/log/network-monitor/app.log | grep ERROR
   ```

6. **Verificar Latência de Resposta**:
   ```bash
   curl -w "@curl-format.txt" -o /dev/null -s https://[seu-dominio]/api/trpc/services.list
   ```

7. **Verificar Tamanho do Banco de Dados**:
   ```sql
   SELECT 
     table_name,
     ROUND(((data_length + index_length) / 1024 / 1024), 2) AS "Size (MB)"
   FROM information_schema.TABLES
   WHERE table_schema = "[nome_banco]"
   ORDER BY (data_length + index_length) DESC;
   ```

### Ações Corretivas

**Se CPU alta**:
- Identificar processo consumindo recursos: `ps aux --sort=-%cpu | head -10`
- Considerar escalonamento vertical (mais CPUs)

**Se memória alta**:
- Reiniciar aplicação para liberar memória
- Verificar vazamentos de memória nos logs
- Considerar escalonamento vertical (mais RAM)

**Se disco cheio**:
- Arquivar métricas antigas
- Implementar rotação de logs
- Expandir volume de armazenamento

**Se muitas conexões de banco**:
- Verificar pool de conexões na aplicação
- Identificar queries lentas: `SHOW FULL PROCESSLIST;`
- Otimizar queries problemáticas

### Frequência Recomendada

- **Verificação Manual**: Semanal
- **Monitoramento Automatizado**: Contínuo (implementar alertas de infraestrutura)

---

## Conclusão

Estes runbooks fornecem procedimentos padronizados para operação eficiente da plataforma NetMonitor. Recomenda-se que todos os operadores se familiarizem com estes procedimentos e os executem em ambiente de teste antes de aplicar em produção. Mantenha este documento atualizado conforme novos procedimentos são desenvolvidos ou processos existentes são otimizados.
