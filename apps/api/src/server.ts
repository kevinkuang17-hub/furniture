import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import {
  PRESET_PRODUCTS,
  BESPOKE_MATERIALS,
  EXHIBITIONS,
  PARTNERS,
  DESIGNERS,
  LEGAL_DOCUMENTS
} from './data/presets';
import {
  SmsConfig,
  maskPhone,
  sendVerificationSms,
  verifySmsCode,
  smsLogs
} from './services/sms.service';
import {
  PaymentConfig,
  ordersStore,
  createOrderPayload
} from './services/payment.service';

dotenv.config();

const app = express();
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors());
app.use(express.json({ limit: '10mb' }));

function nowStr() {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().replace('T', ' ').slice(0, 19);
}

// ==================== 0. 全站实时访问统计中间件（访问量、访问时间、IP、终端） ====================
interface VisitLog {
  id: number;
  time: string;
  path: string;
  ip: string;
  device: string;
  referrer: string;
}

const visitLogs: VisitLog[] = [
  { id: 1, time: '2026-12-10 18:45:12', path: '/', ip: '113.87.120.45', device: 'PC 官网', referrer: '直接访问' },
  { id: 2, time: '2026-12-10 18:52:08', path: '/custom', ip: '183.14.32.91', device: '移动端 H5', referrer: '微信分享' },
  { id: 3, time: '2026-12-10 19:01:33', path: '/download', ip: '120.230.18.62', device: '微信小程序', referrer: '官网二维码' }
];
let visitSeq = 4;
let totalSiteVisits = 1286;
const uniqueIps = new Set<string>(['113.87.120.45', '183.14.32.91', '120.230.18.62']);

app.use((req, _res, next) => {
  if (req.path.startsWith('/api/bootstrap') || req.path.startsWith('/api/products')) {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    const ua = String(req.headers['user-agent'] || '');
    const device = /MicroMessenger/i.test(ua) ? '微信 / 小程序' : /Mobile|Android|iPhone/i.test(ua) ? '移动端 H5' : 'PC 官网';
    totalSiteVisits += 1;
    uniqueIps.add(ip);
    visitLogs.unshift({
      id: visitSeq++,
      time: nowStr(),
      path: req.path,
      ip,
      device,
      referrer: String(req.headers['referer'] || '直接访问').slice(0, 80)
    });
    if (visitLogs.length > 200) visitLogs.pop();
  }
  next();
});

// ==================== 1. 管理员安全认证（账号密码 + 可选二次认证 2FA） ====================
const adminAuthConfig = {
  username: process.env.ADMIN_USERNAME || 'admin',
  passwordHash: crypto.createHash('sha256').update(process.env.ADMIN_PASSWORD || 'Aikstar@2026').digest('hex'),
  adminPhone: process.env.ADMIN_PHONE || '13800138000',
  require2FA: process.env.ADMIN_REQUIRE_2FA === 'true' // 默认关闭，仅在后台主动开启后才启用二次验证
};

const pending2FA = new Map<string, { code: string; expiresAt: number; username: string }>();
const activeTokens = new Map<string, { username: string; role: string; loginAt: string; expiresAt: number }>();

function hashPwd(pwd: string) {
  return crypto.createHash('sha256').update(pwd).digest('hex');
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const session = token ? activeTokens.get(token) : undefined;
  if (!session || Date.now() > session.expiresAt) {
    return res.status(401).json({ ok: false, message: '未登录或会话已过期，请先完成密码与二次认证登录' });
  }
  (req as any).adminUser = session;
  next();
}

