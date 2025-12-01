# Playbooks de Resposta a Incidentes - NetMonitor

**Autor:** Manus AI  
**Data:** 01 de Dezembro de 2025  
**Versão:** 1.0

---

## Introdução

Este documento contém playbooks de resposta a incidentes específicos detectados pela plataforma NetMonitor. Cada playbook fornece um guia estruturado de ações a serem tomadas quando determinado tipo de incidente ocorre, com foco em minimizar tempo de resolução e impacto ao negócio.

---

## Playbook 1: Serviço Web Indisponível

### Cenário

Alerta crítico disparado indicando que servidor web está indisponível (status DOWN).

### Severidade

**Crítica** - Impacto direto em usuários finais

### Tempo Alvo de Resposta

- **Reconhecimento**: 5 minutos
- **Resolução**: 15 minutos

### Sintomas

- Dashboard exibe status vermelho para o serviço
- Métrica `available` = false
- Possível aumento de taxa de erro 5xx
- Usuários reportam impossibilidade de acessar aplicação

### Investigação Inicial

1. **Verificar Acessibilidade Externa**:
   ```bash
   curl -I https://[host-do-servico]
   ```
   - Se responder: Problema pode ser no agente de monitoramento
   - Se não responder: Confirma indisponibilidade

2. **Verificar Status do Processo**:
   ```bash
   systemctl status [nome-do-servico]
   # ou
   pm2 status
   ```

3. **Verificar Logs de Erro**:
   ```bash
   tail -100 /var/log/[servico]/error.log
   journalctl -u [nome-do-servico] -n 100
   ```

4. **Verificar Recursos do Sistema**:
   ```bash
   top -b -n 1
   df -h
   free -h
   ```

### Causas Comuns e Resoluções

#### Causa 1: Processo Parado

**Sintomas**: `systemctl status` mostra "inactive" ou "failed"

**Resolução**:
```bash
# Reiniciar serviço
systemctl restart [nome-do-servico]

# Verificar se iniciou corretamente
systemctl status [nome-do-servico]

# Verificar logs de inicialização
journalctl -u [nome-do-servico] -f
```

**Validação**: Serviço deve responder a requisições HTTP

#### Causa 2: Disco Cheio

**Sintomas**: `df -h` mostra partição com 100% de uso

**Resolução**:
```bash
# Identificar arquivos grandes
du -h /var/log | sort -rh | head -20

# Limpar logs antigos
find /var/log -name "*.log" -mtime +30 -delete

# Rotacionar logs
logrotate -f /etc/logrotate.conf

# Reiniciar serviço
systemctl restart [nome-do-servico]
```

**Validação**: Partição deve ter pelo menos 20% de espaço livre

#### Causa 3: Memória Esgotada (OOM Killer)

**Sintomas**: Logs do sistema mostram "Out of memory: Kill process"

**Resolução**:
```bash
# Verificar logs do kernel
dmesg | grep -i "out of memory"

# Reiniciar serviço
systemctl restart [nome-do-servico]

# Monitorar uso de memória
watch -n 1 free -h
```

**Ação Preventiva**: Configurar swap ou aumentar RAM do servidor

#### Causa 4: Porta Já em Uso

**Sintomas**: Logs mostram "Address already in use"

**Resolução**:
```bash
# Identificar processo usando a porta
lsof -i :[porta]

# Matar processo conflitante
kill -9 [PID]

# Reiniciar serviço
systemctl restart [nome-do-servico]
```

#### Causa 5: Falha de Dependência (Banco de Dados)

**Sintomas**: Logs mostram erros de conexão com banco de dados

**Resolução**:
```bash
# Verificar status do banco
systemctl status mysql
# ou
systemctl status postgresql

# Se banco estiver parado, reiniciar
systemctl restart mysql

# Testar conectividade
mysql -h [host] -u [usuario] -p -e "SELECT 1;"

# Reiniciar aplicação
systemctl restart [nome-do-servico]
```

### Escalação

