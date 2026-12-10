#!/usr/bin/env bash
# ==============================================================================
# Aikstar 极简家具 — 一键动态域名切换脚本（华为云 ECS）
# 用法：./scripts/switch-domain.sh newbrand.cn
# ==============================================================================
set -e

NEW_DOMAIN="$1"
if [ -z "$NEW_DOMAIN" ]; then
  echo "用法: ./scripts/switch-domain.sh <新主域名，例如 newbrand.cn>"
  exit 1
fi

if [ ! -f ".env" ]; then
  cp .env.example .env
fi

echo "正在将全站主域名切换为: ${NEW_DOMAIN} ..."
sed -i.bak "s/^PRIMARY_DOMAIN=.*/PRIMARY_DOMAIN=${NEW_DOMAIN}/g" .env
sed -i.bak "s/^WWW_DOMAIN=.*/WWW_DOMAIN=www.${NEW_DOMAIN}/g" .env
sed -i.bak "s/^API_DOMAIN=.*/API_DOMAIN=api.${NEW_DOMAIN}/g" .env
sed -i.bak "s/^ADMIN_DOMAIN=.*/ADMIN_DOMAIN=admin.${NEW_DOMAIN}/g" .env
sed -i.bak "s/^MEDIA_DOMAIN=.*/MEDIA_DOMAIN=media.${NEW_DOMAIN}/g" .env

# 同步更新微信公众号菜单配置链接
if [ -f "wechat-mp/menu-config.json" ]; then
  sed -i.bak "s|https://www\.[^/\"']*|"https://www.${NEW_DOMAIN}"|g" wechat-mp/menu-config.json
fi

echo "重启 Nginx 与 API 容器以应用新域名..."
docker compose up -d --force-recreate nginx api web

echo "------------------------------------------------------------------"
echo "域名切换完成！"
echo "官网入口:  https://www.${NEW_DOMAIN}"
echo "管理后台:  https://admin.${NEW_DOMAIN}"
echo "统一 API:  https://api.${NEW_DOMAIN}"
echo "下一步提示: 请在华为云 DNS 完成新域名解析，并在微信公众平台同步更新合法域名。"
echo "------------------------------------------------------------------"