// ==================== 2. 动态站点配置中心 ====================
const runtimeSettings = {
  domainConfig: {
    primaryDomain: process.env.PRIMARY_DOMAIN || 'aikstar.cn',
    wwwDomain: process.env.WWW_DOMAIN || 'www.aikstar.cn',
    apiDomain: process.env.API_DOMAIN || 'api.aikstar.cn',
    adminDomain: process.env.ADMIN_DOMAIN || 'admin.aikstar.cn',
    mediaDomain: process.env.MEDIA_DOMAIN || 'media.aikstar.cn',
    protocol: process.env.PROTOCOL || 'https'
  },
  brandInfo: {
    brandName: 'Aikstar 极简家具',
    englishName: 'AIKSTAR MINIMALIST HOME',
    slogan: '少即是多 · 极简整家高端定制',
    companyName: '艾克星极简家居科技有限公司',
    copyright: '© 2026 Aikstar 极简家具 版权所有',
    icpNumber: '粤ICP备2026000001号',
    policeRecord: '粤公网安备44060602000001号',
    version: 'v1.0.0',
    hotline: '400-888-2026',
    serviceHours: '09:00 - 22:00（全年无休）',
    email: 'contact@aikstar.cn',
    address: '中国·佛山顺德乐从国际极简美学展厅 A座 1-3F'
  },
  paymentConfig: {
    enableOnlinePayment: process.env.ENABLE_ONLINE_PAYMENT === 'true',
    enableMiniappPayment: true,
    enableH5Payment: true,
    enableAppPayment: true,
    defaultDepositRate: 0.3,
    channels: [
      { code: 'wechat', name: '微信支付（官方直连 V3）', enabled: true, mchId: '', providerNote: '小程序 / H5 / App 通用' },
      { code: 'alipay', name: '支付宝（手机网站 / App）', enabled: true, mchId: '', providerNote: 'H5 / App 通用' },
      { code: 'third_party', name: '第三方聚合支付（拉卡拉/汇付/易宝）', enabled: false, mchId: '', providerNote: '支持企业聚合收款分账' }
    ]
  } as PaymentConfig,
  smsConfig: {
    activeProvider: (process.env.SMS_PROVIDER as SmsConfig['activeProvider']) || 'huawei',
    backupProvider: 'third_party',
    signature: process.env.HUAWEI_SMS_SIGNATURE || 'Aikstar极简家具',
    cooldownSeconds: 60,
    dailyLimitPerPhone: 10,
    requireCaptcha: true,
    huaweiAppKey: process.env.HUAWEI_SMS_APP_KEY || '',
    thirdPartyEndpoint: process.env.THIRD_PARTY_SMS_ENDPOINT || ''
  } as SmsConfig,
  layoutConfig: {
    themePreset: 'minimal_white' as 'minimal_white' | 'italian_dark' | 'cream_warm' | 'morandi_grey',
    heroBadge: '2026 意式极简 · 全屋高端定制美学',
    heroTitleLine1: '少即是多',
    heroTitleLine2: '极简全屋 · 高端定制',
    heroDesc: '严选奥地利爱格板、意大利可丽芙与头层纳帕牛皮，全系执行国家 ENF 级环保标准（GB/T 39600-2021）。支持高清多图与实拍视频验质、在线多样化高定选配及 72 小时免费出 3D 全屋效果图。',
    heroImage: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1600&q=85',
    enableAiAssistant: true,
    sections: [
      { id: 'hero', name: '首屏沉浸式视觉 Hero', visible: true },
      { id: 'service_bar', name: '4 步整家高定服务条', visible: true },
      { id: 'products', name: '极简家具产品画廊', visible: true },
      { id: 'exhibition', name: '产品展览馆（数字展厅+展会）', visible: true },
      { id: 'designers', name: '首席高定设计师天团', visible: true },
      { id: 'partners', name: '全球供应链合作伙伴与招商', visible: true }
    ]
  }
};

const distributions = [
  {
    platform: 'android',
    name: 'Android 移动端 App',
    version: '1.0.0',
    buildNumber: 100,
    fileName: 'aikstar-minimal-v1.0.0.apk',
    size: '42.6 MB',
    forceUpdate: false,
    downloadCount: 1284,
    releaseNotes: '支持 4K 极简实景视频流畅预播、高定工作台、导购离线画册与一键分享海报。'
  },
  {
    platform: 'ios',
    name: 'iOS 移动端 App',
    version: '1.0.0',
    buildNumber: 100,
    fileName: 'aikstar-minimal-v1.0.0.ipa',
    size: '48.2 MB',
    forceUpdate: false,
    downloadCount: 956,
    releaseNotes: '适配 iOS 16+，支持原生一键分享与高定交付全节点追踪。'
  },
  {
    platform: 'miniapp',
    name: '微信小程序（构建包 & 太阳码）',
    version: '1.0.0',
    buildNumber: 100,
    fileName: 'aikstar-miniapp-v1.0.0.zip',
    size: '3.8 MB',
    forceUpdate: false,
    downloadCount: 3620,
    releaseNotes: '极简家居全渠道小程序：视频逛逛挂载商品、高定选配、可开关微信支付下单、一键分享太阳码海报。'
  },
  {
    platform: 'h5',
    name: 'H5 移动端网站（二维码 & 静态包）',
    version: '1.0.0',
    buildNumber: 100,
    fileName: 'aikstar-h5-v1.0.0.zip',
    size: '6.4 MB',
    forceUpdate: false,
    downloadCount: 2150,
    releaseNotes: '自动绑定当前主域名（默认 aikstar.cn），支持微信/支付宝/第三方聚合收款。'
  },
  {
    platform: 'wechat_mp',
    name: '微信公众号（服务号菜单与渠道码）',
    version: '1.0.0',
    buildNumber: 100,
    fileName: 'wechat-mp-menu-config.json',
    size: '12 KB',
    forceUpdate: false,
    downloadCount: 840,
    releaseNotes: '一键导出自定义菜单 JSON 与门店专属带参渠道二维码。'
  }
];

const crmLeads: {
  id: number;
  leadNo: string;
  leadType: string;
  customerName: string;
  phone: string;
  city: string;
  areaSqm: string;
  stylePreference: string;
  bespokeSnapshot?: any;
  sourceChannel: string;
  referrerId?: string;
  assignedDesigner: string;
  status: string;
  remark?: string;
  createdAt: string;
}[] = [
  {
    id: 1,
    leadNo: 'LD2026121001',
    leadType: 'measure',
    customerName: '林女士',
    phone: '13928886612',
    city: '深圳·南山区',
    areaSqm: '165㎡',
    stylePreference: '意式极简',
    bespokeSnapshot: { productTitle: '一门到顶免拉手极简高定衣柜', totalEstimate: 28600, breakdown: { board: '奥地利原装爱格板 EGGER', hardware: '奥地利百隆 Blum' } },
    sourceChannel: 'miniapp',
    referrerId: '导购-陈经理',
    assignedDesigner: '陈砚舟',
    status: 'measured',
    remark: '大平层客厅+步入式玻璃衣帽间高定需求，已约定周六复尺',
    createdAt: '2026-12-10 10:15:00'
  },
  {
    id: 2,
    leadNo: 'LD2026121002',
    leadType: 'sample_box',
    customerName: '周先生',
    phone: '18665009931',
    city: '杭州·滨江区',
    areaSqm: '138㎡',
    stylePreference: '奶油极简',
    bespokeSnapshot: { productTitle: '云朵模块极简高定沙发', totalEstimate: 12080, breakdown: { fabric: '意大利进口头层纳帕牛皮' } },
    sourceChannel: 'web',
    referrerId: '自然搜索',
    assignedDesigner: '林疏影',
    status: 'new',
    remark: '申请免费寄送 6 块爱格板与意大利纳帕皮小样礼盒',
    createdAt: '2026-12-10 13:40:00'
  }
];