Se o problema não for resolvido em 15 minutos:

1. Ativar plano de contingência (servidor de backup, página de manutenção)
2. Notificar equipe de engenharia sênior
3. Considerar rollback para versão anterior se problema começou após deploy

### Documentação Pós-Incidente

Após resolução, documentar:

- Horário de início e fim do incidente
- Causa raiz identificada
- Ações tomadas
- Impacto estimado (usuários afetados, tempo de indisponibilidade)
- Ações preventivas recomendadas

---

## Playbook 2: Latência Elevada

### Cenário

Alerta de atenção ou crítico indicando que latência do serviço excede thresholds aceitáveis.

### Severidade

**Alta** - Degrada experiência do usuário

### Tempo Alvo de Resposta

- **Reconhecimento**: 10 minutos
- **Resolução**: 30 minutos

### Sintomas

- Latência média > 500ms (ou threshold configurado)
- Usuários reportam lentidão
- Possível aumento de timeouts

### Investigação Inicial

1. **Verificar Gráfico de Latência no NetMonitor**:
   - Identificar quando o problema começou
   - Verificar se é pico isolado ou tendência crescente

2. **Verificar Carga do Servidor**:
   ```bash
   uptime  # Load average
   top -b -n 1 | head -20
   ```

3. **Verificar Uso de CPU por Processo**:
   ```bash
   ps aux --sort=-%cpu | head -10
   ```

4. **Verificar I/O de Disco**:
   ```bash
   iostat -x 1 5
   ```

5. **Verificar Latência de Rede**:
   ```bash
   ping -c 10 [host-do-servico]
   traceroute [host-do-servico]
   ```

### Causas Comuns e Resoluções

#### Causa 1: CPU Saturada

**Sintomas**: Load average > número de CPUs, top mostra processos com 100% CPU

**Resolução Imediata**:
```bash
# Identificar processo problemático
top -b -n 1 | head -20

# Se for processo legítimo com pico temporário, aguardar
# Se for processo anômalo, investigar e considerar matar

# Escalar verticalmente (adicionar CPUs) se problema persistir
```

**Resolução de Longo Prazo**:
- Otimizar código da aplicação
- Implementar cache
- Distribuir carga (load balancer)

#### Causa 2: Queries de Banco de Dados Lentas

**Sintomas**: Logs mostram queries demoradas, gráfico de latência de I/O elevado

**Resolução**:
```bash
# Conectar ao banco
mysql -h [host] -u [usuario] -p

# Identificar queries lentas
SHOW FULL PROCESSLIST;

# Analisar queries problemáticas
EXPLAIN [query-lenta];

# Matar queries travadas (com cautela)
KILL [query_id];
```

**Ação Preventiva**:
- Adicionar índices apropriados
- Otimizar queries
- Implementar cache de resultados

#### Causa 3: Memória Insuficiente (Swapping)

**Sintomas**: `free -h` mostra swap sendo usado, `iostat` mostra I/O alto

**Resolução**:
```bash
# Verificar uso de memória
free -h

# Identificar processos consumindo memória
ps aux --sort=-%mem | head -10

# Limpar cache de sistema (temporário)
sync; echo 3 > /proc/sys/vm/drop_caches

# Reiniciar serviços não-críticos para liberar memória
```

**Ação Preventiva**: Aumentar RAM do servidor

#### Causa 4: Pico de Tráfego Legítimo

**Sintomas**: NetMonitor mostra aumento significativo em requests por segundo

**Resolução**:
```bash
# Verificar se há evento planejado (campanha, promoção)
# Escalar horizontalmente (adicionar servidores)

# Ativar auto-scaling se disponível
# Implementar rate limiting se necessário
```

#### Causa 5: Ataque DDoS

**Sintomas**: Tráfego anormalmente alto, muitos IPs distintos, NetMonitor disparou alerta de DDoS

**Resolução**: Ver Playbook 5 (Ataque DDoS)

### Validação

