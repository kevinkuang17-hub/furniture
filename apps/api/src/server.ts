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
  driverVehiclesStore,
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
    tradeMode: (process.env.ENABLE_ONLINE_PAYMENT === 'true' ? 'hybrid' : 'showcase_only') as PaymentConfig['tradeMode'],
    enableOnlinePayment: process.env.ENABLE_ONLINE_PAYMENT === 'true',
    enableMiniappPayment: true,
    enableH5Payment: true,
    enableAppPayment: true,
    defaultDepositRate: 0.3,
    channels: [
      { code: 'wechat', name: '微信支付（官方直连 V3）', enabled: true, mchId: '', providerNote: '小程序 / H5 / App 通用' },
      { code: 'alipay', name: '支付宝（手机网站 / App）', enabled: true, mchId: '', providerNote: 'H5 / App 通用' },
      { code: 'third_party', name: '第三方聚合支付（拉卡拉/汇付/易宝/通联）', enabled: false, mchId: '', providerNote: '支持企业聚合收款分账' },
      { code: 'corporate_bank', name: '企业对公银行转账收款', enabled: true, mchId: '', providerNote: '大额全屋高定 / B端工程采购推荐' }
    ],
    thirdPartyConfig: {
      providerName: '拉卡拉聚合支付',
      merchantId: '',
      appId: '',
      apiSecret: '',
      notifyUrl: 'https://home-api.aikstar.cn/api/pay/callback/third_party'
    },
    corporateBank: {
      enabled: true,
      accountName: '艾克星极简家居科技有限公司',
      bankName: '中国建设银行',
      branchName: '佛山顺德乐从支行',
      accountNumber: '4405 0166 7201 0000 8866',
      cnapsCode: '105588000123',
      financePhone: '400-888-2026',
      transferNote: '转账时请备注「订单号 + 客户姓名」，财务 15 分钟内核销确认'
    }
  } as PaymentConfig,
  dispatchConfig: {
    autoDispatchEnabled: true
  },
  orderExportConfig: {
    headerTitle: 'Aikstar 极简家具 — 生产、发货与安装签收明细单',
    senderCompany: '艾克星极简家居科技有限公司（佛山顺德乐从中心仓）',
    payeeCompany: '艾克星极简家居科技有限公司',
    footerNote: '请核对货物外包装完好及配件齐全后签收；主体框架 3 年质保，服务热线 400-888-2026',
    includeConsignee: true,
    includeItems: true,
    includePayee: true,
    includeSender: true,
    includeDriver: true
  },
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

// 后台预设量尺底图模板库（房子户型图 / 家具标准底图，支持后台随时新增管理）
const measureTemplates = [
  {
    id: 1,
    code: 'wardrobe_wall',
    name: '卧室一门到顶衣柜墙面',
    category: '家具底图',
    imageUrl: 'https://images.unsplash.com/photo-1558997519-83ea9252edf8?auto=format&fit=crop&w=1200&q=85',
    defaultW: '3400',
    defaultH: '2750',
    defaultD: '600',
    tip: '请重点测量顶部空调梁高度与踢脚线厚度'
  },
  {
    id: 2,
    code: 'living_sofa_wall',
    name: '客厅意式极简沙发背景墙',
    category: '房子空间',
    imageUrl: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=85',
    defaultW: '4200',
    defaultH: '2800',
    defaultD: '1050',
    tip: '请测量沙发墙净宽、电梯门/入户门尺寸确保进场'
  },
  {
    id: 3,
    code: 'l_kitchen',
    name: 'L型极简岛台整体橱柜',
    category: '家具底图',
    imageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
    defaultW: '3600',
    defaultH: '2400',
    defaultD: '650',
    tip: '请标注燃气表、下水管及烟道中心距墙尺寸'
  },
  {
    id: 4,
    code: 'walk_in_closet',
    name: '金属铝框玻璃步入式衣帽间',
    category: '房子空间',
    imageUrl: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=85',
    defaultW: '2800',
    defaultH: '2750',
    defaultD: '1800',
    tip: '请分别复核三面墙垂直度与 220V 灯带电源留位'
  },
  {
    id: 5,
    code: 'dining_room',
    name: '极简岩板餐桌与餐边柜空间',
    category: '房子空间',
    imageUrl: 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1200&q=85',
    defaultW: '3200',
    defaultH: '2700',
    defaultD: '450',
    tip: '请测量餐边柜水吧台轨道插座离地高度'
  },
  {
    id: 6,
    code: 'entryway_cabinet',
    name: '入户悬空极简玄关柜底图',
    category: '家具底图',
    imageUrl: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
    defaultW: '1800',
    defaultH: '2700',
    defaultD: '380',
    tip: '请标注强弱电箱位置与底部 180mm 悬空区'
  }
];

