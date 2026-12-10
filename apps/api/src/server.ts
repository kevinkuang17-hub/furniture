import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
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

// ==================== 1. 动态站点配置中心（支持运行时修改 aikstar.cn 域名与收款开关） ====================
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

// 全端应用与分发下载中心（后台支持管理与直接下载）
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

// CRM 预约量尺 / 小样礼盒 / 招商 / 观展线索
const crmLeads: {
  id: number;
  leadNo: string;
  leadType: string;
  customerName: string;
  phone: string;
  city: string;
  areaSqm: string;
  stylePreference: string;
  bespokeSnapshot?: unknown;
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
    sourceChannel: 'miniapp',
    assignedDesigner: '陈砚舟',
    status: 'measured',
    remark: '大平层客厅+步入式玻璃衣帽间高定需求',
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
    sourceChannel: 'web',
    assignedDesigner: '林疏影',
    status: 'new',
    remark: '申请免费寄送 6 块爱格板与意大利纳帕皮小样礼盒',
    createdAt: '2026-12-10 13:40:00'
  }
];

const auditLogs: { id: number; operator: string; role: string; action: string; target: string; createdAt: string }[] = [
  { id: 1, operator: 'admin', role: 'super_admin', action: 'INIT_PRESETS', target: '24款极简家具与域名 aikstar.cn', createdAt: '2026-12-10 09:00:00' }
];

function getBaseUrl() {
  const { protocol, wwwDomain } = runtimeSettings.domainConfig;
  return `${protocol}://${wwwDomain}`;
}

// ==================== 2. 健康检查与全局站点引导接口 ====================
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

// ==================== 3. 极简家具商品、多图多视频与一键分享 ====================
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

// 沉浸式短视频逛逛流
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

// ==================== 4. 高端多样化定制实时估价引擎 ====================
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

// ==================== 5. 短信验证与防刷接口 ====================
app.post('/api/sms/send', async (req, res) => {
  const { phone, scene = 'measure' } = req.body || {};
  if (!phone || !/^1\d{10}$/.test(String(phone))) {
    return res.status(400).json({ ok: false, message: '请输入正确的 11 位中国大陆手机号' });
  }
  const result = await sendVerificationSms(String(phone), scene, runtimeSettings.smsConfig);
  res.status(result.ok ? 200 : 429).json(result);
});

// ==================== 6. 预约免费量尺 / 高定小样礼盒 / 观展 / 招商 CRM ====================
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
    referrerId: referrerId ? String(referrerId) : undefined,
    assignedDesigner: DESIGNERS[crmLeads.length % DESIGNERS.length].name,
    status: 'new',
    remark: String(remark),
    createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19)
  };
  crmLeads.unshift(newLead);

  res.json({
    ok: true,
    leadNo: newLead.leadNo,
    assignedDesigner: newLead.assignedDesigner,
    message: `预约成功！已为您分配专属极简设计师【${newLead.assignedDesigner}】，30分钟内联系您。`
  });
});

// ==================== 7. 小程序 / H5 可开关下单与多通道收款 ====================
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

// ==================== 8. 合规协议查询（用户协议 / 隐私政策 / 定制国标协议） ====================
app.get('/api/legal/:type', (req, res) => {
  const doc = LEGAL_DOCUMENTS[req.params.type];
  if (!doc) return res.status(404).json({ message: '未找到对应协议文档' });
  res.json(doc);
});

