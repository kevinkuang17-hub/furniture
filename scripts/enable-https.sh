#!/usr/bin/env bash
# ==============================================================================
# Aikstar 极简家具 — 一键免费申请 Let's Encrypt HTTPS 证书并开启 443 SSL
# 用法：bash scripts/enable-https.sh home.aikstar.cn home-admin.aikstar.cn home-api.aikstar.cn
# ==============================================================================
set -e

WEB_DOMAIN="${1:-home.aikstar.cn}"
ADMIN_DOMAIN="${2:-home-admin.aikstar.cn}"
API_DOMAIN="${3:-home-api.aikstar.cn}"
EMAIL="${4:-admin@aikstar.cn}"

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

echo "=================================================================="
echo "  开始免费申请并配置 HTTPS SSL 证书"
echo "  官网域名:   https://${WEB_DOMAIN}"
echo "  后台域名:   https://${ADMIN_DOMAIN}"
echo "  接口域名:   https://${API_DOMAIN}"
echo "=================================================================="

# 1. 安装 certbot
if ! command -v certbot >/dev/null 2>&1; then
  sudo apt-get update -y && sudo apt-get install -y certbot
fi

# 2. 临时停止 nginx 释放 80 端口用于 ACME 验证
docker compose stop nginx || true

# 3. 申请免费通配多域名 SSL 证书
sudo certbot certonly --standalone --non-interactive --agree-tos \
  --email "${EMAIL}" \
  --cert-name aikstar-ssl \
  --force-renewal \
  -d "${WEB_DOMAIN}" -d "${ADMIN_DOMAIN}" -d "${API_DOMAIN}"

# 4. 复制证书到项目挂载目录 deploy/certs
mkdir -p deploy/certs
sudo cp -L /etc/letsencrypt/live/aikstar-ssl/fullchain.pem deploy/certs/fullchain.pem
sudo cp -L /etc/letsencrypt/live/aikstar-ssl/privkey.pem deploy/certs/privkey.pem
sudo chmod 644 deploy/certs/fullchain.pem deploy/certs/privkey.pem

# 5. 更新 .env 域名与协议配置
if [ ! -f ".env" ]; then cp .env.example .env; fi
sed -i "s|^PRIMARY_DOMAIN=.*|PRIMARY_DOMAIN=${WEB_DOMAIN}|g" .env
sed -i "s|^WWW_DOMAIN=.*|WWW_DOMAIN=${WEB_DOMAIN}|g" .env
sed -i "s|^ADMIN_DOMAIN=.*|ADMIN_DOMAIN=${ADMIN_DOMAIN}|g" .env
sed -i "s|^API_DOMAIN=.*|API_DOMAIN=${API_DOMAIN}|g" .env
sed -i "s|^PROTOCOL=.*|PROTOCOL=https|g" .env

# 6. 生成支持 HTTPS 443 + HTTP 强制跳转 HTTPS 的 Nginx 配置模板
cat <<'EOF' > deploy/nginx/default.conf.template
server {
    listen 80 default_server;
    server_name ${WWW_DOMAIN} ${ADMIN_DOMAIN} ${API_DOMAIN};
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl default_server;
    server_name ${WWW_DOMAIN};

    ssl_certificate     /etc/nginx/certs/fullchain.pem;
    ssl_certificate_key /etc/nginx/certs/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    client_max_body_size 200M;

    location /api/ {
        proxy_pass http://api:4000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }

    location / {
        proxy_pass http://web:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}

server {
    listen 443 ssl;
    server_name ${ADMIN_DOMAIN};

    ssl_certificate     /etc/nginx/certs/fullchain.pem;
    ssl_certificate_key /etc/nginx/certs/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    client_max_body_size 200M;

    location /api/ {
        proxy_pass http://api:4000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto https;
    }

    location / {
        proxy_pass http://admin:80;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto https;
    }
}

server {
    listen 443 ssl;
    server_name ${API_DOMAIN};

    ssl_certificate     /etc/nginx/certs/fullchain.pem;
    ssl_certificate_key /etc/nginx/certs/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    client_max_body_size 200M;

    location / {
        proxy_pass http://api:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}
EOF

# 7. 重新拉起 Nginx 与 API 服务
docker compose up -d --force-recreate nginx api web

echo "=================================================================="
echo "  HTTPS SSL 证书配置成功！现在可直接使用安全小绿锁访问："
echo "  • 极简家具官网: https://${WEB_DOMAIN}"
echo "  • 统一管理后台: https://${ADMIN_DOMAIN}"
echo "  • 统一 API 接口: https://${API_DOMAIN}/api/health"
echo "=================================================================="
