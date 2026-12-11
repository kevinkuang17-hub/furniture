#!/usr/bin/env bash
# ==============================================================================
# Aikstar 极简家具 — 管理员后台密码一键紧急重置脚本
# 用法：bash scripts/reset-admin-password.sh <您的新密码(至少6位)>
# ==============================================================================
set -e

NEW_PWD="$1"
if [ -z "$NEW_PWD" ] || [ ${#NEW_PWD} -lt 6 ]; then
  echo "用法: bash scripts/reset-admin-password.sh <新密码，至少6位>"
  exit 1
fi

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

if [ ! -f ".env" ]; then cp .env.example .env; fi

if grep -q "^ADMIN_PASSWORD=" .env; then
  sed -i "s|^ADMIN_PASSWORD=.*|ADMIN_PASSWORD=${NEW_PWD}|g" .env
else
  echo "ADMIN_PASSWORD=${NEW_PWD}" >> .env
fi

docker compose up -d --force-recreate api
echo "=================================================================="
echo "  管理员 (admin) 后台登录密码已强制重置并立即生效！"
echo "  请前往 https://home-admin.aikstar.cn 使用新密码登录。"
echo "=================================================================="
