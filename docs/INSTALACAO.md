# Guia de Instalação e Configuração - NetMonitor

**Autor:** Manus AI  
**Data:** 01 de Dezembro de 2025  
**Versão:** 1.0

---

## Introdução

Este guia fornece instruções detalhadas para instalação, configuração e deploy da plataforma NetMonitor em ambiente de produção. O documento cobre desde requisitos de sistema até configuração avançada de monitoramento e alertas.

---

## Requisitos de Sistema

### Hardware Mínimo

Para ambientes de produção com até 50 serviços monitorados:

| Componente | Especificação Mínima | Recomendado |
|------------|---------------------|-------------|
| CPU | 2 cores | 4 cores |
| RAM | 4 GB | 8 GB |
| Disco | 50 GB SSD | 100 GB SSD |
| Rede | 100 Mbps | 1 Gbps |

### Software

| Software | Versão Mínima | Notas |
|----------|---------------|-------|
| Sistema Operacional | Ubuntu 22.04 LTS | Outras distros Linux compatíveis |
| Node.js | 22.13.0 | Instalado via nvm recomendado |
| MySQL/TiDB | 8.0+ | TiDB recomendado para alta escala |
| Nginx | 1.18+ | Para proxy reverso e SSL |
| Git | 2.34+ | Para controle de versão |

---

## Instalação Passo a Passo

### Etapa 1: Preparação do Servidor

```bash
# Atualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar dependências básicas
sudo apt install -y curl wget git build-essential

# Configurar firewall
sudo ufw allow 22/tcp   # SSH
sudo ufw allow 80/tcp   # HTTP
sudo ufw allow 443/tcp  # HTTPS
sudo ufw enable
```

### Etapa 2: Instalação do Node.js

```bash
# Instalar nvm (Node Version Manager)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# Recarregar shell
source ~/.bashrc

# Instalar Node.js 22
nvm install 22.13.0
nvm use 22.13.0
nvm alias default 22.13.0

# Verificar instalação
node --version  # Deve exibir v22.13.0
npm --version

# Instalar pnpm globalmente
npm install -g pnpm@10.4.1
```

### Etapa 3: Instalação do Banco de Dados MySQL

```bash
# Instalar MySQL Server
sudo apt install -y mysql-server

# Iniciar serviço
sudo systemctl start mysql
sudo systemctl enable mysql

# Executar configuração segura
sudo mysql_secure_installation
# Responder:
# - Set root password: YES
# - Remove anonymous users: YES
# - Disallow root login remotely: YES
# - Remove test database: YES
# - Reload privilege tables: YES
```

### Etapa 4: Configuração do Banco de Dados

```bash
# Conectar ao MySQL
sudo mysql -u root -p

# Executar comandos SQL:
```

```sql
-- Criar banco de dados
CREATE DATABASE netmonitor CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Criar usuário dedicado
CREATE USER 'netmonitor'@'localhost' IDENTIFIED BY 'SenhaSegura123!';

-- Conceder permissões
GRANT ALL PRIVILEGES ON netmonitor.* TO 'netmonitor'@'localhost';
FLUSH PRIVILEGES;

-- Verificar criação
SHOW DATABASES;
SELECT User, Host FROM mysql.user WHERE User = 'netmonitor';

-- Sair
EXIT;
```

### Etapa 5: Clone do Repositório

```bash
# Criar diretório de aplicações
sudo mkdir -p /opt/netmonitor
sudo chown $USER:$USER /opt/netmonitor

# Clonar repositório (ajustar URL conforme seu repositório)
cd /opt/netmonitor
git clone https://github.com/seu-usuario/network-monitor.git .

# Verificar estrutura
ls -la
```

### Etapa 6: Configuração de Variáveis de Ambiente

```bash
# Criar arquivo .env
cat > .env <<EOF
# Database
DATABASE_URL=mysql://netmonitor:SenhaSegura123!@localhost:3306/netmonitor

# JWT Secret (gerar com: openssl rand -base64 32)
JWT_SECRET=$(openssl rand -base64 32)

# OAuth Configuration
VITE_APP_ID=seu-app-id-manus
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://portal.manus.im

# Owner Information
OWNER_OPEN_ID=seu-open-id
OWNER_NAME=Seu Nome

# Manus Built-in APIs
BUILT_IN_FORGE_API_URL=https://forge.manus.im
BUILT_IN_FORGE_API_KEY=sua-api-key
VITE_FRONTEND_FORGE_API_URL=https://forge.manus.im
VITE_FRONTEND_FORGE_API_KEY=sua-frontend-api-key

# Analytics (opcional)
VITE_ANALYTICS_ENDPOINT=https://analytics.manus.im
VITE_ANALYTICS_WEBSITE_ID=seu-website-id

# Application
VITE_APP_TITLE=NetMonitor
VITE_APP_LOGO=/logo.png
NODE_ENV=production
PORT=3000
EOF

# Proteger arquivo de ambiente
chmod 600 .env
```