// ==================== 9. 全端应用与分发下载中心（后台一键下载 APK/小程序/H5/公众号） ====================
app.get('/api/distributions/:platform/download', (req, res) => {
  const item = distributions.find((d) => d.platform === req.params.platform);
  if (!item) return res.status(404).json({ message: '未找到对应平台分发包' });
  item.downloadCount += 1;

  // 若为微信公众号配置，直接返回标准可导入的菜单 JSON 文件供下载
  if (item.platform === 'wechat_mp') {
    const base = getBaseUrl();
    const mpJson = {
      button: [
        {
          name: '逛极简家具',
          sub_button: [
            { type: 'view', name: '品牌极简官网', url: `${base}` },
            { type: 'view', name: '产品展览馆', url: `${base}/#exhibition` },
            { type: 'view', name: '极简视频逛逛', url: `${base}/#products` }
          ]
        },
        {
          name: '高端定制',
          sub_button: [
            { type: 'view', name: '在线高定选配', url: `${base}/custom` },
            { type: 'view', name: '0元预约免费量尺', url: `${base}/custom#measure` },
            { type: 'view', name: '领材质小样礼盒', url: `${base}/custom#sample` }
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

  // 其他端返回分发包说明清单（生产环境中 nginx/OBS 直接 302 到华为云 OBS 真实 APK/IPA/ZIP 地址）
  const manifestContent = [
    `Aikstar 极简家具 — 全端分发下载包清单`,
    `平台: ${item.name} (${item.platform})`,
    `版本: v${item.version} (Build ${item.buildNumber})`,
    `当前生效主域名: ${runtimeSettings.domainConfig.primaryDomain}`,
    `聚合下载入口: ${getBaseUrl()}/download`,
    `更新说明: ${item.releaseNotes}`,
    `华为云 OBS 托管提示: 在管理后台上传正式编译的 ${item.fileName} 后，此处将自动 302 跳转高速 CDN 下载。`
  ].join('\n');

  res.setHeader('Content-Disposition', `attachment; filename="${item.fileName}.txt"`);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  return res.send(manifestContent);
});

// ==================== 10. 统一管理后台 API（BI 看板 / 脱敏线索 / 支付开关 / 短信 / 动态域名） ====================
app.get('/api/admin/dashboard', (_req, res) => {
  const totalViews = PRESET_PRODUCTS.reduce((acc, p) => acc + p.viewCount, 0);
  const totalShares = PRESET_PRODUCTS.reduce((acc, p) => acc + p.shareCount, 0);
  const totalDownloads = distributions.reduce((acc, d) => acc + d.downloadCount, 0);
  res.json({
    kpis: {
      totalProducts: PRESET_PRODUCTS.length,
      totalViews,
      totalShares,
      totalLeads: crmLeads.length,
      totalOrders: ordersStore.length,
      totalDownloads
    },
    funnel: [
      { stage: '全端商品浏览', count: totalViews },
      { stage: '短视频播放', count: Math.round(totalViews * 0.42) },
      { stage: '高定选配估价', count: Math.round(totalViews * 0.14) },
      { stage: '一键分享裂变', count: totalShares },
      { stage: '量尺预约/线索', count: crmLeads.length + 186 },
      { stage: '订单成交', count: ordersStore.length + 42 }
    ],
    leads: crmLeads.map((l) => ({ ...l, phone: maskPhone(l.phone) })),
    orders: ordersStore.map((o) => ({ ...o, userPhone: maskPhone(o.userPhone) })),
    smsLogs: smsLogs.slice(0, 20),
    auditLogs: auditLogs.slice(0, 20),
    settings: runtimeSettings,
    distributions
  });
});

app.put('/api/admin/settings', (req, res) => {
  const { domainConfig, brandInfo, paymentConfig, smsConfig } = req.body || {};
  if (domainConfig) Object.assign(runtimeSettings.domainConfig, domainConfig);
  if (brandInfo) Object.assign(runtimeSettings.brandInfo, brandInfo);
  if (paymentConfig) Object.assign(runtimeSettings.paymentConfig, paymentConfig);
  if (smsConfig) Object.assign(runtimeSettings.smsConfig, smsConfig);

  auditLogs.unshift({
    id: auditLogs.length + 1,
    operator: 'admin',
    role: 'super_admin',
    action: 'UPDATE_SYSTEM_SETTINGS',
    target: `域名:${runtimeSettings.domainConfig.primaryDomain} | 在线收款:${runtimeSettings.paymentConfig.enableOnlinePayment ? '开启' : '纯展示'} | 短信:${runtimeSettings.smsConfig.activeProvider}`,
    createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19)
  });

  res.json({ ok: true, settings: runtimeSettings, message: '系统配置已实时保存并生效' });
});

const PORT = Number(process.env.API_PORT || 4000);
app.listen(PORT, () => {
  console.log(`[Aikstar API] 运行在 http://localhost:${PORT} | 主域名: ${runtimeSettings.domainConfig.primaryDomain}`);
});