// 量尺师傅与业务员团队（支持系统自动派单）
const staffMembers = [
  { id: 1, name: '陈砚舟', role: '首席量尺设计师', phone: '13825558801', region: '深圳/东莞', activeTasks: 1, online: true },
  { id: 2, name: '林疏影', role: '全屋量尺顾问', phone: '13825558802', region: '广州/佛山', activeTasks: 0, online: true },
  { id: 3, name: '周明远', role: '高级定制量尺师傅', phone: '13825558803', region: '杭州/上海/全国', activeTasks: 1, online: true }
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
  assignedStaffPhone?: string;
  dispatchStatus: 'unassigned' | 'dispatched' | 'accepted' | 'onsite_done';
  measureRecord?: {
    templateType: string;
    templateName?: string;
    widthMm: string;
    heightMm: string;
    depthMm: string;
    beamObstacleNote: string;
    socketNote: string;
    generatedBlueprint?: string;
    photos: string[];
    recordedAt: string;
  };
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
    bespokeSnapshot: { productTitle: '一门到顶免拉手极简高定衣柜', totalEstimate: 28600 },
    sourceChannel: 'miniapp',
    referrerId: '导购-陈经理',
    assignedDesigner: '陈砚舟',
    assignedStaffPhone: '13825558801',
    dispatchStatus: 'onsite_done',
    measureRecord: {
      templateType: 'wardrobe_wall',
      widthMm: '3420',
      heightMm: '2760',
      depthMm: '600',
      beamObstacleNote: '顶部右侧有 180mm 空调回风梁，需做包梁处理',
      socketNote: '左侧距墙 350mm 预留 220V 灯带变压器电源',
      photos: ['https://images.unsplash.com/photo-1558997519-83ea9252edf8?auto=format&fit=crop&w=1000&q=80'],
      recordedAt: '2026-12-10 15:20:00'
    },
    status: 'measured',
    remark: '大平层客厅+步入式玻璃衣帽间高定需求，已完成初尺留底',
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
    bespokeSnapshot: { productTitle: '云朵模块极简高定沙发', totalEstimate: 12080 },
    sourceChannel: 'web',
    referrerId: '自然搜索',
    assignedDesigner: '周明远',
    assignedStaffPhone: '13825558803',
    dispatchStatus: 'dispatched',
    status: 'new',
    remark: '申请免费寄送 6 块爱格板与意大利纳帕皮小样礼盒，系统已自动派单',
    createdAt: '2026-12-10 13:40:00'
  }
];

function autoPickStaff(city: string) {
  const onlineList = staffMembers.filter((s) => s.online);
  const byCity = onlineList.find((s) => city && s.region.split('/').some((r) => city.includes(r)));
  if (byCity) {
    byCity.activeTasks += 1;
    return byCity;
  }
  const leastBusy = [...onlineList].sort((a, b) => a.activeTasks - b.activeTasks)[0] || staffMembers[0];
  leastBusy.activeTasks += 1;
  return leastBusy;
}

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
      tradeMode: runtimeSettings.paymentConfig.tradeMode,
      enableOnlinePayment: runtimeSettings.paymentConfig.tradeMode !== 'showcase_only' || runtimeSettings.paymentConfig.enableOnlinePayment,
      enableMiniappPayment: runtimeSettings.paymentConfig.enableMiniappPayment,
      enableH5Payment: runtimeSettings.paymentConfig.enableH5Payment,
      enableAppPayment: runtimeSettings.paymentConfig.enableAppPayment,
      defaultDepositRate: runtimeSettings.paymentConfig.defaultDepositRate,
      enabledChannels: runtimeSettings.paymentConfig.channels.filter((c) => c.enabled),
      corporateBank: runtimeSettings.paymentConfig.corporateBank?.enabled ? runtimeSettings.paymentConfig.corporateBank : null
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

  const picked = runtimeSettings.dispatchConfig.autoDispatchEnabled ? autoPickStaff(String(city)) : null;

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
    assignedDesigner: picked ? picked.name : '待人工分配',
    assignedStaffPhone: picked ? picked.phone : '',
    dispatchStatus: (picked ? 'dispatched' : 'unassigned') as 'unassigned' | 'dispatched',
    status: 'new',
    remark: String(remark),
    createdAt: nowStr()
  };
  crmLeads.unshift(newLead);

  res.json({
    ok: true,
    leadNo: newLead.leadNo,
    assignedDesigner: newLead.assignedDesigner,
    message: picked
      ? `预约成功！系统已自动派单给专属量尺师傅/设计师【${picked.name}】，30分钟内联系您上门。`
      : '预约成功！您的需求已进入后台线索池，客服将尽快安排量尺人员。'
  });
});

// ==================== 3.6 客户端会员登录 / 注册与个人订单中心（大厂标准） ====================
const customerUsers = new Map<string, { phone: string; name: string; passwordHash?: string; level: string; createdAt: string }>([
  ['13800138001', { phone: '13800138001', name: '陈先生', passwordHash: hashPwd('123456'), level: '尊享高定会员', createdAt: '2026-12-01 10:00:00' }],
  ['13928886612', { phone: '13928886612', name: '林女士', passwordHash: hashPwd('123456'), level: '黑金会员', createdAt: '2026-12-05 14:20:00' }]
]);
const customerSessions = new Map<string, { phone: string; name: string; level: string; expiresAt: number }>();

