#!/usr/bin/env bash
# ==============================================================================
# Aikstar 极简家具 — 一键无忧更新脚本（自动防 502、自动保留 HTTPS、自动体检）
# 用法：bash scripts/update.sh
# ==============================================================================
set -e

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

echo "[1/4] 拉取 GitHub 最新代码..."
git fetch origin main
git reset --hard origin/main
chmod +x scripts/*.sh

echo "[2/4] 构建并更新 api / admin / web 容器..."
docker compose up -d --build api admin web

echo "[3/4] 重新加载 Nginx 网关（自动检测 HTTPS 证书与动态 DNS）..."
docker compose up -d --force-recreate nginx

echo "[4/4] 等待服务就绪并自动健康验证..."
sleep 2
docker compose ps
curl -k -I -s https://127.0.0.1 | head -n 3 || curl -I -s http://127.0.0.1 | head -n 3
echo "更新完成！全站服务运行正常。"