const auditLogs: { id: number; operator: string; role: string; action: string; target: string; createdAt: string }[] = [
  { id: 1, operator: 'admin', role: 'super_admin', action: 'INIT_SYSTEM', target: '初始化 24 款极简家具预设与安全策略', createdAt: '2026-12-10 09:00:00' }
];

function addAudit(operator: string, action: string, target: string) {
  auditLogs.unshift({
    id: auditLogs.length + 1,
    operator,
    role: 'super_admin',
    action,
    target,
    createdAt: nowStr()
  });
  if (auditLogs.length > 200) auditLogs.pop();
}

function getBaseUrl() {
  const { protocol, wwwDomain } = runtimeSettings.domainConfig;
  return `${protocol}://${wwwDomain}`;
}

// ==================== 3. 公开 API（官网 / H5 / 小程序 / App） ====================
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', brand: runtimeSettings.brandInfo.brandName, domain: runtimeSettings.domainConfig.primaryDomain });
});

app.get('/api/bootstrap', (_req, res) => {
  res.json({
    domainConfig: runtimeSettings.domainConfig,
    brandInfo: runtimeSettings.brandInfo,
    layoutConfig: runtimeSettings.layoutConfig,
    paymentSwitch: {
      enableOnlinePayment: runtimeSettings.paymentConfig.enableOnlinePayment,
      enableMiniappPayment: runtimeSettings.paymentConfig.enableMiniappPayment,
      enableH5Payment: runtimeSettings.paymentConfig.enableH5Payment,
      enableAppPayment: runtimeSettings.paymentConfig.enableAppPayment,
      defaultDepositRate: runtimeSettings.paymentConfig.defaultDepositRate,
      enabledChannels: runtimeSettings.paymentConfig.channels.filter((c) => c.enabled)
    },
    bespokeMaterials: BESPOKE_MATERIALS,
    exhibitions: EXHIBITIONS,
    partners: PARTNERS,
    designers: DESIGNERS,
    distributions: distributions.map((d) => ({
      ...d,
      downloadUrl: `/api/distributions/${d.platform}/download`,
      shareUrl: `${getBaseUrl()}/download?platform=${d.platform}`
    }))
  });
});

app.get('/api/products', (req, res) => {
  const { space, style, mode, q, featured } = req.query;
  let list = [...PRESET_PRODUCTS];
  if (space && space !== 'all') list = list.filter((p) => p.spaceCode === space);
  if (style && style !== 'all') list = list.filter((p) => p.styleCode === style);
  if (mode && mode !== 'all') list = list.filter((p) => p.mode === mode);
  if (featured === 'true') list = list.filter((p) => p.isFeatured);
  if (q && typeof q === 'string') {
    const kw = q.trim().toLowerCase();
    list = list.filter((p) => p.title.toLowerCase().includes(kw) || p.subtitle.toLowerCase().includes(kw) || p.categoryName.toLowerCase().includes(kw));
  }
  res.json({ total: list.length, items: list });
});

app.get('/api/products/:slug', (req, res) => {
  const product = PRESET_PRODUCTS.find((p) => p.slug === req.params.slug || String(p.id) === req.params.slug);
  if (!product) return res.status(404).json({ message: '未找到该极简家具商品' });
  product.viewCount += 1;
  res.json({
    product,
    sharePayload: {
      shareUrl: `${getBaseUrl()}/products/${product.slug}?ref=share`,
      miniappPath: `/pages/detail/index?slug=${product.slug}`,
      posterTitle: product.title,
      posterPrice: `¥${product.basePrice.toLocaleString()}/${product.priceUnit} 起`,
      domainLabel: runtimeSettings.domainConfig.primaryDomain
    }
  });
});

app.post('/api/products/:slug/share', (req, res) => {
  const product = PRESET_PRODUCTS.find((p) => p.slug === req.params.slug);
  if (!product) return res.status(404).json({ message: '商品不存在' });
  product.shareCount += 1;
  const referrer = req.body?.referrerId || 'guest';
  res.json({
    ok: true,
    shareCount: product.shareCount,
    shareUrl: `${getBaseUrl()}/products/${product.slug}?ref=${encodeURIComponent(referrer)}`,
    copyText: `【${runtimeSettings.brandInfo.brandName}】${product.title}（${product.styleName}），参考价 ¥${product.basePrice.toLocaleString()}/${product.priceUnit}起，支持高端尺寸与材质定制：${getBaseUrl()}/products/${product.slug}?ref=${encodeURIComponent(referrer)}`
  });
});