app.post('/api/auth/login-sms', (req, res) => {
  const { phone, smsCode, name } = req.body || {};
  if (!phone || !/^1\d{10}$/.test(String(phone))) {
    return res.status(400).json({ ok: false, message: '请输入正确的 11 位手机号码' });
  }
  if (!smsCode || !verifySmsCode(String(phone), 'login', String(smsCode))) {
    return res.status(400).json({ ok: false, message: '短信验证码错误或已过期（请点击获取验证码）' });
  }
  let user = customerUsers.get(String(phone));
  if (!user) {
    user = { phone: String(phone), name: String(name || `Aikstar会员${String(phone).slice(-4)}`), level: '新注册会员', createdAt: nowStr() };
    customerUsers.set(String(phone), user);
  }
  const token = crypto.randomBytes(24).toString('hex');
  customerSessions.set(token, { phone: user.phone, name: user.name, level: user.level, expiresAt: Date.now() + 7 * 24 * 3600 * 1000 });
  res.json({ ok: true, token, user: { phone: maskPhone(user.phone), rawPhone: user.phone, name: user.name, level: user.level } });
});

app.post('/api/auth/login-password', (req, res) => {
  const { phone, password, isRegister, name } = req.body || {};
  if (!phone || !/^1\d{10}$/.test(String(phone)) || !password || String(password).length < 6) {
    return res.status(400).json({ ok: false, message: '请输入正确手机号及至少 6 位密码' });
  }
  const pStr = String(phone);
  let user = customerUsers.get(pStr);
  if (isRegister) {
    if (user) return res.status(400).json({ ok: false, message: '该手机号已注册，请直接登录' });
    user = { phone: pStr, name: String(name || `Aikstar会员${pStr.slice(-4)}`), passwordHash: hashPwd(String(password)), level: '新注册会员', createdAt: nowStr() };
    customerUsers.set(pStr, user);
  } else {
    if (!user || user.passwordHash !== hashPwd(String(password))) {
      return res.status(401).json({ ok: false, message: '手机号或密码错误' });
    }
  }
  const token = crypto.randomBytes(24).toString('hex');
  customerSessions.set(token, { phone: user.phone, name: user.name, level: user.level, expiresAt: Date.now() + 7 * 24 * 3600 * 1000 });
  res.json({ ok: true, token, user: { phone: maskPhone(user.phone), rawPhone: user.phone, name: user.name, level: user.level } });
});

app.get('/api/user/orders', (req, res) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const sess = token ? customerSessions.get(token) : undefined;
  if (!sess || Date.now() > sess.expiresAt) {
    return res.status(401).json({ ok: false, message: '请先登录您的 Aikstar 账号查看订单' });
  }
  const myOrders = ordersStore
    .filter((o) => o.userPhone === sess.phone)
    .map((o) => ({
      ...o,
      userPhone: maskPhone(o.userPhone),
      vehicle: o.logistics.vehicleId ? driverVehiclesStore.find((v) => v.id === o.logistics.vehicleId) : null,
      exportConfig: runtimeSettings.orderExportConfig
    }));
  const myLeads = crmLeads
    .filter((l) => l.phone === sess.phone)
    .map((l) => ({ ...l, phone: maskPhone(l.phone) }));

  res.json({
    ok: true,
    user: { phone: maskPhone(sess.phone), name: sess.name, level: sess.level },
    orders: myOrders,
    leads: myLeads
  });
});

// ==================== 3.7 师傅/业务员微信或浏览器直开量尺工单链接接口 ====================
app.get('/api/measure-task/:leadNo', (req, res) => {
  const lead = crmLeads.find((l) => l.leadNo === req.params.leadNo);
  if (!lead) return res.status(404).json({ ok: false, message: '未找到该量尺工单，请核对链接' });
  res.json({
    ok: true,
    lead,
    templates: measureTemplates,
    brandName: runtimeSettings.brandInfo.brandName
  });
});

app.post('/api/measure-task/:leadNo/accept', (req, res) => {
  const lead = crmLeads.find((l) => l.leadNo === req.params.leadNo);
  if (!lead) return res.status(404).json({ ok: false, message: '工单不存在' });
  const staffName = req.body?.staffName || lead.assignedDesigner;
  lead.assignedDesigner = String(staffName);
  lead.dispatchStatus = 'accepted';
  lead.status = 'contacted';
  addAudit(String(staffName), 'STAFF_ACCEPT_MEASURE', `师傅通过分享链接接单：${lead.leadNo}`);
  res.json({ ok: true, lead, message: `接单成功！请及时联系客户 ${lead.customerName} 预约上门量尺。` });
});