### Etapa 7: Instalação de Dependências

```bash
# Instalar dependências do projeto
pnpm install

# Verificar instalação
pnpm list --depth=0
```

### Etapa 8: Executar Migrações de Banco de Dados

```bash
# Gerar e aplicar migrações
pnpm db:push

# Verificar tabelas criadas
mysql -u netmonitor -p netmonitor -e "SHOW TABLES;"

# Deve exibir:
# +----------------------+
# | Tables_in_netmonitor |
# +----------------------+
# | alert_rules          |
# | alerts               |
# | metrics              |
# | security_logs        |
# | services             |
# | users                |
# | vulnerabilities      |
# +----------------------+
```

### Etapa 9: Build da Aplicação

```bash
# Executar build de produção
pnpm build

# Verificar artefatos gerados
ls -la dist/
ls -la client/dist/
```

### Etapa 10: Configuração do PM2 (Process Manager)

```bash
# Instalar PM2 globalmente
npm install -g pm2

# Criar arquivo de configuração do PM2
cat > ecosystem.config.js <<EOF
module.exports = {
  apps: [{
    name: 'netmonitor',
    script: './dist/index.js',
    instances: 2,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/error.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    max_memory_restart: '1G'
  }]
};
EOF

# Criar diretório de logs
mkdir -p logs

# Iniciar aplicação
pm2 start ecosystem.config.js

# Verificar status
pm2 status

# Configurar PM2 para iniciar no boot
pm2 startup
pm2 save
```

### Etapa 11: Configuração do Nginx

```bash
# Instalar Nginx
sudo apt install -y nginx

# Criar configuração do site
sudo cat > /etc/nginx/sites-available/netmonitor <<EOF
upstream netmonitor_backend {
    server 127.0.0.1:3000;
    keepalive 64;
}

server {
    listen 80;
    server_name seu-dominio.com www.seu-dominio.com;

    # Redirecionar para HTTPS
    return 301 https://\$server_name\$request_uri;
}

server {
    listen 443 ssl http2;
    server_name seu-dominio.com www.seu-dominio.com;

    # SSL Configuration (ajustar caminhos dos certificados)
    ssl_certificate /etc/letsencrypt/live/seu-dominio.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/seu-dominio.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # Security Headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Logging
    access_log /var/log/nginx/netmonitor_access.log;
    error_log /var/log/nginx/netmonitor_error.log;

    # Client upload limit
    client_max_body_size 10M;

    # Proxy to Node.js backend
    location / {
        proxy_pass http://netmonitor_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 90;
    }

    # Rate limiting para API de ingestão
    location /api/trpc/metrics.ingest {
        limit_req zone=metrics_ingest burst=100 nodelay;
        proxy_pass http://netmonitor_backend;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    }
}

# Rate limiting zone
limit_req_zone \$binary_remote_addr zone=metrics_ingest:10m rate=100r/s;
EOF

# Habilitar site
sudo ln -s /etc/nginx/sites-available/netmonitor /etc/nginx/sites-enabled/

# Remover site padrão
sudo rm /etc/nginx/sites-enabled/default

# Testar configuração
sudo nginx -t

# Reiniciar Nginx
sudo systemctl restart nginx
sudo systemctl enable nginx
```

### Etapa 12: Configuração de SSL com Let's Encrypt

```bash
# Instalar Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obter certificado SSL
sudo certbot --nginx -d seu-dominio.com -d www.seu-dominio.com

# Responder às perguntas:
# - Email: seu-email@exemplo.com
# - Termos de serviço: Agree
# - Compartilhar email: No

# Verificar renovação automática
sudo certbot renew --dry-run

# Certificados serão renovados automaticamente
```

---

## Configuração de Monitoramento

### Criar Primeiro Serviço

Após instalação, acesse a plataforma e crie seu primeiro serviço:

1. Acesse `https://seu-dominio.com`
2. Faça login com Manus OAuth
3. Navegue até **Serviços** → **Adicionar Serviço**
4. Preencha:
   - Nome: "Servidor Web Principal"
   - Tipo: Web Server
   - Host: `api.exemplo.com`
   - Porta: `443`
   - Descrição: "API principal da aplicação"
5. Clique em **Criar Serviço**

### Configurar Agente de Monitoramento

Para enviar métricas ao NetMonitor, configure um agente externo. Exemplo usando script Python:

```python
#!/usr/bin/env python3
import requests
import time
from datetime import datetime

# Configuração
NETMONITOR_URL = "https://seu-dominio.com/api/trpc/metrics.ingest"
SERVICE_ID = 1  # ID do serviço criado
CHECK_INTERVAL = 60  # segundos

def check_web_server(host, port=443):
    """Verifica disponibilidade e latência de servidor web"""
    try:
        start = time.time()
        response = requests.get(f"https://{host}", timeout=10)
        latency = int((time.time() - start) * 1000)  # ms
        
        return {
            "available": True,
            "latency": latency,
            "errorRate": 0 if response.status_code < 400 else 100,
            "statusCode4xx": 1 if 400 <= response.status_code < 500 else 0,
            "statusCode5xx": 1 if response.status_code >= 500 else 0,
        }
    except Exception as e:
        print(f"Erro ao verificar servidor: {e}")
        return {
            "available": False,
            "latency": 0,
            "errorRate": 10000,  # 100%
        }

def send_metric(service_id, metrics):
    """Envia métrica para NetMonitor"""
    payload = {
        "serviceId": service_id,
        "timestamp": datetime.utcnow().isoformat() + "Z",
        **metrics
    }
    
    try:
        response = requests.post(NETMONITOR_URL, json=payload)
        response.raise_for_status()
        print(f"Métrica enviada com sucesso: {payload}")
    except Exception as e:
        print(f"Erro ao enviar métrica: {e}")

def main():
    """Loop principal de monitoramento"""
    while True:
        metrics = check_web_server("api.exemplo.com")
        send_metric(SERVICE_ID, metrics)
        time.sleep(CHECK_INTERVAL)

if __name__ == "__main__":
    main()
```

Salve como `/opt/netmonitor/agent.py` e execute:

```bash
# Instalar dependências
pip3 install requests

# Executar agente
python3 /opt/netmonitor/agent.py

# Ou configurar como serviço systemd
sudo cat > /etc/systemd/system/netmonitor-agent.service <<EOF
[Unit]
Description=NetMonitor Monitoring Agent
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/opt/netmonitor
ExecStart=/usr/bin/python3 /opt/netmonitor/agent.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl start netmonitor-agent
sudo systemctl enable netmonitor-agent
```

### Configurar Regras de Alerta

Após enviar primeiras métricas, configure alertas:

1. Acesse o serviço no dashboard
2. Navegue até **Alertas** (via API ou interface futura)
3. Crie regra de exemplo:

```bash
# Via API (usando curl)
curl -X POST https://seu-dominio.com/api/trpc/alertRules.create \
  -H "Content-Type: application/json" \
  -H "Cookie: session=seu-cookie-de-sessao" \
  -d '{
    "serviceId": 1,
    "name": "Latência Alta",
    "metricType": "latency",
    "operator": "gt",
    "threshold": 500,
    "severity": "critical",
    "emailNotification": true
  }'
```

---

## Configurações Avançadas

### Otimização de Performance do Banco de Dados

```bash
# Editar configuração do MySQL
sudo nano /etc/mysql/mysql.conf.d/mysqld.cnf

# Adicionar/modificar:
[mysqld]
innodb_buffer_pool_size = 2G  # 50-70% da RAM disponível
innodb_log_file_size = 256M
innodb_flush_log_at_trx_commit = 2
innodb_flush_method = O_DIRECT
max_connections = 200
query_cache_size = 0  # Desabilitado no MySQL 8.0+
query_cache_type = 0

# Reiniciar MySQL
sudo systemctl restart mysql
```

### Configuração de Backup Automatizado

```bash
# Criar script de backup
sudo cat > /opt/netmonitor/backup.sh <<'EOF'
#!/bin/bash
BACKUP_DIR="/backup/netmonitor"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="netmonitor"
DB_USER="netmonitor"
DB_PASS="SenhaSegura123!"

# Criar diretório de backup
mkdir -p $BACKUP_DIR

# Backup do banco de dados
mysqldump -u $DB_USER -p$DB_PASS $DB_NAME | gzip > $BACKUP_DIR/db_$DATE.sql.gz

# Backup de configurações
tar -czf $BACKUP_DIR/config_$DATE.tar.gz /opt/netmonitor/.env /opt/netmonitor/ecosystem.config.js

# Remover backups antigos (manter últimos 30 dias)
find $BACKUP_DIR -name "*.gz" -mtime +30 -delete

echo "Backup concluído: $DATE"
EOF

# Tornar executável
sudo chmod +x /opt/netmonitor/backup.sh

# Configurar cron para backup diário às 02:00
sudo crontab -e
# Adicionar linha:
0 2 * * * /opt/netmonitor/backup.sh >> /var/log/netmonitor-backup.log 2>&1
```