- Latência deve retornar a níveis normais (< 200ms)
- Load average deve estar abaixo do número de CPUs
- Não deve haver swap sendo utilizado

---

## Playbook 3: Taxa de Erro Elevada

### Cenário

Alerta indicando que percentual de requisições com erro (4xx/5xx) excede threshold aceitável.

### Severidade

**Alta a Crítica** - Indica falhas afetando usuários

### Tempo Alvo de Resposta

- **Reconhecimento**: 5 minutos
- **Resolução**: 20 minutos

### Sintomas

- Taxa de erro > 5% (ou threshold configurado)
- Aumento de códigos 4xx (erros de cliente) ou 5xx (erros de servidor)
- Usuários reportam mensagens de erro

### Investigação Inicial

1. **Verificar Tipo de Erro Predominante**:
   ```bash
   # Analisar logs de acesso
   tail -1000 /var/log/nginx/access.log | awk '{print $9}' | sort | uniq -c | sort -rn
   ```

2. **Verificar Logs de Erro da Aplicação**:
   ```bash
   tail -100 /var/log/[servico]/error.log
   ```

3. **Verificar Disponibilidade de Dependências**:
   ```bash
   # Testar banco de dados
   mysql -h [host] -u [usuario] -p -e "SELECT 1;"
   
   # Testar APIs externas
   curl -I https://[api-externa]
   ```

### Causas Comuns e Resoluções

#### Causa 1: Erros 500 - Falha de Aplicação

**Sintomas**: Predominância de códigos 500, 502, 503

**Resolução**:
```bash
# Verificar stack traces nos logs
grep -A 20 "Exception" /var/log/[servico]/error.log

# Se erro conhecido, aplicar correção
# Se erro novo, coletar informações e escalar para desenvolvimento

# Considerar rollback se problema começou após deploy
git log --oneline -10
git checkout [commit-anterior]
systemctl restart [servico]
```

#### Causa 2: Erros 502/503 - Gateway/Serviço Indisponível

**Sintomas**: Nginx/Load Balancer retorna 502 ou 503

**Resolução**:
```bash
# Verificar se backend está respondendo
curl http://localhost:[porta-backend]

# Verificar configuração do proxy
nginx -t

# Reiniciar proxy se necessário
systemctl restart nginx

# Verificar se todos os backends estão saudáveis
```

#### Causa 3: Erros 404 - Recursos Não Encontrados

**Sintomas**: Aumento súbito de 404s

**Resolução**:
```bash
# Identificar URLs problemáticas
grep " 404 " /var/log/nginx/access.log | awk '{print $7}' | sort | uniq -c | sort -rn

# Verificar se houve mudança de rotas após deploy
# Implementar redirects se necessário
# Corrigir links quebrados em frontend
```

#### Causa 4: Erros 401/403 - Problemas de Autenticação

**Sintomas**: Usuários não conseguem fazer login, aumento de 401/403

**Resolução**:
```bash
# Verificar serviço de autenticação
systemctl status [auth-service]

# Verificar tokens/sessões
# Verificar integração com OAuth provider

# Limpar cache de autenticação se necessário
redis-cli FLUSHDB
```

#### Causa 5: Erros 429 - Rate Limiting

**Sintomas**: Códigos 429 "Too Many Requests"

**Resolução**:
```bash
# Verificar configuração de rate limiting
cat /etc/nginx/conf.d/rate-limit.conf

# Ajustar limites se tráfego legítimo
# Identificar IPs abusivos
grep " 429 " /var/log/nginx/access.log | awk '{print $1}' | sort | uniq -c | sort -rn

# Bloquear IPs maliciosos se necessário
```

### Validação

- Taxa de erro deve retornar a < 1%
- Logs não devem mostrar novos erros
- Usuários devem conseguir utilizar aplicação normalmente

---

## Playbook 4: Banco de Dados com Performance Degradada

### Cenário

Métricas de banco de dados indicam problemas de performance: queries lentas, alto uso de CPU/memória, conexões saturadas.

### Severidade