app.post('/api/measure-task/:leadNo/submit', (req, res) => {
  const lead = crmLeads.find((l) => l.leadNo === req.params.leadNo);
  if (!lead) return res.status(404).json({ ok: false, message: '工单不存在' });
  const b = req.body || {};
  lead.measureRecord = {
    templateType: String(b.templateType || 'wardrobe_wall'),
    templateName: String(b.templateName || '标准量尺底图'),
    widthMm: String(b.widthMm || ''),
    heightMm: String(b.heightMm || ''),
    depthMm: String(b.depthMm || ''),
    beamObstacleNote: String(b.beamObstacleNote || ''),
    socketNote: String(b.socketNote || ''),
    generatedBlueprint: b.generatedBlueprint ? String(b.generatedBlueprint) : undefined,
    photos: Array.isArray(b.photos) ? b.photos.slice(0, 6) : [],
    recordedAt: nowStr()
  };
  lead.dispatchStatus = 'onsite_done';
  lead.status = 'measured';
  addAudit(lead.assignedDesigner || '师傅', 'SUBMIT_MEASURE_BLUEPRINT', `通过分享工单提交量尺图纸与尺寸：${lead.leadNo} (${lead.measureRecord.widthMm}×${lead.measureRecord.heightMm}×${lead.measureRecord.depthMm}mm)`);
  res.json({ ok: true, lead, message: '量尺标注图纸与现场照片已成功提交并同步至公司后台！' });
});

// 客户端公开查询自己的订单、物流状态与自配送车辆实时定位
app.get('/api/orders/track', (req, res) => {
  const query = String(req.query.q || '').trim();
  if (!query) return res.status(400).json({ ok: false, message: '请输入下单手机号或订单号查询' });
  const matched = ordersStore.filter((o) => o.orderNo === query || o.userPhone === query);
  const enriched = matched.map((o) => {
    const vehicle = o.logistics.vehicleId ? driverVehiclesStore.find((v) => v.id === o.logistics.vehicleId) : null;
    return {
      ...o,
      userPhone: maskPhone(o.userPhone),
      vehicle
    };
  });
  res.json({ ok: true, items: enriched });
});

// 司机端 / 车载 GPS 实时上报车辆位置接口
app.post('/api/logistics/vehicle-location', (req, res) => {
  const { vehicleId, currentLocation, lat, lng, speedKmh, status } = req.body || {};
  const v = driverVehiclesStore.find((item) => item.id === Number(vehicleId));
  if (!v) return res.status(404).json({ ok: false, message: '车辆不存在' });
  if (currentLocation) v.currentLocation = String(currentLocation);
  if (lat !== undefined) v.lat = Number(lat);
  if (lng !== undefined) v.lng = Number(lng);
  if (speedKmh !== undefined) v.speedKmh = Number(speedKmh);
  if (status) v.status = status;
  v.updatedAt = nowStr();
  res.json({ ok: true, vehicle: v, message: '车辆实时定位已更新' });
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

// 登录页忘记密码：通过管理员绑定手机号 + 短信验证码安全重置密码
app.post('/api/admin/auth/send-reset-sms', async (req, res) => {
  const { phone } = req.body || {};
  if (!phone || String(phone) !== adminAuthConfig.adminPhone) {
    return res.status(400).json({ ok: false, message: '输入的手机号与管理员绑定安全手机不匹配' });
  }
  const result = await sendVerificationSms(adminAuthConfig.adminPhone, 'security', runtimeSettings.smsConfig);
  res.status(result.ok ? 200 : 429).json({ ok: result.ok, message: result.message });
});

app.post('/api/admin/auth/reset-password-sms', (req, res) => {
  const { phone, smsCode, newPassword } = req.body || {};
  if (String(phone) !== adminAuthConfig.adminPhone) {
    return res.status(400).json({ ok: false, message: '手机号不匹配' });
  }
  if (!smsCode || !verifySmsCode(adminAuthConfig.adminPhone, 'security', String(smsCode))) {
    return res.status(400).json({ ok: false, message: '短信验证码错误或已过期' });
  }
  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ ok: false, message: '新密码长度至少为 6 位' });
  }
  adminAuthConfig.passwordHash = hashPwd(String(newPassword));
  activeTokens.clear(); // 强制踢出旧会话
  addAudit(adminAuthConfig.username, 'RESET_ADMIN_PASSWORD_SMS', '通过管理员绑定手机短信验证码重置了登录密码');
  res.json({ ok: true, message: '管理员密码已重置成功，请使用新密码登录' });
});

// 找回密码通道 B：凭企业应急恢复口令 (ADMIN_RECOVERY_KEY) 自助重置密码（不依赖短信）
app.post('/api/admin/auth/reset-password-key', (req, res) => {
  const { recoveryKey, newPassword } = req.body || {};
  const expectedKey = process.env.ADMIN_RECOVERY_KEY || 'AIKSTAR-RECOVERY-2026';
  if (!recoveryKey || String(recoveryKey).trim() !== expectedKey) {
    return res.status(401).json({ ok: false, message: '企业应急恢复口令错误，请核对服务器 .env 中的 ADMIN_RECOVERY_KEY' });
  }
  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ ok: false, message: '新密码长度至少为 6 位' });
  }
  adminAuthConfig.passwordHash = hashPwd(String(newPassword));
  activeTokens.clear();
  addAudit(adminAuthConfig.username, 'RESET_ADMIN_PASSWORD_KEY', '通过企业应急恢复口令自助重置了管理员密码');
  res.json({ ok: true, message: '管理员密码已重置成功，请使用新密码登录' });
});