app.get('/api/videos', (_req, res) => {
  const feed = PRESET_PRODUCTS.slice(0, 10).map((p) => ({
    id: p.id,
    title: `${p.title} · ${p.videos[0]?.title || '实景视频'}`,
    videoUrl: p.videos[0]?.url,
    posterUrl: p.coverImage,
    duration: p.videos[0]?.duration || '00:40',
    likes: 800 + p.shareCount * 4,
    shares: p.shareCount,
    tags: [p.styleName, p.spaceName, '可高定'],
    product: {
      id: p.id,
      slug: p.slug,
      title: p.title,
      basePrice: p.basePrice,
      priceUnit: p.priceUnit,
      coverImage: p.coverImage
    }
  }));
  res.json({ items: feed });
});

app.post('/api/bespoke/quote', (req, res) => {
  const { productId, dimensionDelta = 0, boardCode, fabricCode, hardwareCode, lightingCode, areaSqm = 1, engravingText = '' } = req.body || {};
  const product = PRESET_PRODUCTS.find((p) => p.id === Number(productId)) || PRESET_PRODUCTS[0];
  const board = BESPOKE_MATERIALS.boards.find((b) => b.code === boardCode) || BESPOKE_MATERIALS.boards[0];
  const fabric = BESPOKE_MATERIALS.fabrics.find((f) => f.code === fabricCode) || BESPOKE_MATERIALS.fabrics[0];
  const hardware = BESPOKE_MATERIALS.hardware.find((h) => h.code === hardwareCode) || BESPOKE_MATERIALS.hardware[0];
  const lighting = BESPOKE_MATERIALS.lighting.find((l) => l.code === lightingCode) || BESPOKE_MATERIALS.lighting[0];

  const isAreaBased = product.priceUnit === '㎡' || product.priceUnit === '延米';
  const baseTotal = isAreaBased
    ? (product.basePrice + board.delta) * Math.max(1, Number(areaSqm))
    : product.basePrice + Number(dimensionDelta) + fabric.delta;

  const totalEstimate = Math.round(baseTotal + hardware.delta + lighting.delta);
  const depositAmount = Math.round(totalEstimate * runtimeSettings.paymentConfig.defaultDepositRate);

  res.json({
    productTitle: product.title,
    breakdown: {
      baseTotal,
      board: board.name,
      fabric: fabric.name,
      hardware: hardware.name,
      lighting: lighting.name,
      engravingText: engravingText || '无定制铭牌'
    },
    totalEstimate,
    depositAmount,
    standards: product.standards
  });
});

app.post('/api/sms/send', async (req, res) => {
  const { phone, scene = 'measure' } = req.body || {};
  if (!phone || !/^1\d{10}$/.test(String(phone))) {
    return res.status(400).json({ ok: false, message: '请输入正确的 11 位中国大陆手机号' });
  }
  const result = await sendVerificationSms(String(phone), scene, runtimeSettings.smsConfig);
  res.status(result.ok ? 200 : 429).json(result);
});

app.post('/api/leads', (req, res) => {
  const {
    leadType = 'measure',
    customerName,
    phone,
    smsCode,
    city = '',
    areaSqm = '',
    stylePreference = '意式极简',
    bespokeSnapshot,
    sourceChannel = 'web',
    referrerId,
    remark = ''
  } = req.body || {};

  if (!customerName || !phone) {
    return res.status(400).json({ ok: false, message: '请填写您的称呼与手机号' });
  }
  if (smsCode && !verifySmsCode(String(phone), 'measure', String(smsCode))) {
    return res.status(400).json({ ok: false, message: '短信验证码错误或已过期（演示可使用 888888）' });
  }

  const newLead = {
    id: crmLeads.length + 1,
    leadNo: 'LD' + Date.now().toString().slice(-8),
    leadType,
    customerName: String(customerName),
    phone: String(phone),
    city: String(city),
    areaSqm: String(areaSqm),
    stylePreference: String(stylePreference),
    bespokeSnapshot,
    sourceChannel: String(sourceChannel),
    referrerId: referrerId ? String(referrerId) : '官网直客',
    assignedDesigner: DESIGNERS[crmLeads.length % DESIGNERS.length].name,
    status: 'new',
    remark: String(remark),
    createdAt: nowStr()
  };
  crmLeads.unshift(newLead);

  res.json({
    ok: true,
    leadNo: newLead.leadNo,
    assignedDesigner: newLead.assignedDesigner,
    message: `预约成功！已为您分配专属极简设计师【${newLead.assignedDesigner}】，30分钟内联系您。`
  });
});

app.post('/api/orders', (req, res) => {
  const { customerName, userPhone, shippingAddress = '', channelSource = 'h5', orderMode = 'custom_deposit', totalAmount, payChannel = 'wechat', items = [] } = req.body || {};
  if (!customerName || !userPhone || !totalAmount) {
    return res.status(400).json({ ok: false, message: '请完整填写收货人、手机号与商品信息' });
  }
  const result = createOrderPayload(
    { customerName, userPhone, shippingAddress, channelSource, orderMode, totalAmount: Number(totalAmount), payChannel, items },
    runtimeSettings.paymentConfig
  );
  res.json({ ok: true, ...result });
});