**Alta** - Impacta todos os serviços dependentes

### Tempo Alvo de Resposta

- **Reconhecimento**: 10 minutos
- **Resolução**: 30 minutos

### Sintomas

- Slow queries > threshold configurado
- CPU/Memória > 80%
- Conexões abertas próximas do limite
- Latência de I/O elevada

### Investigação Inicial

1. **Verificar Métricas no NetMonitor**:
   - CPU e memória do banco
   - Número de conexões abertas
   - Queries por segundo

2. **Conectar ao Banco e Verificar Processos**:
   ```sql
   SHOW FULL PROCESSLIST;
   ```

3. **Verificar Queries Lentas**:
   ```bash
   tail -100 /var/log/mysql/slow-query.log
   ```

4. **Verificar Uso de Recursos**:
   ```bash
   top -b -n 1
   iostat -x 1 5
   ```

### Causas Comuns e Resoluções

#### Causa 1: Query Mal Otimizada

**Sintomas**: Uma ou poucas queries aparecem repetidamente em slow query log

**Resolução**:
```sql
-- Analisar query problemática
EXPLAIN [query];

-- Verificar índices existentes
SHOW INDEX FROM [tabela];

-- Adicionar índice se necessário
CREATE INDEX idx_[campo] ON [tabela]([campo]);

-- Matar query se estiver travada
KILL [query_id];
```

#### Causa 2: Tabela Sem Índice

**Sintomas**: Full table scans em tabelas grandes

**Resolução**:
```sql
-- Identificar tabelas sem índices apropriados
SELECT * FROM information_schema.TABLES 
WHERE TABLE_SCHEMA = '[database]' 
ORDER BY DATA_LENGTH DESC;

-- Adicionar índices nas colunas de filtro/join
CREATE INDEX idx_[campo] ON [tabela]([campo]);

-- Otimizar tabela após adicionar índice
OPTIMIZE TABLE [tabela];
```

#### Causa 3: Conexões Não Fechadas (Connection Leak)

**Sintomas**: Número de conexões cresce continuamente

**Resolução**:
```sql
-- Verificar conexões por host
SELECT host, COUNT(*) 
FROM information_schema.PROCESSLIST 
GROUP BY host 
ORDER BY COUNT(*) DESC;

-- Matar conexões idle antigas
SELECT CONCAT('KILL ', id, ';') 
FROM information_schema.PROCESSLIST 
WHERE TIME > 300 AND COMMAND = 'Sleep';

-- Executar os comandos KILL gerados
```

**Ação Preventiva**: Corrigir código da aplicação para fechar conexões

#### Causa 4: Falta de Memória para Cache

**Sintomas**: Alto I/O de disco, cache hit ratio baixo

**Resolução**:
```sql
-- Verificar configuração de buffer pool
SHOW VARIABLES LIKE 'innodb_buffer_pool_size';

-- Verificar uso atual
SHOW STATUS LIKE 'Innodb_buffer_pool%';
```

**Ação Preventiva**: Aumentar `innodb_buffer_pool_size` (requer reinício)

#### Causa 5: Bloqueios (Locks)

**Sintomas**: Queries aguardando locks, deadlocks nos logs

**Resolução**:
```sql
-- Verificar locks ativos
SHOW ENGINE INNODB STATUS\G

-- Identificar transações bloqueadas
SELECT * FROM information_schema.INNODB_LOCKS;

-- Matar transação causando bloqueio (com cautela)
KILL [blocking_trx_id];
```

### Validação

- Slow queries devem diminuir significativamente
- CPU e memória devem retornar a níveis normais
- Conexões devem estar abaixo de 70% do limite

---

## Playbook 5: Ataque DDoS Detectado

### Cenário

NetMonitor detectou possível ataque DDoS baseado em volume anormal de tráfego.

### Severidade

**Crítica** - Pode derrubar serviços completamente

### Tempo Alvo de Resposta

- **Reconhecimento**: Imediato (alerta automático)
- **Mitigação**: 10 minutos