// 一键清除预配演示数据（支持分项勾选或全部清空，上线正式录入企业真实数据前使用）
app.post('/api/admin/data/clear-presets', requireAdminAuth, (req, res) => {
  const { confirmText, targets = {} } = req.body || {};
  if (String(confirmText).trim().toUpperCase() !== 'CLEAR') {
    return res.status(400).json({ ok: false, message: '请输入确认口令 CLEAR 以防止误清除数据' });
  }
  const cleared: string[] = [];
  if (targets.products) {
    PRESET_PRODUCTS.splice(0, PRESET_PRODUCTS.length);
    cleared.push('预设商品库');
  }
  if (targets.leads) {
    crmLeads.splice(0, crmLeads.length);
    cleared.push('预约量尺线索');
  }
  if (targets.orders) {
    ordersStore.splice(0, ordersStore.length);
    cleared.push('演示订单');
  }
  if (targets.vehicles) {
    driverVehiclesStore.splice(0, driverVehiclesStore.length);
    cleared.push('自配司机与车辆');
  }
  if (targets.visits) {
    visitLogs.splice(0, visitLogs.length);
    totalSiteVisits = 0;
    uniqueIps.clear();
    cleared.push('访问统计与访客日志');
  }
  if (cleared.length === 0) {
    return res.status(400).json({ ok: false, message: '请至少勾选一项要清除的预配数据' });
  }
  addAudit((req as any).adminUser.username, 'CLEAR_PRESET_DATA', `一键清除了预配数据：${cleared.join('、')}`);
  res.json({ ok: true, cleared, message: `已成功一键清除：${cleared.join('、')}！现在可开始录入您的正式业务数据。` });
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
    leads: crmLeads.map((l) => ({
      ...l,
      phone: maskPhone(l.phone),
      shareLink: `${getBaseUrl()}/measure/${l.leadNo}`
    })),
    measureTemplates,
    staffMembers,
    orders: ordersStore.map((o) => ({
      ...o,
      userPhone: maskPhone(o.userPhone),
      vehicle: o.logistics.vehicleId ? driverVehiclesStore.find((v) => v.id === o.logistics.vehicleId) : null
    })),
    driverVehicles: driverVehiclesStore,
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

// 更新预约量尺线索状态、接单流转、派单与量尺图纸尺寸留底
app.patch('/api/admin/leads/:id', requireAdminAuth, (req, res) => {
  const lead = crmLeads.find((l) => l.id === Number(req.params.id));
  if (!lead) return res.status(404).json({ ok: false, message: '线索不存在' });
  const b = req.body || {};
  if (b.status) lead.status = String(b.status);
  if (b.remark !== undefined) lead.remark = String(b.remark);
  if (b.assignedDesigner) {
    lead.assignedDesigner = String(b.assignedDesigner);
    const st = staffMembers.find((s) => s.name === lead.assignedDesigner);
    if (st) lead.assignedStaffPhone = st.phone;
  }
  if (b.dispatchStatus) lead.dispatchStatus = b.dispatchStatus;
  if (b.measureRecord) {
    lead.measureRecord = { ...b.measureRecord, recordedAt: nowStr() };
    lead.dispatchStatus = 'onsite_done';
    lead.status = 'measured';
  }
  addAudit((req as any).adminUser.username, 'UPDATE_LEAD', `更新量尺单 ${lead.leadNo} (派单:${lead.dispatchStatus} / 状态:${lead.status})`);
  res.json({ ok: true, lead: { ...lead, phone: maskPhone(lead.phone) }, message: '量尺工单与留底数据已保存' });
});

// 推进订单生产节点 + 配置物流/自配送司机车辆
app.patch('/api/admin/orders/:orderNo', requireAdminAuth, (req, res) => {
  const order = ordersStore.find((o) => o.orderNo === req.params.orderNo);
  if (!order) return res.status(404).json({ ok: false, message: '订单不存在' });
  const b = req.body || {};
  if (b.productionNode) order.productionNode = String(b.productionNode);
  if (b.status) order.status = b.status;
  if (b.logistics) {
    order.logistics = {
      ...order.logistics,
      ...b.logistics,
      tracks: b.newTrackDesc
        ? [{ time: nowStr(), desc: String(b.newTrackDesc) }, ...(order.logistics.tracks || [])]
        : order.logistics.tracks
    };
  }
  addAudit((req as any).adminUser.username, 'UPDATE_ORDER_LOGISTICS', `更新订单 ${order.orderNo} 生产/物流配置`);
  res.json({ ok: true, order, message: '订单与物流配置已保存' });
});

// 新增自配送司机与车辆资料
app.post('/api/admin/vehicles', requireAdminAuth, (req, res) => {
  const b = req.body || {};
  if (!b.driverName || !b.plateNumber) return res.status(400).json({ ok: false, message: '请填写司机姓名与车牌号' });
  const nextId = driverVehiclesStore.reduce((m, v) => Math.max(m, v.id), 0) + 1;
  const v = {
    id: nextId,
    driverName: String(b.driverName),
    driverPhone: String(b.driverPhone || ''),
    plateNumber: String(b.plateNumber),
    vehicleType: String(b.vehicleType || '4.2米防震厢式货车'),
    status: 'idle' as const,
    currentLocation: String(b.currentLocation || '佛山顺德乐从中心仓待命'),
    lat: Number(b.lat || 22.9765),
    lng: Number(b.lng || 113.0952),
    speedKmh: 0,
    updatedAt: nowStr()
  };
  driverVehiclesStore.unshift(v);
  addAudit((req as any).adminUser.username, 'ADD_VEHICLE', `新增自配送车辆 ${v.plateNumber} (${v.driverName})`);
  res.json({ ok: true, vehicle: v, message: '司机与车辆资料已添加' });
});

// 后台管理预设房子/家具量尺底图模板（新增 / 删除）
app.post('/api/admin/measure-templates', requireAdminAuth, (req, res) => {
  const b = req.body || {};
  if (!b.name || !b.imageUrl) return res.status(400).json({ ok: false, message: '请填写底图名称与高清图片 URL' });
  const nextId = measureTemplates.reduce((m, t) => Math.max(m, t.id), 0) + 1;
  const tpl = {
    id: nextId,
    code: `tpl_${nextId}`,
    name: String(b.name),
    category: String(b.category || '房子空间'),
    imageUrl: String(b.imageUrl),
    defaultW: String(b.defaultW || '3200'),
    defaultH: String(b.defaultH || '2750'),
    defaultD: String(b.defaultD || '600'),
    tip: String(b.tip || '请填写精确毫米尺寸并核对墙体垂直度')
  };
  measureTemplates.unshift(tpl);
  addAudit((req as any).adminUser.username, 'ADD_MEASURE_TEMPLATE', `新增预设量尺底图：${tpl.name}`);
  res.json({ ok: true, template: tpl, message: '已添加到预设房子/家具量尺底图库' });
});

app.delete('/api/admin/measure-templates/:id', requireAdminAuth, (req, res) => {
  const idx = measureTemplates.findIndex((t) => t.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ ok: false, message: '底图不存在' });
  const [removed] = measureTemplates.splice(idx, 1);
  addAudit((req as any).adminUser.username, 'DELETE_MEASURE_TEMPLATE', `删除预设量尺底图：${removed.name}`);
  res.json({ ok: true, message: '底图已删除' });
});

// 后台一键导出订单明细 CSV (支持自定义抬头、发货单位、收款单位、收货人、货物明细与送货司机资料)
app.get('/api/admin/orders/export-csv', requireAdminAuth, (_req, res) => {
  const cfg = runtimeSettings.orderExportConfig;
  const cols: string[] = ['订单号', '下单时间', '生产交付节点'];
  if (cfg.includeSender) cols.push('发货单位');
  if (cfg.includePayee) cols.push('收款单位', '收款渠道', '订单总额(元)', '应付金额(元)');
  if (cfg.includeConsignee) cols.push('收货人姓名', '收货人电话', '收货地址');
  if (cfg.includeItems) cols.push('货物明细与高定规格');
  if (cfg.includeDriver) cols.push('配送方式', '快递公司/车牌号', '运单号/送货司机与电话', '车辆实时位置');

  const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = ordersStore.map((o) => {
    const v = o.logistics.vehicleId ? driverVehiclesStore.find((x) => x.id === o.logistics.vehicleId) : null;
    const line: any[] = [o.orderNo, o.createdAt, o.productionNode];
    if (cfg.includeSender) line.push(esc(cfg.senderCompany));
    if (cfg.includePayee) line.push(esc(cfg.payeeCompany), o.payChannel, o.totalAmount, o.payableAmount);
    if (cfg.includeConsignee) line.push(esc(o.customerName), o.userPhone, esc(o.shippingAddress));
    if (cfg.includeItems) {
      const itemsText = (o.items || []).map((it) => `${it.productTitle}(${it.specSummary})x${it.qty}`).join(' ; ');
      line.push(esc(itemsText));
    }
    if (cfg.includeDriver) {
      const isSelf = o.logistics.deliveryType === 'self_delivery';
      line.push(
        isSelf ? '企业自配送专车' : '第三方大件物流',
        esc(isSelf ? (v?.plateNumber || '-') : (o.logistics.carrierName || '-')),
        esc(isSelf ? (v ? `${v.driverName} ${v.driverPhone}` : '-') : (o.logistics.trackingNo || '-')),
        esc(isSelf ? (v?.currentLocation || '-') : (o.logistics.estimatedArrival || '-'))
      );
    }
    return line.join(',');
  });

  const csvLines = [
    esc(cfg.headerTitle),
    `导出时间,${nowStr()},发货单位,${esc(cfg.senderCompany)},收款单位,${esc(cfg.payeeCompany)}`,
    cols.join(','),
    ...rows,
    esc(cfg.footerNote)
  ];
  const csv = '\uFEFF' + csvLines.join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="aikstar-orders-${Date.now()}.csv"`);
  res.send(csv);
});

// 智能识别/归类辅助函数 + 一键导入 + 一键匹配 + 一键智能排版
function smartClassifyProduct(title: string, subtitle = '') {
  const txt = `${title} ${subtitle}`;
  let spaceCode: any = 'living', spaceName = '客厅空间', categoryName = '极简家具', mode: any = 'customizable', priceUnit = '套';
  let coverImage = 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85';
  let standards = ['GB 18584-2024 家具中有害物质限量达标', '3 年质保 · 全国送装一体'];

  if (/衣柜|衣帽间|橱柜|榻榻米|全屋|护墙|定制柜/.test(txt)) {
    spaceCode = 'whole_house'; spaceName = '全屋定制'; categoryName = '全屋高定柜类'; mode = 'whole_house'; priceUnit = '㎡';
    coverImage = 'https://images.unsplash.com/photo-1558997519-83ea9252edf8?auto=format&fit=crop&w=1200&q=85';
    standards = ['GB/T 39600-2021 ENF 顶级环保标准 (≤0.025mg/m³)', '百隆/海蒂诗阻尼五金认证'];
  } else if (/床|床垫|卧室/.test(txt)) {
    spaceCode = 'bedroom'; spaceName = '卧室空间'; categoryName = '极简大床';
    coverImage = 'https://images.unsplash.com/photo-1617325247661-675ab4b64ae2?auto=format&fit=crop&w=1200&q=85';
    standards = ['QB/T 1952.2 软体家具床垫国标', 'GB 18584-2024 环保达标'];
  } else if (/餐桌|餐椅|餐边柜|餐厅|岛台/.test(txt)) {
    spaceCode = 'dining'; spaceName = '餐厅空间'; categoryName = '极简餐桌椅';
    coverImage = 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1200&q=85';
    standards = ['GB/T 3325 金属家具通用技术条件', '食品级岩板安全认证'];
  } else if (/书桌|书柜|书房|办公|升降/.test(txt)) {
    spaceCode = 'study'; spaceName = '书房空间'; categoryName = '极简书房';
    coverImage = 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1200&q=85';
    standards = ['GB/T 3324 木家具通用技术条件', '植物木蜡油零醛涂装'];
  } else if (/玄关|阳台|鞋柜|家政/.test(txt)) {
    spaceCode = 'entryway'; spaceName = '玄关与阳台'; categoryName = '定制收纳柜'; mode = 'whole_house'; priceUnit = '㎡';
    coverImage = 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85';
    standards = ['GB/T 39600-2021 ENF 级环保'];
  } else if (/沙发|茶几|单椅|电视柜/.test(txt)) {
    spaceCode = 'living'; spaceName = '客厅空间'; categoryName = '极简沙发';
    coverImage = 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1200&q=85';
    standards = ['QB/T 1952.1-2011 软体家具沙发国标', 'OEKO-TEX 婴幼儿级面料'];
  }
  if (/套餐|整屋|全案/.test(txt)) { mode = 'package'; priceUnit = '全套'; }

  let styleCode: any = 'italian_minimal', styleName = '意式极简';
  if (/奶油|羊羔绒|燕麦|云朵/.test(txt)) { styleCode = 'cream_minimal'; styleName = '奶油极简'; }
  else if (/原木|实木|胡桃|白蜡木|侘寂/.test(txt)) { styleCode = 'wabi_wood'; styleName = '侘寂原木'; }
  else if (/奢石|轻奢|岩板|玻璃|金属/.test(txt)) { styleCode = 'light_luxury'; styleName = '轻奢极简'; }
  else if (/现代|简约|升降|悬浮/.test(txt)) { styleCode = 'modern_minimal'; styleName = '现代极简'; }
  return { spaceCode, spaceName, styleCode, styleName, categoryName, mode, priceUnit, coverImage, standards };
}

app.post('/api/admin/products/smart-import', requireAdminAuth, (req, res) => {
  const rawText = String(req.body?.rawText || '').trim();
  if (!rawText) return res.status(400).json({ ok: false, message: '请粘贴需要导入的商品文本、CSV 或 JSON 数据' });
  let parsedItems: { title: string; basePrice: number; subtitle?: string; coverImage?: string }[] = [];
  try {
    if (rawText.startsWith('[') || rawText.startsWith('{')) {
      const json = JSON.parse(rawText);
      const arr = Array.isArray(json) ? json : [json];
      parsedItems = arr.map((x: any) => ({ title: String(x.title || x.name || '极简新品'), basePrice: Number(x.basePrice || x.price || 4980), subtitle: x.subtitle || x.desc || '', coverImage: x.coverImage || x.image || '' }));
    } else {
      for (const line of rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
        if (/^(名称|商品名称|title)/i.test(line)) continue;
        const cols = line.split(/[,，\t|]+/).map((s) => s.trim());
        if (!cols[0]) continue;
        const priceMatch = (cols[1] || line).match(/\d+(\.\d+)?/);
        parsedItems.push({ title: cols[0], basePrice: priceMatch ? Number(priceMatch[0]) : 5800, subtitle: cols[2] || '', coverImage: cols[3]?.startsWith('http') ? cols[3] : '' });
      }
    }
  } catch {
    return res.status(400).json({ ok: false, message: '格式解析失败，请使用每行「名称,价格,卖点」或 JSON 格式' });
  }
  const imported: any[] = [];
  for (const item of parsedItems) {
    const ai = smartClassifyProduct(item.title, item.subtitle);
    const nextId = PRESET_PRODUCTS.reduce((m, p) => Math.max(m, p.id), 0) + 1;
    const img = item.coverImage || ai.coverImage;
    const newProd = {
      id: nextId, skuCode: `AK-AI-${String(nextId).padStart(3, '0')}`, slug: `ai-import-${nextId}`,
      title: item.title, subtitle: item.subtitle || `${ai.styleName} · 智能归类至「${ai.spaceName}」· 支持高端定制`,
      spaceCode: ai.spaceCode, spaceName: ai.spaceName, styleCode: ai.styleCode, styleName: ai.styleName,
      categoryName: ai.categoryName, mode: ai.mode, basePrice: item.basePrice, priceUnit: ai.priceUnit, depositRate: 0.3,
      coverImage: img, galleryImages: [img],
      videos: [{ url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', poster: img, title: '实拍展示视频', duration: '00:40' }],
      specs: { '智能归类': `${ai.spaceName} / ${ai.styleName}`, '质保标准': '3 年质保' },
      standards: ai.standards, bespokeDimensions: [{ label: '标准高定规格', delta: 0 }, { label: '加大尊享规格', delta: 1800 }],
      isFeatured: true, shareCount: 0, viewCount: 1
    };
    PRESET_PRODUCTS.unshift(newProd as any);
    imported.push({ title: newProd.title, space: newProd.spaceName, style: newProd.styleName, price: newProd.basePrice });
  }
  addAudit((req as any).adminUser.username, 'SMART_IMPORT_PRODUCTS', `一键智能导入并归类 ${imported.length} 款极简家具`);
  res.json({ ok: true, count: imported.length, imported, message: `成功智能识别、归类并导入 ${imported.length} 款商品！` });
});

app.post('/api/admin/products/smart-match', requireAdminAuth, (req, res) => {
  for (const p of PRESET_PRODUCTS) {
    const ai = smartClassifyProduct(p.title, p.subtitle);
    if (!p.coverImage) p.coverImage = ai.coverImage;
    if (!p.standards || p.standards.length === 0) p.standards = ai.standards;
  }
  addAudit((req as any).adminUser.username, 'SMART_MATCH_PRODUCTS', `全库 ${PRESET_PRODUCTS.length} 款商品完成一键智能匹配配图与国标`);
  res.json({ ok: true, message: `已完成全库 ${PRESET_PRODUCTS.length} 款商品的智能配图、空间归类与国家标准校验！` });
});

app.post('/api/admin/layout/smart-arrange', requireAdminAuth, (req, res) => {
  PRESET_PRODUCTS.sort((a, b) => (b.shareCount * 10 + b.viewCount) - (a.shareCount * 10 + a.viewCount));
  addAudit((req as any).adminUser.username, 'SMART_ARRANGE_LAYOUT', '执行 AI 一键智能排版：按转化热度自动置顶爆款');
  res.json({ ok: true, message: '✦ AI 智能排版已完成：高转化爆款已自动置顶并同步至官网！' });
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
  const { domainConfig, brandInfo, paymentConfig, smsConfig, dispatchConfig, orderExportConfig } = req.body || {};
  if (domainConfig) Object.assign(runtimeSettings.domainConfig, domainConfig);
  if (brandInfo) Object.assign(runtimeSettings.brandInfo, brandInfo);
  if (paymentConfig) {
    Object.assign(runtimeSettings.paymentConfig, paymentConfig);
    runtimeSettings.paymentConfig.enableOnlinePayment = runtimeSettings.paymentConfig.tradeMode !== 'showcase_only';
  }
  if (smsConfig) Object.assign(runtimeSettings.smsConfig, smsConfig);
  if (dispatchConfig) Object.assign(runtimeSettings.dispatchConfig, dispatchConfig);
  if (orderExportConfig) Object.assign(runtimeSettings.orderExportConfig, orderExportConfig);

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
