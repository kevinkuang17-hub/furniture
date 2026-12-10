#!/usr/bin/env bash
# ==============================================================================
# Aikstar 极简家具 — 华为云 ECS 一键部署脚本
# 用法：bash scripts/deploy.sh [主域名，默认 aikstar.cn]
# ==============================================================================
set -e

DOMAIN="${1:-aikstar.cn}"
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

echo "=================================================================="
echo "  Aikstar 极简家具全渠道平台 — 华为云一键部署启动"
echo "  项目目录: $PROJECT_DIR"
echo "  目标域名: $DOMAIN"
echo "=================================================================="

# 1. 自动安装 Docker 与 Docker Compose（如未安装）
if ! command -v docker >/dev/null 2>&1; then
  echo "[1/5] 未检测到 Docker，正在自动安装..."
  curl -fsSL https://get.docker.com | sudo sh
  sudo systemctl enable --now docker
else
  echo "[1/5] Docker 已就绪: $(docker --version)"
fi

# 1.5 国内华为云 ECS 自动配置 Docker 镜像加速源（解决 registry-1.docker.io 超时）
if [ ! -f "/etc/docker/daemon.json" ] || ! grep -q "registry-mirrors" /etc/docker/daemon.json 2>/dev/null; then
  echo "[1.5/5] 配置国内 Docker 镜像加速源..."
  sudo mkdir -p /etc/docker
  cat <<'EOF' | sudo tee /etc/docker/daemon.json >/dev/null
{
  "registry-mirrors": [
    "https://docker.m.daocloud.io",
    "https://docker.1panel.live",
    "https://hub.rat.dev",
    "https://dockerproxy.net"
  ]
}
EOF
  sudo systemctl daemon-reload
  sudo systemctl restart docker
fi

# 2. 初始化 .env 并写入目标域名
echo "[2/5] 配置环境变量 (.env)..."
if [ ! -f ".env" ]; then
  cp .env.example .env
fi
sed -i.bak "s/^PRIMARY_DOMAIN=.*/PRIMARY_DOMAIN=${DOMAIN}/g" .env
sed -i.bak "s/^WWW_DOMAIN=.*/WWW_DOMAIN=www.${DOMAIN}/g" .env
sed -i.bak "s/^API_DOMAIN=.*/API_DOMAIN=api.${DOMAIN}/g" .env
sed -i.bak "s/^ADMIN_DOMAIN=.*/ADMIN_DOMAIN=admin.${DOMAIN}/g" .env
sed -i.bak "s/^MEDIA_DOMAIN=.*/MEDIA_DOMAIN=media.${DOMAIN}/g" .env
rm -f .env.bak

# 3. 赋予运维脚本执行权限
echo "[3/5] 设置脚本执行权限..."
chmod +x scripts/switch-domain.sh scripts/deploy.sh
mkdir -p deploy/certs

# 4. 一键构建并拉起全套容器（MySQL 8.0 + Redis + API + Web + Admin + Nginx）
echo "[4/5] 构建并启动全套服务容器（首次构建约需 2~4 分钟）..."
docker compose up -d --build

# 5. 等待后端 API 就绪并输出验收信息
echo "[5/5] 等待服务初始化完成..."
sleep 6
docker compose ps

echo "=================================================================="
echo "  部署完成！请确保华为云安全组已放行 80 / 443 端口，DNS 已解析:"
echo "  • 品牌官网 (PC/H5):  http://www.${DOMAIN}  (或 http://<服务器IP>:3000)"
echo "  • 高端定制工作台:    http://www.${DOMAIN}/custom"
echo "  • 全端聚合下载页:    http://www.${DOMAIN}/download"
echo "  • 统一管理后台:      http://admin.${DOMAIN} (或 http://<服务器IP>:3001)"
echo "  • 统一 API 健康检查: http://api.${DOMAIN}/api/health"
echo "  • 后续更换域名命令:  ./scripts/switch-domain.sh <新域名>"
echo "=================================================================="