### Sintomas

- Requests/Queries por segundo > 10x o normal
- Latência elevada ou serviço indisponível
- Tráfego de múltiplos IPs ou padrão suspeito
- Alerta de segurança "ddos_detection" no NetMonitor

### Investigação Inicial

1. **Verificar Padrão de Tráfego**:
   ```bash
   # Analisar IPs de origem
   tail -10000 /var/log/nginx/access.log | awk '{print $1}' | sort | uniq -c | sort -rn | head -20
   
   # Verificar User-Agents
   tail -10000 /var/log/nginx/access.log | awk -F'"' '{print $6}' | sort | uniq -c | sort -rn
   ```

2. **Verificar Recursos do Servidor**:
   ```bash
   uptime
   netstat -an | grep ESTABLISHED | wc -l
   ```

3. **Verificar Largura de Banda**:
   ```bash
   iftop -i eth0
   ```

### Ações de Mitigação

#### Nível 1: Rate Limiting Básico

```nginx
# Adicionar em /etc/nginx/conf.d/rate-limit.conf
limit_req_zone $binary_remote_addr zone=ddos:10m rate=10r/s;

server {
    location / {
        limit_req zone=ddos burst=20 nodelay;
        ...
    }
}
```

```bash
nginx -t
systemctl reload nginx
```

#### Nível 2: Bloqueio de IPs Suspeitos

```bash
# Identificar IPs com mais de 1000 requisições
tail -10000 /var/log/nginx/access.log | awk '{print $1}' | sort | uniq -c | sort -rn | awk '$1 > 1000 {print $2}' > /tmp/block-ips.txt

# Bloquear via firewall
while read ip; do
    iptables -A INPUT -s $ip -j DROP
done < /tmp/block-ips.txt

# Salvar regras
iptables-save > /etc/iptables/rules.v4
```

#### Nível 3: Ativar Proteção CDN/WAF

Se utilizando Cloudflare, AWS CloudFront, ou similar:

1. Acessar painel do provedor
2. Ativar modo "Under Attack" ou "DDoS Protection"
3. Configurar challenge para requisições suspeitas
4. Habilitar rate limiting no edge

#### Nível 4: Bloqueio Geográfico

Se ataque vem de regiões específicas:

```nginx
# Adicionar em /etc/nginx/nginx.conf
geo $block_country {
    default 0;
    CN 1;  # China
    RU 1;  # Rússia
    # Adicionar países conforme necessário
}

server {
    if ($block_country) {
        return 403;
    }
    ...
}
```

#### Nível 5: Escalonamento de Recursos

```bash
# Se usando auto-scaling, aumentar limites temporariamente
# Se manual, provisionar servidores adicionais

# Distribuir carga entre múltiplos backends
```

### Análise Pós-Ataque

Após mitigação, analisar:

1. **Origem do Ataque**:
   ```bash
   # Gerar relatório de IPs
   zcat /var/log/nginx/access.log*.gz | awk '{print $1}' | sort | uniq -c | sort -rn > /tmp/attack-ips.txt
   
   # Verificar geolocalização dos IPs
   ```

2. **Padrão de Ataque**:
   - Volumétrico (alto volume de requisições simples)
   - Aplicação (requisições complexas para esgotar recursos)
   - Protocolo (exploração de vulnerabilidades de protocolo)

3. **Vetores de Ataque**:
   - URLs específicas visadas
   - Métodos HTTP utilizados
   - Presença de payloads maliciosos

### Documentação

Criar relatório de incidente incluindo:

- Horário de início e fim
- Volume de tráfego (pico de RPS)
- IPs de origem (top 20)
- Ações de mitigação tomadas
- Impacto estimado (downtime, usuários afetados)
- Recomendações preventivas

### Prevenção Futura

- Implementar WAF (Web Application Firewall)
- Configurar CDN com proteção DDoS
- Estabelecer baselines de tráfego normal
- Implementar CAPTCHA em endpoints críticos
- Configurar auto-scaling agressivo