### Monitoramento de Logs

```bash
# Configurar logrotate
sudo cat > /etc/logrotate.d/netmonitor <<EOF
/opt/netmonitor/logs/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 ubuntu ubuntu
    sharedscripts
    postrotate
        pm2 reloadLogs
    endscript
}
EOF
```

### Configuração de Firewall Avançado

```bash
# Permitir apenas IPs específicos para SSH
sudo ufw delete allow 22/tcp
sudo ufw allow from SEU_IP_ADMINISTRATIVO to any port 22 proto tcp

# Rate limiting para proteção contra brute force
sudo ufw limit ssh

# Permitir tráfego HTTP/HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Verificar regras
sudo ufw status numbered
```

---

## Verificação de Instalação

Execute os seguintes testes para validar a instalação:

### Teste 1: Acessibilidade da Plataforma

```bash
curl -I https://seu-dominio.com
# Deve retornar: HTTP/2 200
```

### Teste 2: Autenticação

1. Acesse `https://seu-dominio.com` no navegador
2. Clique em "Sign in"
3. Complete fluxo OAuth
4. Deve redirecionar para dashboard

### Teste 3: Ingestão de Métricas

```bash
curl -X POST https://seu-dominio.com/api/trpc/metrics.ingest \
  -H "Content-Type: application/json" \
  -d '{
    "serviceId": 1,
    "timestamp": "'$(date -u +%Y-%m-%dT%H:%M:%S.000Z)'",
    "available": true,
    "latency": 150
  }'

# Deve retornar: {"success":true}
```

### Teste 4: Consulta de Métricas

Acesse o dashboard e verifique que a métrica enviada aparece no gráfico.

### Teste 5: Alertas

```bash
# Enviar métrica que viola regra de alerta
curl -X POST https://seu-dominio.com/api/trpc/metrics.ingest \
  -H "Content-Type: application/json" \
  -d '{
    "serviceId": 1,
    "timestamp": "'$(date -u +%Y-%m-%dT%H:%M:%S.000Z)'",
    "available": true,
    "latency": 600
  }'

# Verificar que alerta foi criado
# Verificar que e-mail foi enviado (se configurado)
```

---

## Solução de Problemas

### Problema: Aplicação não inicia

**Sintomas**: `pm2 status` mostra status "errored"

**Solução**:
```bash
# Verificar logs de erro
pm2 logs netmonitor --err

# Causas comuns:
# 1. Variáveis de ambiente incorretas
cat .env

# 2. Banco de dados inacessível
mysql -u netmonitor -p netmonitor -e "SELECT 1;"

# 3. Porta já em uso
lsof -i :3000
```

### Problema: Erro de conexão com banco de dados

**Sintomas**: Logs mostram "ECONNREFUSED" ou "Access denied"

**Solução**:
```bash
# Verificar se MySQL está rodando
sudo systemctl status mysql

# Verificar credenciais
mysql -u netmonitor -p

# Verificar DATABASE_URL no .env
grep DATABASE_URL .env
```

### Problema: Nginx retorna 502 Bad Gateway

**Sintomas**: Navegador exibe erro 502

**Solução**:
```bash
# Verificar se aplicação está rodando
pm2 status

# Verificar logs do Nginx
sudo tail -50 /var/log/nginx/netmonitor_error.log

# Testar conectividade com backend
curl http://localhost:3000
```

### Problema: SSL não funciona

**Sintomas**: Navegador exibe aviso de certificado inválido

**Solução**:
```bash
# Verificar certificados
sudo certbot certificates

# Renovar certificados
sudo certbot renew

# Verificar configuração do Nginx
sudo nginx -t
```

---

## Manutenção

### Atualização da Plataforma

```bash
# Fazer backup
/opt/netmonitor/backup.sh

# Atualizar código
cd /opt/netmonitor
git pull origin main

# Instalar dependências
pnpm install

# Executar migrações
pnpm db:push

# Rebuild
pnpm build

# Reiniciar aplicação
pm2 restart netmonitor
```

### Monitoramento de Saúde

```bash
# Verificar status da aplicação
pm2 status

# Verificar uso de recursos
pm2 monit

# Verificar logs
pm2 logs netmonitor --lines 100

# Verificar banco de dados
mysql -u netmonitor -p netmonitor -e "SHOW PROCESSLIST;"
```

---

## Conclusão

Seguindo este guia, você terá uma instalação completa e funcional da plataforma NetMonitor. Para suporte adicional, consulte a documentação de arquitetura, runbooks e playbooks incluídos no projeto. Recomenda-se revisar e ajustar configurações de acordo com as necessidades específicas do seu ambiente de produção.
