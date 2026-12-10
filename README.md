# Aikstar 极简家具 — 全渠道数字化平台（华为云一键部署版）

> **品牌定位**：Aikstar 极简家具（极简家具画廊美学 × 林氏木业整家定制与一线大厂合规标准）  
> **覆盖终端**：品牌官网（PC + H5 响应式）、微信小程序、微信公众号、移动端 App（iOS/Android）、统一管理后台  
> **默认域名**：`aikstar.cn`（支持零代码一键动态更换任意新域名）

---

## 一、工程目录结构

```text
aikstar-furniture/
├── docker-compose.yml              # 华为云 ECS 一键编排（MySQL 8.0 + Redis + API + Web + Admin + Nginx）
├── .env.example                    # 环境变量模板（域名 / MySQL / 华为云 OBS·VOD·SMS / 微信·支付宝·第三方支付）
├── database/
│   ├── schema.sql                  # MySQL 8.0 完整 13 张生产级表结构
│   └── seed.sql                    # 站点配置、空间风格、高定材质、合作伙伴、展览、全端分发预设数据
├── apps/
│   ├── api/                        # 统一业务中台（24款极简家具真实图预设、高定估价、短信防刷、可开关支付、全端分发下载）
│   ├── web/                        # 品牌官网 + H5（Next.js 14 + Tailwind CSS）
│   ├── admin/                      # 统一管理后台（BI 漏斗、CRM 脱敏线索、收款开关、短信配置、全端分发下载、动态域名）
│   └── miniapp/                    # Uni-App (Vue 3) 统一小程序 + H5 + iOS/Android App 工程
├── wechat-mp/
│   └── menu-config.json            # 微信公众号（服务号）标准自定义菜单配置
├── deploy/nginx/
│   └── default.conf.template       # 支持环境变量动态域名的 Nginx 反向代理模板
└── scripts/
    ├── switch-domain.sh            # 一键动态切换全站域名脚本
    └── sync-preset-media.mjs       # 预设极简家具真实高清摄影图批量本地化/OBS 同步脚本
```

---

## 二、华为云 ECS 一键部署步骤（推荐 Ubuntu 22.04 + Docker）

1. **上传工程并配置环境变量**：
   ```bash
   cp .env.example .env
   # 按需修改 .env 中的 MySQL 密码、华为云 OBS/短信密钥、微信/支付宝/第三方收款参数
   ```
2. **一键启动全套服务（自动初始化 MySQL 8.0 与全部预设数据）**：
   ```bash
   docker compose up -d --build
   ```
3. **华为云 DNS 解析配置（默认 `aikstar.cn`）**：
   - 将 `@`、`www`、`api`、`admin` 解析至华为云 ECS 弹性公网 IP。
   - 将 `media` CNAME 解析至华为云 OBS + CDN 加速域名。
4. **访问入口**：
   - 品牌官网（PC + H5）：`https://www.aikstar.cn`
   - 高端定制工作台：`https://www.aikstar.cn/custom`
   - 全端聚合下载页：`https://www.aikstar.cn/download`
   - 统一管理后台：`https://admin.aikstar.cn`

---

## 三、随时更换域名操作指南（零代码修改）

只需在华为云 ECS 项目根目录执行一条命令即可将 `aikstar.cn` 平滑切换为新域名：

```bash
chmod +x scripts/switch-domain.sh
./scripts/switch-domain.sh yournewdomain.cn
```

并在管理后台 **「动态域名与品牌合规设置」** 确认保存，同步至微信公众平台合法域名即可生效。

---

## 四、小程序 / App 打包与后台分发

1. 使用 **HBuilderX** 打开 `apps/miniapp`，在 `manifest.json` 填入您的微信小程序 AppID 与 App 包名。
2. 分别执行「发行 → 微信小程序」与「发行 → 原生 App 云打包（Android APK / iOS IPA）」。
3. 将生成的 APK/IPA、小程序太阳码与构建包上传至华为云 OBS，并在管理后台 **「全端应用与分发下载中心」** 登记，即可支持后台直接下载与官网 `/download` 一键分发。