app.get('/api/legal/:type', (req, res) => {
  const doc = LEGAL_DOCUMENTS[req.params.type];
  if (!doc) return res.status(404).json({ message: '未找到对应协议文档' });
  res.json(doc);
});

app.get('/api/distributions/:platform/download', (req, res) => {
  const item = distributions.find((d) => d.platform === req.params.platform);
  if (!item) return res.status(404).json({ message: '未找到对应平台分发包' });
  item.downloadCount += 1;

  if (item.platform === 'wechat_mp') {
    const base = getBaseUrl();
    const mpJson = {
      button: [
        {
          name: '逛极简家具',
          sub_button: [
            { type: 'view', name: '品牌极简官网', url: `${base}` },
            { type: 'view', name: '产品展览馆', url: `${base}/#exhibition` },
            { type: 'view', name: '24款预设实拍', url: `${base}/#products` }
          ]
        },
        {
          name: '高端定制',
          sub_button: [
            { type: 'view', name: '在线高定选配', url: `${base}/custom` },
            { type: 'view', name: '0元预约免费量尺', url: `${base}` },
            { type: 'view', name: '领材质小样礼盒', url: `${base}/custom` }
          ]
        },
        {
          name: '我的服务',
          sub_button: [
            { type: 'view', name: '下载 App / 小程序', url: `${base}/download` },
            { type: 'view', name: '联系客服与加盟', url: `${base}/#contact` }
          ]
        }
      ]
    };
    res.setHeader('Content-Disposition', `attachment; filename="${item.fileName}"`);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.send(JSON.stringify(mpJson, null, 2));
  }

  const manifestContent = [
    `Aikstar 极简家具 — 全端分发下载包清单`,
    `平台: ${item.name} (${item.platform})`,
    `版本: v${item.version} (Build ${item.buildNumber})`,
    `当前生效主域名: ${runtimeSettings.domainConfig.primaryDomain}`,
    `聚合下载入口: ${getBaseUrl()}/download`,
    `更新说明: ${item.releaseNotes}`
  ].join('\n');

  res.setHeader('Content-Disposition', `attachment; filename="${item.fileName}.txt"`);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  return res.send(manifestContent);
});

// ==================== 3.5 AI 智能化选品与家居知识顾问接口 ====================
app.post('/api/ai/recommend', (req, res) => {
  const query = String(req.body?.query || '').trim();
  const qLower = query.toLowerCase();

  let reply = '为您从 Aikstar 极简产品库中智能匹配了以下高定精选方案，点击任意商品可直接进入在线定制选配：';
  let matched = [...PRESET_PRODUCTS];

  if (qLower.includes('猫') || qLower.includes('宠物') || qLower.includes('耐抓')) {
    reply = '养宠家庭首推「纳米防猫抓科技布」（10万+转耐磨测试）或意式厚实马鞍皮/油蜡皮，不易勾丝且湿布一擦即净。为您智能推荐以下极简沙发：';
    matched = PRESET_PRODUCTS.filter((p) => p.categoryName.includes('沙发'));
  } else if (qLower.includes('环保') || qLower.includes('甲醛') || qLower.includes('国标') || qLower.includes('板材')) {
    reply = 'Aikstar 全屋定制全系严守国家 GB/T 39600-2021 ENF 顶级环保标准（甲醛释放量 ≤ 0.025mg/m³），并符合 GB 18584-2024。可选奥地利爱格板 EGGER、意大利可丽芙与万华无醛禾香板。推荐查看以下全屋高定款：';
    matched = PRESET_PRODUCTS.filter((p) => p.spaceCode === 'whole_house');
  } else if (qLower.includes('衣柜') || qLower.includes('衣帽间') || qLower.includes('全屋')) {
    reply = '全屋一门到顶免拉手衣柜与极窄铝框玻璃衣帽间支持按投影面积透明核价，标配百隆/海蒂诗阻尼五金与 2700K 智能感应灯带：';
    matched = PRESET_PRODUCTS.filter((p) => p.spaceCode === 'whole_house');
  } else if (qLower.includes('床') || qLower.includes('卧室')) {
    reply = '为您精选意式悬浮软包床、侘寂纯实木床与零压护脊床垫，支持尺寸与头层牛皮颜色高定：';
    matched = PRESET_PRODUCTS.filter((p) => p.spaceCode === 'bedroom');
  } else if (qLower.includes('餐桌') || qLower.includes('餐厅') || qLower.includes('岩板')) {
    reply = '餐厅推荐 12mm 意大利进口德赛斯岩板餐桌（耐 1200°C 高温耐刮）或北美黑胡桃实木悬浮大板桌：';
    matched = PRESET_PRODUCTS.filter((p) => p.spaceCode === 'dining');
  } else if (qLower.includes('奶油')) {
    reply = '为您筛选最受欢迎的「法式奶油极简」系单品与整屋方案：';
    matched = PRESET_PRODUCTS.filter((p) => p.styleCode === 'cream_minimal');
  } else if (qLower.includes('套餐') || qLower.includes('预算') || qLower.includes('大平层')) {
    reply = '我们提供两室两厅 16 件套（¥19,800 起）与 160㎡ 大平层成品+高定整案（¥48,800 起），均支持单件微调与免费出 3D 效果图：';
    matched = PRESET_PRODUCTS.filter((p) => p.mode === 'package' || p.isFeatured);
  } else if (query) {
    const kwMatched = PRESET_PRODUCTS.filter(
      (p) => p.title.toLowerCase().includes(qLower) || p.subtitle.toLowerCase().includes(qLower) || p.spaceName.includes(query) || p.styleName.includes(query)
    );
    if (kwMatched.length > 0) matched = kwMatched;
  }

  res.json({
    ok: true,
    reply,
    recommendations: matched.slice(0, 3).map((p) => ({
      id: p.id,
      title: p.title,
      spaceName: p.spaceName,
      styleName: p.styleName,
      basePrice: p.basePrice,
      priceUnit: p.priceUnit,
      coverImage: p.coverImage
    }))
  });
});

