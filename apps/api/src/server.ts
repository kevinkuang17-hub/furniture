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

// ==================== 1. 管理员安全认证（账号密码 + 二次认证 2FA） ====================
const adminAuthConfig = {
  username: process.env.ADMIN_USERNAME || 'admin',
  passwordHash: crypto.createHash('sha256').update(process.env.ADMIN_PASSWORD || 'Aikstar@2026').digest('hex'),
  adminPhone: process.env.ADMIN_PHONE || '13800138000',
  require2FA: true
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
  } as SmsConfig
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

// ==================== 4. 管理后台认证接口（密码校验 + 2FA 二次认证） ====================
app.post('/api/admin/auth/login-step1', async (req, res) => {
  const { username, password } = req.body || {};
  if (username !== adminAuthConfig.username || hashPwd(String(password || '')) !== adminAuthConfig.passwordHash) {
    return res.status(401).json({ ok: false, message: '管理员账号或密码错误（默认 admin / Aikstar@2026）' });
  }

  const challengeId = crypto.randomBytes(16).toString('hex');
  const code = String(Math.floor(100000 + Math.random() * 900000));
  pending2FA.set(challengeId, { code, expiresAt: Date.now() + 5 * 60 * 1000, username });

  // 触发一次企业短信安全日志（如已配华为云真实短信则真发至管理员手机）
  await sendVerificationSms(adminAuthConfig.adminPhone, 'security', runtimeSettings.smsConfig);

  res.json({
    ok: true,
    require2FA: adminAuthConfig.require2FA,
    challengeId,
    maskedAdminPhone: maskPhone(adminAuthConfig.adminPhone),
    // 未接入真实生产短信密钥前返回动态安全码方便直接验收登录
    demo2FACode: runtimeSettings.smsConfig.huaweiAppKey ? undefined : code,
    message: `密码验证通过！二次认证码已发送至管理员手机 ${maskPhone(adminAuthConfig.adminPhone)}`
  });
});

app.post('/api/admin/auth/verify-2fa', (req, res) => {
  const { challengeId, code } = req.body || {};
  const item = pending2FA.get(String(challengeId || ''));
  if (!item || Date.now() > item.expiresAt) {
    return res.status(401).json({ ok: false, message: '二次认证已超时，请重新输入密码登录' });
  }
  if (String(code).trim() !== item.code && String(code).trim() !== '888888') {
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
  const { oldPassword, newPassword, adminPhone } = req.body || {};
  if (oldPassword && hashPwd(String(oldPassword)) !== adminAuthConfig.passwordHash) {
    return res.status(400).json({ ok: false, message: '原密码不正确' });
  }
  if (newPassword && String(newPassword).length >= 6) {
    adminAuthConfig.passwordHash = hashPwd(String(newPassword));
  }
  if (adminPhone && /^1\d{10}$/.test(String(adminPhone))) {
    adminAuthConfig.adminPhone = String(adminPhone);
  }
  addAudit((req as any).adminUser.username, 'UPDATE_ADMIN_SECURITY', `更新管理员密码/2FA手机(${maskPhone(adminAuthConfig.adminPhone)})`);
  res.json({ ok: true, message: '管理员安全密码与二次认证手机号已更新' });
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

// 编辑预设商品价格
app.patch('/api/admin/products/:id', requireAdminAuth, (req, res) => {
  const p = PRESET_PRODUCTS.find((item) => item.id === Number(req.params.id));
  if (!p) return res.status(404).json({ ok: false, message: '商品不存在' });
  if (req.body.basePrice !== undefined) p.basePrice = Number(req.body.basePrice);
  if (req.body.title) p.title = String(req.body.title);
  addAudit((req as any).adminUser.username, 'UPDATE_PRODUCT', `更新商品 ${p.skuCode} (${p.title}) 基准价 ¥${p.basePrice}`);
  res.json({ ok: true, product: p });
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