---

## Playbook 6: Falhas de Autenticação em Massa (Brute Force)

### Cenário

NetMonitor detectou múltiplas tentativas de autenticação falhadas do mesmo IP, indicando possível ataque de brute force.

### Severidade

**Alta** - Risco de comprometimento de contas

### Tempo Alvo de Resposta

- **Reconhecimento**: 15 minutos
- **Mitigação**: 30 minutos

### Sintomas

- Alerta de segurança "auth_failure" com descrição de brute force
- Múltiplas tentativas de login falhadas do mesmo IP
- Possível comprometimento de contas fracas

### Investigação Inicial

1. **Verificar Evento de Segurança no NetMonitor**:
   - Acessar página de Segurança
   - Revisar detalhes do evento (IP, número de tentativas, período)

2. **Analisar Logs de Autenticação**:
   ```bash
   grep "authentication failed" /var/log/auth.log | tail -100
   grep "Failed password" /var/log/auth.log | awk '{print $11}' | sort | uniq -c | sort -rn
   ```

3. **Identificar Contas Visadas**:
   ```bash
   grep "Failed password" /var/log/auth.log | awk '{print $9}' | sort | uniq -c | sort -rn
   ```

### Ações de Mitigação

#### Ação 1: Bloqueio Imediato de IP

```bash
# Bloquear IP atacante via firewall
iptables -A INPUT -s [IP-ATACANTE] -j DROP

# Salvar regras
iptables-save > /etc/iptables/rules.v4
```

#### Ação 2: Implementar Fail2Ban

```bash
# Instalar fail2ban
apt-get install fail2ban

# Configurar jail para SSH
cat > /etc/fail2ban/jail.local <<EOF
[sshd]
enabled = true
port = ssh
filter = sshd
logpath = /var/log/auth.log
maxretry = 3
bantime = 3600
findtime = 600
EOF

# Reiniciar fail2ban
systemctl restart fail2ban

# Verificar IPs banidos
fail2ban-client status sshd
```

#### Ação 3: Forçar Reset de Senhas Fracas

```sql
-- Identificar contas com tentativas falhadas
SELECT username, COUNT(*) as failed_attempts
FROM auth_logs
WHERE success = false AND timestamp > NOW() - INTERVAL 1 HOUR
GROUP BY username
HAVING failed_attempts > 5;

-- Forçar reset de senha para contas comprometidas
UPDATE users 
SET password_reset_required = true 
WHERE username IN ([lista-de-usuarios]);
```

#### Ação 4: Implementar CAPTCHA

```javascript
// Adicionar CAPTCHA após 3 tentativas falhadas
if (failedAttempts >= 3) {
  requireCaptcha = true;
}
```

#### Ação 5: Notificar Usuários Afetados

```bash
# Enviar e-mail para usuários com tentativas de acesso suspeitas
# Incluir:
# - Horário das tentativas
# - IP de origem
# - Recomendação para trocar senha
# - Link para reset de senha
```

### Validação

- IP atacante deve estar bloqueado
- Novas tentativas de autenticação do IP devem ser rejeitadas
- Fail2ban deve estar ativo e monitorando
- Usuários afetados devem ter sido notificados

### Análise Pós-Incidente

1. **Avaliar Efetividade de Senhas**:
   ```bash
   # Verificar se senhas fracas foram comprometidas
   # Implementar política de senha forte
   ```

2. **Revisar Logs de Acesso Bem-Sucedidos**:
   ```bash
   grep "Accepted password" /var/log/auth.log | grep [IP-ATACANTE]
   ```
   - Se houver acessos bem-sucedidos, conta foi comprometida

3. **Implementar Autenticação Multi-Fator (MFA)**:
   - Priorizar contas administrativas
   - Oferecer MFA opcional para usuários comuns

### Prevenção Futura

- Implementar rate limiting em endpoints de autenticação
- Exigir senhas fortes (mínimo 12 caracteres, complexidade)
- Implementar MFA para todas as contas
- Monitorar continuamente tentativas de autenticação
- Implementar bloqueio temporário de conta após N tentativas