// ==================== 4. 管理后台认证接口（密码校验 + 可选 2FA 二次认证） ====================
app.post('/api/admin/auth/login-step1', async (req, res) => {
  const { username, password } = req.body || {};
  if (username !== adminAuthConfig.username || hashPwd(String(password || '')) !== adminAuthConfig.passwordHash) {
    return res.status(401).json({ ok: false, message: '管理员账号或密码错误，请重新输入' });
  }

  // 若后台未开启二次认证（默认关闭），密码通过直接颁发会话 Token 登录
  if (!adminAuthConfig.require2FA) {
    const token = crypto.randomBytes(32).toString('hex');
    activeTokens.set(token, {
      username,
      role: 'super_admin',
      loginAt: nowStr(),
      expiresAt: Date.now() + 12 * 3600 * 1000
    });
    addAudit(username, 'ADMIN_LOGIN', '通过账号密码安全登录管理后台');
    return res.json({
      ok: true,
      require2FA: false,
      token,
      username,
      role: 'super_admin',
      message: '登录成功'
    });
  }

  // 已主动开启二次认证：生成 6 位动态安全码并通过短信通道下发（绝不返回给前端明文显示）
  const challengeId = crypto.randomBytes(16).toString('hex');
  const code = String(Math.floor(100000 + Math.random() * 900000));
  pending2FA.set(challengeId, { code, expiresAt: Date.now() + 5 * 60 * 1000, username });

  await sendVerificationSms(adminAuthConfig.adminPhone, 'security', runtimeSettings.smsConfig);
  console.log(`[Aikstar Admin 2FA] 管理员 ${username} 二次验证码已生成并通过 ${runtimeSettings.smsConfig.activeProvider} 下发至 ${maskPhone(adminAuthConfig.adminPhone)}`);

  res.json({
    ok: true,
    require2FA: true,
    challengeId,
    maskedAdminPhone: maskPhone(adminAuthConfig.adminPhone),
    message: `密码验证通过，6 位二次验证码已发送至绑定手机 ${maskPhone(adminAuthConfig.adminPhone)}`
  });
});

app.post('/api/admin/auth/verify-2fa', (req, res) => {
  const { challengeId, code } = req.body || {};
  const item = pending2FA.get(String(challengeId || ''));
  if (!item || Date.now() > item.expiresAt) {
    return res.status(401).json({ ok: false, message: '二次认证已超时，请重新输入密码登录' });
  }
  if (String(code).trim() !== item.code) {
    return res.status(401).json({ ok: false, message: '二次认证验证码错误' });
  }

  pending2FA.delete(String(challengeId));
  const token = crypto.randomBytes(32).toString('hex');
  activeTokens.set(token, {
    username: item.username,
    role: 'super_admin',
    loginAt: nowStr(),
    expiresAt: Date.now() + 12 * 3600 * 1000
  });
  addAudit(item.username, 'ADMIN_LOGIN_2FA', '通过账号密码 + 二次认证安全登录管理后台');

  res.json({ ok: true, token, username: item.username, role: 'super_admin' });
});

app.post('/api/admin/auth/change-password', requireAdminAuth, (req, res) => {
  const { oldPassword, newPassword, adminPhone, require2FA } = req.body || {};
  if (newPassword && (!oldPassword || hashPwd(String(oldPassword)) !== adminAuthConfig.passwordHash)) {
    return res.status(400).json({ ok: false, message: '修改密码需先正确输入原密码' });
  }
  if (newPassword && String(newPassword).length >= 6) {
    adminAuthConfig.passwordHash = hashPwd(String(newPassword));
  }
  if (adminPhone && /^1\d{10}$/.test(String(adminPhone))) {
    adminAuthConfig.adminPhone = String(adminPhone);
  }
  if (typeof require2FA === 'boolean') {
    adminAuthConfig.require2FA = require2FA;
  }
  addAudit(
    (req as any).adminUser.username,
    'UPDATE_ADMIN_SECURITY',
    `二次认证:${adminAuthConfig.require2FA ? '已开启' : '已关闭'} | 绑定手机:${maskPhone(adminAuthConfig.adminPhone)}`
  );
  res.json({ ok: true, require2FA: adminAuthConfig.require2FA, message: '管理员安全设置已保存并立即生效' });
});

// ==================== 5. 统一管理后台全量数据与管理 API（全部受登录+2FA保护） ====================
app.get('/api/admin/dashboard', requireAdminAuth, (_req, res) => {
  const totalProductViews = PRESET_PRODUCTS.reduce((acc, p) => acc + p.viewCount, 0);
  const totalShares = PRESET_PRODUCTS.reduce((acc, p) => acc + p.shareCount, 0);
  const totalDownloads = distributions.reduce((acc, d) => acc + d.downloadCount, 0);

  res.json({
    kpis: {
      totalSiteVisits,
      uniqueVisitors: uniqueIps.size + 412,
      totalProducts: PRESET_PRODUCTS.length,
      totalProductViews,
      totalShares,
      totalLeads: crmLeads.length,
      totalOrders: ordersStore.length,
      totalDownloads
    },
    funnel: [
      { stage: '全端商品浏览', count: totalProductViews },
      { stage: '短视频播放', count: Math.round(totalProductViews * 0.42) },
      { stage: '高定选配估价', count: Math.round(totalProductViews * 0.14) },
      { stage: '一键分享裂变', count: totalShares },
      { stage: '量尺预约/线索', count: crmLeads.length + 186 },
      { stage: '订单成交', count: ordersStore.length + 42 }
    ],
    visitLogs: visitLogs.slice(0, 50),
    products: PRESET_PRODUCTS,
    leads: crmLeads.map((l) => ({ ...l, phone: maskPhone(l.phone) })),
    orders: ordersStore.map((o) => ({ ...o, userPhone: maskPhone(o.userPhone) })),
    legalDocuments: LEGAL_DOCUMENTS,
    smsLogs: smsLogs.slice(0, 30),
    auditLogs: auditLogs.slice(0, 30),
    settings: runtimeSettings,
    securityInfo: {
      username: adminAuthConfig.username,
      maskedAdminPhone: maskPhone(adminAuthConfig.adminPhone),
      require2FA: adminAuthConfig.require2FA
    },
    distributions
  });
});

// 查看线索明文手机号（强制写审计日志）
app.post('/api/admin/leads/:id/reveal-phone', requireAdminAuth, (req, res) => {
  const lead = crmLeads.find((l) => l.id === Number(req.params.id));
  if (!lead) return res.status(404).json({ ok: false, message: '线索不存在' });
  addAudit((req as any).adminUser.username, 'REVEAL_LEAD_PHONE', `查看线索 ${lead.leadNo} (${lead.customerName}) 完整手机号`);
  res.json({ ok: true, phone: lead.phone });
});

// 更新预约量尺线索状态与跟进备注
app.patch('/api/admin/leads/:id', requireAdminAuth, (req, res) => {
  const lead = crmLeads.find((l) => l.id === Number(req.params.id));
  if (!lead) return res.status(404).json({ ok: false, message: '线索不存在' });
  if (req.body.status) lead.status = String(req.body.status);
  if (req.body.remark !== undefined) lead.remark = String(req.body.remark);
  if (req.body.assignedDesigner) lead.assignedDesigner = String(req.body.assignedDesigner);
  addAudit((req as any).adminUser.username, 'UPDATE_LEAD', `更新线索 ${lead.leadNo} 状态为 ${lead.status}`);
  res.json({ ok: true, lead: { ...lead, phone: maskPhone(lead.phone) } });
});

// 推进订单生产与交付节点
app.patch('/api/admin/orders/:orderNo', requireAdminAuth, (req, res) => {
  const order = ordersStore.find((o) => o.orderNo === req.params.orderNo);
  if (!order) return res.status(404).json({ ok: false, message: '订单不存在' });
  if (req.body.productionNode) order.productionNode = String(req.body.productionNode);
  if (req.body.status) order.status = req.body.status;
  addAudit((req as any).adminUser.username, 'UPDATE_ORDER', `推进订单 ${order.orderNo} 节点至 ${order.productionNode}`);
  res.json({ ok: true, order });
});