---

## Playbook 7: Fila de E-mails Crescendo Anormalmente

### Cenário

Servidor SMTP apresenta fila de e-mails anormalmente grande, indicando possível problema de entrega ou ataque de spam.

### Severidade

**Média a Alta** - Pode indicar comprometimento ou falha de serviço

### Tempo Alvo de Resposta

- **Reconhecimento**: 20 minutos
- **Resolução**: 1 hora

### Sintomas

- Métrica `queueLength` > 1000
- Taxa de entrega baixa
- Possível aumento de rejeições
- Alerta de segurança de anomalia de tráfego

### Investigação Inicial

1. **Verificar Tamanho da Fila**:
   ```bash
   mailq | tail -1
   # ou
   postqueue -p | tail -1
   ```

2. **Analisar Mensagens na Fila**:
   ```bash
   postqueue -p | head -50
   ```

3. **Verificar Logs de SMTP**:
   ```bash
   tail -100 /var/log/mail.log
   grep "reject" /var/log/mail.log | tail -50
   ```

### Causas Comuns e Resoluções

#### Causa 1: Servidor de Destino Indisponível

**Sintomas**: Mensagens para mesmo domínio acumuladas, erros de timeout

**Resolução**:
```bash
# Verificar conectividade com servidor de destino
telnet [servidor-destino] 25

# Se servidor está offline, aguardar retorno
# Mensagens serão processadas automaticamente quando servidor voltar

# Se problema persistir, considerar rota alternativa
```

#### Causa 2: Conta Comprometida Enviando Spam

**Sintomas**: Grande volume de mensagens de um único remetente

**Resolução**:
```bash
# Identificar remetentes com mais mensagens
postqueue -p | awk '/^[A-F0-9]/ {print $7}' | sort | uniq -c | sort -rn | head -10

# Remover mensagens do remetente suspeito
postqueue -p | grep "[email-suspeito]" | awk '{print $1}' | postsuper -d -

# Suspender conta comprometida
# Forçar reset de senha
# Notificar proprietário da conta
```

#### Causa 3: Configuração de Rate Limiting Muito Restritiva

**Sintomas**: Mensagens legítimas sendo retidas

**Resolução**:
```bash
# Verificar configuração de rate limiting
grep "smtpd_client_connection_rate_limit" /etc/postfix/main.cf

# Ajustar limite se necessário
postconf -e "smtpd_client_connection_rate_limit=100"

# Recarregar configuração
postfix reload

# Forçar processamento da fila
postqueue -f
```

#### Causa 4: Problemas de Autenticação com Servidor Relay

**Sintomas**: Erros de autenticação nos logs

**Resolução**:
```bash
# Verificar configuração de relay
grep "relayhost" /etc/postfix/main.cf

# Testar autenticação
# Atualizar credenciais se necessário
# Recarregar configuração
postfix reload
```

### Limpeza de Fila

Se necessário limpar fila completamente:

```bash
# ATENÇÃO: Isto remove TODAS as mensagens
postsuper -d ALL

# Ou remover apenas mensagens antigas (> 5 dias)
postqueue -p | awk '/^[A-F0-9]/ {print $1}' | while read id; do
    postcat -q $id | grep -q "$(date -d '5 days ago' +%Y%m%d)" && postsuper -d $id
done
```

### Validação

- Fila deve estar abaixo de 100 mensagens
- Taxa de entrega deve retornar ao normal
- Logs não devem mostrar erros recorrentes

---

## Conclusão

Estes playbooks fornecem guias estruturados para resposta a incidentes comuns detectados pela plataforma NetMonitor. É fundamental que toda a equipe de operações esteja familiarizada com estes procedimentos e realize simulações periódicas (tabletop exercises) para garantir preparação adequada. Após cada incidente real, conduza análise post-mortem e atualize os playbooks com lições aprendidas.