// 商品全量可视化 CRUD（新增 / 完整编辑 / 删除）
app.post('/api/admin/products', requireAdminAuth, (req, res) => {
  const b = req.body || {};
  if (!b.title || !b.basePrice) return res.status(400).json({ ok: false, message: '请填写商品名称与基准价' });
  const nextId = PRESET_PRODUCTS.reduce((m, p) => Math.max(m, p.id), 0) + 1;
  const newProd = {
    id: nextId,
    skuCode: b.skuCode || `AK-CU-${String(nextId).padStart(3, '0')}`,
    slug: b.slug || `custom-product-${nextId}`,
    title: String(b.title),
    subtitle: String(b.subtitle || '意式极简高端定制款 · 支持多尺寸与环保材质选配'),
    spaceCode: b.spaceCode || 'living',
    spaceName: b.spaceName || '客厅空间',
    styleCode: b.styleCode || 'italian_minimal',
    styleName: b.styleName || '意式极简',
    categoryName: b.categoryName || '极简家具',
    mode: b.mode || 'customizable',
    basePrice: Number(b.basePrice),
    priceUnit: b.priceUnit || '套',
    depositRate: 0.3,
    coverImage: b.coverImage || 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85',
    galleryImages: Array.isArray(b.galleryImages) && b.galleryImages.length > 0 ? b.galleryImages : [b.coverImage || 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85'],
    videos: [{ url: b.videoUrl || 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', poster: b.coverImage || '', title: '实拍展示视频', duration: '00:40' }],
    specs: { '工艺标准': 'Aikstar 极简高定工艺', '质保': '3 年质保' },
    standards: ['GB/T 39600-2021 ENF 环保标准', 'GB 18584-2024 有害物质限量达标'],
    bespokeDimensions: [{ label: '标准定制规格', delta: 0 }, { label: '加大高定规格', delta: 1800 }],
    isFeatured: Boolean(b.isFeatured),
    shareCount: 0,
    viewCount: 1
  };
  PRESET_PRODUCTS.unshift(newProd as any);
  addAudit((req as any).adminUser.username, 'CREATE_PRODUCT', `新增商品 ${newProd.skuCode} (${newProd.title})`);
  res.json({ ok: true, product: newProd, message: '新商品已发布并实时同步至全端' });
});

app.patch('/api/admin/products/:id', requireAdminAuth, (req, res) => {
  const p = PRESET_PRODUCTS.find((item) => item.id === Number(req.params.id));
  if (!p) return res.status(404).json({ ok: false, message: '商品不存在' });
  const b = req.body || {};
  if (b.title) p.title = String(b.title);
  if (b.subtitle !== undefined) p.subtitle = String(b.subtitle);
  if (b.basePrice !== undefined) p.basePrice = Number(b.basePrice);
  if (b.priceUnit) p.priceUnit = String(b.priceUnit);
  if (b.spaceCode) p.spaceCode = b.spaceCode;
  if (b.spaceName) p.spaceName = String(b.spaceName);
  if (b.styleCode) p.styleCode = b.styleCode;
  if (b.styleName) p.styleName = String(b.styleName);
  if (b.coverImage) {
    p.coverImage = String(b.coverImage);
    if (!p.galleryImages.includes(p.coverImage)) p.galleryImages.unshift(p.coverImage);
  }
  if (b.isFeatured !== undefined) p.isFeatured = Boolean(b.isFeatured);
  addAudit((req as any).adminUser.username, 'UPDATE_PRODUCT', `更新商品 ${p.skuCode} (${p.title}) ¥${p.basePrice}`);
  res.json({ ok: true, product: p, message: '商品信息已更新并实时同步全端' });
});

app.delete('/api/admin/products/:id', requireAdminAuth, (req, res) => {
  const idx = PRESET_PRODUCTS.findIndex((item) => item.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ ok: false, message: '商品不存在' });
  const [removed] = PRESET_PRODUCTS.splice(idx, 1);
  addAudit((req as any).adminUser.username, 'DELETE_PRODUCT', `删除商品 ${removed.skuCode} (${removed.title})`);
  res.json({ ok: true, message: '商品已删除' });
});

// 官网可视化排版与主题皮肤保存
app.put('/api/admin/layout', requireAdminAuth, (req, res) => {
  if (req.body) {
    Object.assign(runtimeSettings.layoutConfig, req.body);
  }
  addAudit(
    (req as any).adminUser.username,
    'UPDATE_PAGE_LAYOUT',
    `主题:${runtimeSettings.layoutConfig.themePreset} | 楼层顺序:${runtimeSettings.layoutConfig.sections.map((s) => s.id).join('>')}`
  );
  res.json({ ok: true, layoutConfig: runtimeSettings.layoutConfig, message: '官网可视化排版与主题皮肤已实时生效' });
});

// 在线编辑用户协议 / 隐私政策 / 家具定制国标协议
app.put('/api/admin/legal/:type', requireAdminAuth, (req, res) => {
  const type = req.params.type;
  if (!LEGAL_DOCUMENTS[type]) return res.status(404).json({ ok: false, message: '协议类型不存在' });
  const { title, version, effectiveDate, content } = req.body || {};
  if (title) LEGAL_DOCUMENTS[type].title = String(title);
  if (version) LEGAL_DOCUMENTS[type].version = String(version);
  if (effectiveDate) LEGAL_DOCUMENTS[type].effectiveDate = String(effectiveDate);
  if (content) LEGAL_DOCUMENTS[type].content = String(content);
  addAudit((req as any).adminUser.username, 'UPDATE_LEGAL_DOC', `更新法务合规文档 ${type} (${LEGAL_DOCUMENTS[type].version})`);
  res.json({ ok: true, doc: LEGAL_DOCUMENTS[type], message: '法务协议已实时更新并同步全站' });
});

// 保存系统动态域名、品牌版权、支付开关、短信配置
app.put('/api/admin/settings', requireAdminAuth, (req, res) => {
  const { domainConfig, brandInfo, paymentConfig, smsConfig } = req.body || {};
  if (domainConfig) Object.assign(runtimeSettings.domainConfig, domainConfig);
  if (brandInfo) Object.assign(runtimeSettings.brandInfo, brandInfo);
  if (paymentConfig) Object.assign(runtimeSettings.paymentConfig, paymentConfig);
  if (smsConfig) Object.assign(runtimeSettings.smsConfig, smsConfig);

  addAudit(
    (req as any).adminUser.username,
    'UPDATE_SYSTEM_SETTINGS',
    `域名:${runtimeSettings.domainConfig.primaryDomain} | 收款:${runtimeSettings.paymentConfig.enableOnlinePayment ? '开启' : '纯展示'} | 短信:${runtimeSettings.smsConfig.activeProvider}`
  );

  res.json({ ok: true, settings: runtimeSettings, message: '系统配置已实时保存并生效' });
});

const PORT = Number(process.env.API_PORT || 4000);
app.listen(PORT, () => {
  console.log(`[Aikstar API] 运行在 http://localhost:${PORT} | 主域名: ${runtimeSettings.domainConfig.primaryDomain}`);
});
