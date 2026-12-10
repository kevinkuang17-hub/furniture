'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

interface Product {
  id: number;
  skuCode: string;
  slug: string;
  title: string;
  subtitle: string;
  spaceCode: string;
  spaceName: string;
  styleCode: string;
  styleName: string;
  categoryName: string;
  mode: string;
  basePrice: number;
  priceUnit: string;
  coverImage: string;
  galleryImages: string[];
  videos: { url: string; poster: string; title: string; duration: string }[];
  standards: string[];
  shareCount: number;
}

const THEME_STYLES: Record<string, { pageBg: string; softBg: string; cardBg: string; textMain: string; textSub: string; border: string; accent: string }> = {
  minimal_white: { pageBg: '#FFFFFF', softBg: '#F6F5F2', cardBg: '#FFFFFF', textMain: '#111111', textSub: '#4B4B4B', border: '#E5E2DC', accent: '#9E784B' },
  italian_dark: { pageBg: '#141414', softBg: '#1E1D1B', cardBg: '#22201E', textMain: '#F5F3EE', textSub: '#B8B2A8', border: '#33302C', accent: '#C8A274' },
  cream_warm: { pageBg: '#FBF8F3', softBg: '#F2E9DD', cardBg: '#FFFFFF', textMain: '#231D18', textSub: '#5C5147', border: '#E6DACA', accent: '#A67C52' },
  morandi_grey: { pageBg: '#F4F5F3', softBg: '#E7EAE5', cardBg: '#FFFFFF', textMain: '#1E231D', textSub: '#525B50', border: '#D7DDD5', accent: '#5C6658' }
};

export default function HomePage() {
  const [bootstrap, setBootstrap] = useState<any>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [activeSpace, setActiveSpace] = useState<string>('all');
  const [activeStyle, setActiveStyle] = useState<string>('all');
  const [searchKw, setSearchKw] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'hot'>('default');
  const [viewMode, setViewMode] = useState<'grid4' | 'gallery2'>('grid4');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [origin, setOrigin] = useState('https://www.aikstar.cn');

  // 弹窗状态
  const [measureOpen, setMeasureOpen] = useState(false);
  const [measureTitle, setMeasureTitle] = useState('0 元预约免费上门量尺设计');
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [shareItem, setShareItem] = useState<{ title: string; price: string; img: string; url: string; copyText: string } | null>(null);

  // 网页版统一会员登录/注册状态（与 /orders 订单中心互通）
  const [userToken, setUserToken] = useState('');
  const [userInfo, setUserInfo] = useState<{ name: string; phone: string; level: string } | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'sms' | 'password'>('sms');
  const [isRegister, setIsRegister] = useState(false);
  const [loginPhone, setLoginPhone] = useState('');
  const [loginSmsCode, setLoginSmsCode] = useState('');
  const [loginPwd, setLoginPwd] = useState('');
  const [loginName, setLoginName] = useState('');
  const [loginSmsTip, setLoginSmsTip] = useState('');
  const [loginErr, setLoginErr] = useState('');

  // AI 智能选品顾问状态
  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<{ role: 'ai' | 'user'; text: string; recs?: any[] }[]>([
    {
      role: 'ai',
      text: '您好！我是 Aikstar 极简空间 AI 选品顾问。告诉我您的户型面积、风格偏好、养宠需求或预算，我为您实时匹配专属极简方案。'
    }
  ]);

  // 预约量尺表单
  const [leadForm, setLeadForm] = useState({
    customerName: '',
    phone: '',
    smsCode: '',
    city: '',
    areaSqm: '',
    stylePreference: '意式极简',
    leadType: 'measure'
  });
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [smsTip, setSmsTip] = useState('');
  const [leadFeedback, setLeadFeedback] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
      const savedToken = localStorage.getItem('aikstar_user_token') || '';
      const savedUser = localStorage.getItem('aikstar_user_info');
      if (savedToken) setUserToken(savedToken);
      if (savedUser) {
        try { setUserInfo(JSON.parse(savedUser)); } catch {}
      }
    }
    fetch('/api/bootstrap').then((r) => r.json()).then(setBootstrap).catch(() => {});
  }, []);

  async function handleSendLoginSms() {
    if (!loginPhone) return setLoginSmsTip('请先输入 11 位手机号');
    const res = await fetch('/api/sms/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: loginPhone, scene: 'login' })
    });
    const data = await res.json();
    setLoginSmsTip(data.debugCode ? `${data.message}（验证码: ${data.debugCode}）` : data.message);
  }

  async function handleWebLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoginErr('');
    const endpoint = authTab === 'sms' ? '/api/auth/login-sms' : '/api/auth/login-password';
    const payload = authTab === 'sms'
      ? { phone: loginPhone, smsCode: loginSmsCode, name: loginName }
      : { phone: loginPhone, password: loginPwd, isRegister, name: loginName };
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setLoginErr(data.message || '登录失败');
      return;
    }
    localStorage.setItem('aikstar_user_token', data.token);
    localStorage.setItem('aikstar_user_info', JSON.stringify(data.user));
    setUserToken(data.token);
    setUserInfo(data.user);
    setLoginModalOpen(false);
    setLoginPwd('');
    setLoginSmsCode('');
  }

  function handleWebLogout() {
    localStorage.removeItem('aikstar_user_token');
    localStorage.removeItem('aikstar_user_info');
    setUserToken('');
    setUserInfo(null);
  }

  useEffect(() => {
    const params = new URLSearchParams();
    if (activeSpace !== 'all') params.set('space', activeSpace);
    if (activeStyle !== 'all') params.set('style', activeStyle);
    if (searchKw.trim()) params.set('q', searchKw.trim());
    fetch(`/api/products?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setProducts(d.items || []))
      .catch(() => {});
  }, [activeSpace, activeStyle, searchKw]);

  const sortedProducts = [...products].sort((a, b) => {
    if (sortBy === 'price_asc') return a.basePrice - b.basePrice;
    if (sortBy === 'price_desc') return b.basePrice - a.basePrice;
    if (sortBy === 'hot') return b.shareCount - a.shareCount;
    return 0;
  });

  const layout = bootstrap?.layoutConfig || {
    themePreset: 'minimal_white',
    heroBadge: '2026 意式极简 · 全屋高端定制美学',
    heroTitleLine1: '少即是多',
    heroTitleLine2: '极简全屋 · 高端定制',
    heroDesc: '严选奥地利爱格板、意大利可丽芙与头层纳帕牛皮，全系执行国家 ENF 级环保标准（GB/T 39600-2021）。支持高清多图与实拍视频验质、在线多样化高定选配及 72 小时免费出 3D 全屋效果图。',
    heroImage: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1600&q=85',
    enableAiAssistant: true,
    sections: [
      { id: 'hero', visible: true },
      { id: 'service_bar', visible: true },
      { id: 'products', visible: true },
      { id: 'exhibition', visible: true },
      { id: 'designers', visible: true },
      { id: 'partners', visible: true }
    ]
  };

  const th = THEME_STYLES[layout.themePreset] || THEME_STYLES.minimal_white;
  const isDark = layout.themePreset === 'italian_dark';

  function openMeasure(title = '0 元预约免费上门量尺设计', leadType = 'measure') {
    setMeasureTitle(title);
    setLeadForm((prev) => ({ ...prev, leadType }));
    setLeadFeedback('');
    setSmsTip('');
    setMeasureOpen(true);
  }

  async function askAi(question?: string) {
    const q = (question ?? aiInput).trim();
    if (!q) return;
    setAiMessages((prev) => [...prev, { role: 'user', text: q }]);
    if (!question) setAiInput('');
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q })
      });
      const data = await res.json();
      setAiMessages((prev) => [...prev, { role: 'ai', text: data.reply, recs: data.recommendations }]);
    } catch {
      setAiMessages((prev) => [...prev, { role: 'ai', text: '暂未连接推荐引擎，您可直接点击上方进入高端定制工作台。' }]);
    } finally {
      setAiLoading(false);
    }
  }

  async function handleOneClickShare(p: Product) {
    try {
      const res = await fetch(`/api/products/${p.slug}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referrerId: 'web_visitor' })
      });
      const data = await res.json();
      setShareItem({ title: p.title, price: `¥${p.basePrice.toLocaleString()}/${p.priceUnit} 起`, img: p.coverImage, url: data.shareUrl, copyText: data.copyText });
    } catch {
      const fallbackUrl = `${origin}/custom?productId=${p.id}`;
      setShareItem({ title: p.title, price: `¥${p.basePrice.toLocaleString()}/${p.priceUnit} 起`, img: p.coverImage, url: fallbackUrl, copyText: `【Aikstar 极简家具】${p.title}：${fallbackUrl}` });
    }
  }

  async function handleSendSms() {
    if (!leadForm.phone) return setSmsTip('请先输入 11 位手机号');
    const res = await fetch('/api/sms/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: leadForm.phone, scene: 'measure' })
    });
    const data = await res.json();
    setSmsTip(data.debugCode ? `${data.message}（测试码: ${data.debugCode}）` : data.message);
  }

  async function handleSubmitLead(e: React.FormEvent) {
    e.preventDefault();
    if (!agreedTerms) return setLeadFeedback('请先阅读并勾选《用户服务协议》与《隐私保护政策》');
    const res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...leadForm, sourceChannel: 'web' })
    });
    const data = await res.json();
    setLeadFeedback(data.message || '预约提交成功');
    if (data.ok) setLeadForm({ customerName: '', phone: '', smsCode: '', city: '', areaSqm: '', stylePreference: '意式极简', leadType: 'measure' });
  }

  const brand = bootstrap?.brandInfo || {
    brandName: 'Aikstar 极简家具',
    slogan: '少即是多 · 极简整家高端定制',
    copyright: '© 2026 Aikstar 极简家具 版权所有',
    icpNumber: '粤ICP备2026000001号',
    policeRecord: '粤公网安备44060602000001号',
    version: 'v1.0.0',
    hotline: '400-888-2026',
    serviceHours: '09:00 - 22:00（全年无休）',
    email: 'contact@aikstar.cn',
    address: '中国·佛山顺德乐从国际极简美学展厅 A座 1-3F'
  };

  // 按后台可视化顺序渲染各楼层
  const renderSection = (id: string) => {
    switch (id) {
      case 'hero':
        return (
          <section key="hero" style={{ background: th.softBg, borderColor: th.border }} className="relative border-b">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5 space-y-6">
                <div style={{ background: th.cardBg, borderColor: th.border, color: th.textMain }} className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-sm font-medium">
                  <span className="w-2 h-2 rounded-full" style={{ background: th.accent }} />
                  {layout.heroBadge}
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight leading-tight" style={{ color: th.textMain }}>
                  {layout.heroTitleLine1}<br />
                  <span className="font-bold">{layout.heroTitleLine2}</span>
                </h1>
                <p className="text-sm leading-7" style={{ color: th.textSub }}>{layout.heroDesc}</p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Link href="/custom" style={{ background: isDark ? th.accent : '#111111', color: '#FFFFFF' }} className="px-6 py-3 rounded-full text-sm font-medium hover:opacity-90 transition">
                    进入高端定制工作台 →
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDownloadModalOpen(true)}
                    style={{ borderColor: th.textMain, color: th.textMain, background: th.cardBg }}
                    className="px-6 py-3 rounded-full text-sm font-medium border hover:opacity-85 transition cursor-pointer"
                  >
                    扫码下载 App / 小程序
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-4 pt-4 border-t" style={{ borderColor: th.border }}>
                  <div><div className="text-lg font-bold" style={{ color: th.textMain }}>ENF 级</div><div className="text-xs mt-0.5" style={{ color: th.textSub }}>≤0.025mg/m³ 环保</div></div>
                  <div><div className="text-lg font-bold" style={{ color: th.textMain }}>{products.length || 24} 款精选</div><div className="text-xs mt-0.5" style={{ color: th.textSub }}>多图多视频实拍</div></div>
                  <div><div className="text-lg font-bold" style={{ color: th.textMain }}>3 年质保</div><div className="text-xs mt-0.5" style={{ color: th.textSub }}>全国送装一体</div></div>
                </div>
              </div>

              <div className="lg:col-span-7 relative rounded-2xl overflow-hidden shadow-xl border" style={{ borderColor: th.border, background: th.cardBg }}>
                <img src={layout.heroImage} alt="Aikstar 意式极简客厅实景" className="w-full h-[340px] sm:h-[450px] object-cover" />
                <div className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-[#111111]/85 text-white text-xs font-medium">
                  ▶ 4K 极简空间实景 · 支持后台可视化换图换肤
                </div>
                <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-white/95 text-[#111111] flex flex-wrap items-center justify-between gap-3 shadow-md">
                  <div>
                    <div className="text-sm font-bold">「意式静谧」160㎡ 大平层全屋高定方案</div>
                    <div className="text-xs text-[#4B4B4B] mt-0.5">云朵模块沙发 + 一门到顶极简衣柜 + 进口岩板餐桌</div>
                  </div>
                  <Link href="/custom" style={{ background: th.accent }} className="px-4 py-2 rounded-full text-xs text-white font-semibold">
                    定制同款
                  </Link>
                </div>
              </div>
            </div>
          </section>
        );

      case 'service_bar':
        return (
          <section key="service_bar" className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
            <div style={{ background: th.cardBg, borderColor: th.border }} className="p-5 sm:p-6 rounded-2xl shadow-md border flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span style={{ background: th.accent }} className="px-3 py-1 rounded-full text-xs font-semibold text-white">Aikstar 整家高定服务</span>
                  <h2 className="text-base font-bold" style={{ color: th.textMain }}>0 元预约免费上门量尺 · 72 小时出 3D 全屋方案</h2>
                </div>
                <div className="text-sm" style={{ color: th.textSub }}>
                  01 在线预约量尺 → 02 免费顺丰寄材质小样 → 03 首席设计师出 3D 效果图 → 04 环保交付白手套送装一体
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openMeasure('免费申领 6 块高定材质小样礼盒', 'sample_box')}
                  style={{ borderColor: th.accent, color: th.accent }}
                  className="px-4 py-2.5 rounded-full text-sm font-medium border cursor-pointer"
                >
                  免费领材质小样
                </button>
                <button
                  type="button"
                  onClick={() => openMeasure('0 元预约免费上门量尺设计', 'measure')}
                  style={{ background: isDark ? th.accent : '#111111', color: '#FFFFFF' }}
                  className="px-6 py-2.5 rounded-full text-sm font-medium cursor-pointer"
                >
                  立即 0 元预约量尺
                </button>
              </div>
            </div>
          </section>
        );

      case 'products':
        return (
          <section key="products" id="products" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-xs font-semibold tracking-widest uppercase" style={{ color: th.accent }}>Minimalist Collection</div>
                <h2 className="text-2xl font-bold mt-1" style={{ color: th.textMain }}>极简家具精选（{sortedProducts.length} 款实景在售 / 可高定）</h2>
              </div>
              {/* 大厂级智能检索 + 排序 + 视图模式切换 */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  value={searchKw}
                  onChange={(e) => setSearchKw(e.target.value)}
                  placeholder="搜索沙发 / 衣柜 / 岩板餐桌..."
                  style={{ background: th.cardBg, borderColor: th.border, color: th.textMain }}
                  className="px-3.5 py-2 rounded-full border text-sm w-52"
                />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  style={{ background: th.cardBg, borderColor: th.border, color: th.textMain }}
                  className="px-3 py-2 rounded-full border text-xs"
                >
                  <option value="default">综合推荐排序</option>
                  <option value="hot">按分享热度最高</option>
                  <option value="price_asc">价格由低到高</option>
                  <option value="price_desc">价格由高到低</option>
                </select>
                <button
                  type="button"
                  onClick={() => setViewMode(viewMode === 'grid4' ? 'gallery2' : 'grid4')}
                  style={{ background: th.cardBg, borderColor: th.border, color: th.textMain }}
                  className="px-3.5 py-2 rounded-full border text-xs font-medium cursor-pointer"
                >
                  {viewMode === 'grid4' ? '切换画廊大图视图' : '切换标准网格视图'}
                </button>
              </div>
            </div>

            {/* 空间 + 风格筛选 */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2 text-sm">
                {[
                  { code: 'all', label: '全部空间' },
                  { code: 'living', label: '客厅' },
                  { code: 'whole_house', label: '全屋定制' },
                  { code: 'bedroom', label: '卧室' },
                  { code: 'dining', label: '餐厅' },
                  { code: 'study', label: '书房' },
                  { code: 'entryway', label: '玄关/阳台' }
                ].map((s) => (
                  <button
                    key={s.code}
                    onClick={() => setActiveSpace(s.code)}
                    style={activeSpace === s.code ? { background: isDark ? th.accent : '#111111', color: '#FFFFFF', borderColor: 'transparent' } : { background: th.cardBg, color: th.textMain, borderColor: th.border }}
                    className="px-4 py-1.5 rounded-full border font-medium transition cursor-pointer"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {[
                  { code: 'all', label: '全部风格' },
                  { code: 'italian_minimal', label: '意式极简' },
                  { code: 'modern_minimal', label: '现代极简' },
                  { code: 'cream_minimal', label: '奶油极简' },
                  { code: 'wabi_wood', label: '侘寂原木' },
                  { code: 'light_luxury', label: '轻奢极简' }
                ].map((st) => (
                  <button
                    key={st.code}
                    onClick={() => setActiveStyle(st.code)}
                    style={{ color: activeStyle === st.code ? th.accent : th.textSub }}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer ${activeStyle === st.code ? 'font-bold underline' : ''}`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={`grid gap-6 ${viewMode === 'gallery2' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'}`}>
              {sortedProducts.map((p) => (
                <div key={p.id} style={{ background: th.cardBg, borderColor: th.border }} className="group rounded-2xl overflow-hidden border hover:shadow-xl transition flex flex-col">
                  <div
                    onClick={() => {
                      setSelectedProduct(p);
                      setActiveImgIdx(0);
                      setShowVideo(false);
                    }}
                    className={`relative overflow-hidden cursor-pointer ${viewMode === 'gallery2' ? 'h-80' : 'h-56'}`}
                    style={{ background: th.softBg }}
                  >
                    <img src={p.coverImage} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-medium bg-[#111111]/80 text-white">
                      ▶ 视频 · {p.galleryImages.length}图
                    </span>
                    <span style={{ background: th.accent }} className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-medium text-white">
                      {p.mode === 'whole_house' ? '全屋高定' : p.mode === 'package' ? '整屋套餐' : '支持定制'}
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="text-xs font-medium" style={{ color: th.textSub }}>{p.spaceName} · {p.styleName}</div>
                      <h3 className="text-base font-bold mt-1 line-clamp-1" style={{ color: th.textMain }}>{p.title}</h3>
                      <p className="text-xs mt-1 line-clamp-2 leading-relaxed" style={{ color: th.textSub }}>{p.subtitle}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2.5 border-t" style={{ borderColor: th.border }}>
                      <div>
                        <span className="text-base font-bold" style={{ color: th.textMain }}>¥{p.basePrice.toLocaleString()}</span>
                        <span className="text-xs" style={{ color: th.textSub }}>/{p.priceUnit} 起</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOneClickShare(p)}
                          style={{ borderColor: th.border, color: th.textMain }}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer"
                        >
                          一键分享
                        </button>
                        <Link href={`/custom?productId=${p.id}`} style={{ background: isDark ? th.accent : '#111111' }} className="px-3 py-1.5 rounded-lg text-xs font-medium text-white">
                          高定
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case 'exhibition':
        return (
          <section key="exhibition" id="exhibition" style={{ background: th.softBg, borderColor: th.border }} className="border-y py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold tracking-widest uppercase" style={{ color: th.accent }}>Exhibition & Digital Showroom</div>
                  <h2 className="text-2xl font-bold mt-1" style={{ color: th.textMain }}>产品展览馆 · 线上数字展厅与国际家具大展</h2>
                </div>
                <button type="button" onClick={() => openMeasure('预约免费领取 CIFF VIP 观展邀请函', 'exhibition_vip')} style={{ color: th.accent }} className="text-sm font-semibold hover:underline cursor-pointer">
                  预约 VIP 观展邀请函 →
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {(bootstrap?.exhibitions || []).map((ex: any) => (
                  <div key={ex.id} style={{ background: th.cardBg, borderColor: th.border }} className="rounded-2xl overflow-hidden border flex flex-col shadow-sm">
                    <div className="relative h-64">
                      <img src={ex.coverImage} alt={ex.title} className="w-full h-full object-cover" />
                      <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-medium bg-[#111111]/85 text-white">
                        {ex.type === 'digital' ? '线上 720° 数字展厅' : `线下大展 · 展位 ${ex.boothNo}`}
                      </span>
                    </div>
                    <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-xs font-medium" style={{ color: th.textSub }}>{ex.location} · {ex.dateRange}</div>
                        <h3 className="text-lg font-bold mt-1" style={{ color: th.textMain }}>{ex.title}</h3>
                        <p className="text-sm mt-2 leading-relaxed" style={{ color: th.textSub }}>{ex.summary}</p>
                      </div>
                      <div className="pt-2">
                        {ex.type === 'digital' ? (
                          <Link href="/custom" style={{ background: isDark ? th.accent : '#111111' }} className="inline-block px-5 py-2.5 rounded-full text-sm font-medium text-white">
                            进入线上定制展厅
                          </Link>
                        ) : (
                          <button type="button" onClick={() => openMeasure('预约免费领取 VIP 观展门票', 'exhibition_vip')} style={{ background: isDark ? th.accent : '#111111' }} className="px-5 py-2.5 rounded-full text-sm font-medium text-white cursor-pointer">
                            预约免费领 VIP 门票
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'designers':
        return (
          <section key="designers" id="designers" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-6">
            <div>
              <div className="text-xs font-semibold tracking-widest uppercase" style={{ color: th.accent }}>Chief Bespoke Designers</div>
              <h2 className="text-2xl font-bold mt-1" style={{ color: th.textMain }}>首席高定设计师天团 · 1 对 1 免费出 3D 方案</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {(bootstrap?.designers || []).map((d: any) => (
                <div key={d.id} style={{ background: th.cardBg, borderColor: th.border }} className="p-5 rounded-2xl border flex items-center gap-4 shadow-sm">
                  <img src={d.avatar} alt={d.name} className="w-20 h-20 rounded-xl object-cover shrink-0" />
                  <div className="space-y-1">
                    <div className="text-base font-bold" style={{ color: th.textMain }}>{d.name} <span className="text-xs font-semibold" style={{ color: th.accent }}>{d.years}年经验</span></div>
                    <div className="text-xs font-medium" style={{ color: th.textMain }}>{d.title}</div>
                    <div className="text-xs" style={{ color: th.textSub }}>擅长：{d.specialty}</div>
                    <button type="button" onClick={() => openMeasure(`指定首席设计师【${d.name}】为您免费设计`, 'measure')} style={{ color: th.accent }} className="inline-block text-xs font-semibold underline pt-1 cursor-pointer">
                      指定 TA 为我免费设计
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case 'partners':
        return (
          <section key="partners" id="partners" style={{ background: th.softBg, borderColor: th.border }} className="border-t py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold tracking-widest uppercase" style={{ color: th.accent }}>Global Supply Chain & Partners</div>
                  <h2 className="text-2xl font-bold mt-1" style={{ color: th.textMain }}>全球顶级供应链合作伙伴与城市合伙人招商</h2>
                </div>
                <button
                  type="button"
                  onClick={() => openMeasure('城市合伙人 / 工程采购合作申请', 'franchise')}
                  style={{ borderColor: th.accent, color: th.accent }}
                  className="px-5 py-2.5 rounded-full text-sm font-medium border cursor-pointer"
                >
                  申请成为城市合伙人 / 工程合作 →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(bootstrap?.partners || []).map((pt: any) => (
                  <div key={pt.id} style={{ background: th.cardBg, borderColor: th.border }} className="p-5 rounded-2xl border space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-bold tracking-wider" style={{ color: th.textMain }}>{pt.englishName}</span>
                      <span style={{ background: th.softBg, color: th.textSub }} className="px-2.5 py-0.5 rounded text-xs font-medium">{pt.country} · {pt.category}</span>
                    </div>
                    <div className="text-sm font-semibold" style={{ color: th.textMain }}>{pt.name}</div>
                    <p className="text-xs leading-relaxed" style={{ color: th.textSub }}>{pt.highlight}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen transition-colors duration-300" style={{ background: th.pageBg, color: th.textMain }}>
      {/* 顶部清晰高对比导航栏 */}
      <header style={{ background: th.cardBg, borderColor: th.border }} className="sticky top-0 z-40 border-b shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-baseline gap-2.5 shrink-0">
            <span className="text-xl font-bold tracking-[0.18em]" style={{ color: th.textMain }}>AIKSTAR</span>
            <span className="text-sm font-medium" style={{ color: th.textSub }}>极简家具</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium" style={{ color: th.textMain }}>
            <a href="#products" className="hover:opacity-75">极简产品库</a>
            <Link href="/custom" style={{ color: th.accent }} className="font-semibold hover:opacity-80">高端整家定制</Link>
            <a href="#exhibition" className="hover:opacity-75">产品展览馆</a>
            <a href="#designers" className="hover:opacity-75">设计师天团</a>
            <a href="#partners" className="hover:opacity-75">合作伙伴</a>
            <Link href="/orders" className="hover:opacity-75">查订单/物流</Link>
            <button type="button" onClick={() => setDownloadModalOpen(true)} className="hover:opacity-75 cursor-pointer">下载 App</button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {userToken && userInfo ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/orders"
                  style={{ borderColor: th.accent, color: th.accent }}
                  className="px-3.5 py-1.5 rounded-full text-sm font-semibold border hover:opacity-85"
                >
                  👤 {userInfo.name} · 我的订单
                </Link>
                <button type="button" onClick={handleWebLogout} className="text-xs opacity-75 hover:opacity-100 cursor-pointer">
                  退出
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => { setLoginErr(''); setLoginSmsTip(''); setLoginModalOpen(true); }}
                style={{ borderColor: th.textMain, color: th.textMain }}
                className="px-4 py-2 rounded-full text-sm font-medium border hover:opacity-80 cursor-pointer"
              >
                登录 / 注册
              </button>
            )}
            <button
              type="button"
              onClick={() => openMeasure('0 元预约免费上门量尺设计', 'measure')}
              style={{ background: isDark ? th.accent : '#111111', color: '#FFFFFF' }}
              className="px-5 py-2 rounded-full text-sm font-medium cursor-pointer"
            >
              0元预约量尺
            </button>
          </div>
        </div>
      </header>

      {/* 动态按后台编排的楼层顺序渲染 */}
      {(layout.sections || []).filter((s: any) => s.visible).map((s: any) => renderSection(s.id))}

      {/* 页脚 */}
      <footer id="contact" className="bg-[#181818] text-[#F2F0EC] pt-16 pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
            <div className="space-y-3">
              <div className="text-lg font-bold tracking-[0.18em] text-white">AIKSTAR 极简家具</div>
              <p className="text-xs text-white/80 leading-relaxed">{brand.slogan}。严守家具国家环保与制造标准，全渠道提供透明高定服务。</p>
              <div className="flex flex-wrap gap-1.5 pt-1 text-xs">
                <span className="px-2.5 py-1 rounded bg-[#B8956A]/25 text-[#F0D4A8]">GB/T 39600 ENF级</span>
                <span className="px-2.5 py-1 rounded bg-white/15">GB 18584-2024</span>
                <span className="px-2.5 py-1 rounded bg-white/15">QB/T 1952.1/.2</span>
              </div>
            </div>
            <div className="space-y-2 text-xs">
              <div className="text-sm font-bold text-white mb-2">全渠道联系方式</div>
              <div className="text-white/95">全国服务与定制热线：{brand.hotline}</div>
              <div className="text-white/75">营业时间：{brand.serviceHours}</div>
              <div className="text-white/75">商务/招商邮箱：{brand.email}</div>
              <div className="text-white/75">总部展厅：{brand.address}</div>
            </div>
            <div className="space-y-2 text-xs">
              <div className="text-sm font-bold text-white mb-2">合规协议与业务通道</div>
              <div><Link href="/legal/user_agreement" className="text-white/80 hover:text-white">• 《用户服务协议》</Link></div>
              <div><Link href="/legal/privacy_policy" className="text-white/80 hover:text-white">• 《隐私保护政策与 SDK 清单》</Link></div>
              <div><Link href="/legal/custom_service_terms" className="text-white/80 hover:text-white">• 《家具定制服务协议与国家标准》</Link></div>
              <div><Link href="/download" className="text-white/80 hover:text-white">• 全端安装包与二维码下载中心</Link></div>
            </div>
            <div className="flex items-start gap-3.5">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&margin=6&data=${encodeURIComponent(`${origin}/download`)}`}
                alt="扫码下载 Aikstar App"
                className="w-24 h-24 rounded-xl bg-white p-1 shrink-0"
              />
              <div className="space-y-1.5 text-xs">
                <div className="text-sm font-bold text-white">扫码下载 App / 小程序</div>
                <div className="text-white/75 leading-relaxed">手机扫码一键进入全端下载中心，支持 Android / iOS / 微信小程序。</div>
                <button type="button" onClick={() => setDownloadModalOpen(true)} className="text-[#E6C89D] underline cursor-pointer">
                  放大查看全端二维码
                </button>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs text-white/70">
            <div>{brand.copyright} · {brand.icpNumber} · {brand.policeRecord} · 版本号 {brand.version}</div>
            <div>企业主体：{brand.companyName || '艾克星极简家居科技有限公司'}</div>
          </div>
        </div>
      </footer>

      {/* ==================== 悬浮 AI 极简空间智能选品顾问 ==================== */}
      {layout.enableAiAssistant && (
        <div className="fixed right-5 bottom-5 z-40">
          {!aiOpen ? (
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              style={{ background: th.accent }}
              className="px-5 py-3 rounded-full text-white text-sm font-semibold shadow-2xl flex items-center gap-2 hover:scale-105 transition cursor-pointer"
            >
              <span>✦</span>
              <span>AI 智能选品顾问</span>
            </button>
          ) : (
            <div className="w-[360px] max-w-[92vw] bg-white text-[#111111] rounded-2xl shadow-2xl border border-[#E5E0D6] overflow-hidden flex flex-col">
              <div className="px-4 py-3 bg-[#181818] text-white flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold">✦ AI 极简空间选品顾问</div>
                  <div className="text-[11px] text-white/70">智能匹配户型、风格、养宠面料与环保国标</div>
                </div>
                <button type="button" onClick={() => setAiOpen(false)} className="text-white/80 hover:text-white px-2 cursor-pointer">✕</button>
              </div>
              <div className="p-3.5 h-80 overflow-y-auto space-y-3 bg-[#FAF9F6]">
                {aiMessages.map((m, idx) => (
                  <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className={`px-3 py-2 rounded-xl text-xs leading-relaxed max-w-[88%] ${m.role === 'user' ? 'bg-[#111111] text-white' : 'bg-white border border-[#E5E0D6] text-[#222]'}`}>
                      {m.text}
                    </div>
                    {m.recs && m.recs.length > 0 && (
                      <div className="mt-2 w-full space-y-2">
                        {m.recs.map((r: any) => (
                          <Link key={r.id} href={`/custom?productId=${r.id}`} className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-[#E5E0D6] hover:border-[#9E784B]">
                            <img src={r.coverImage} alt={r.title} className="w-12 h-12 rounded-lg object-cover shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold truncate">{r.title}</div>
                              <div className="text-[11px] text-[#9E784B] font-semibold">¥{r.basePrice.toLocaleString()}/{r.priceUnit} 起 · 点击定制 →</div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {aiLoading && <div className="text-xs text-[#777]">AI 顾问正在为您匹配方案...</div>}
              </div>
              <div className="px-3 py-2 bg-white border-t border-[#EFECE7] flex flex-wrap gap-1.5">
                {['养猫推荐什么沙发', '全屋环保标准', '奶油极简推荐', '大平层整屋套餐'].map((q) => (
                  <button key={q} type="button" onClick={() => askAi(q)} className="px-2.5 py-1 rounded-full bg-[#F6F5F2] text-[11px] text-[#333] hover:bg-[#EAE5DC] cursor-pointer">
                    {q}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  askAi();
                }}
                className="p-2.5 bg-white border-t border-[#EFECE7] flex gap-2"
              >
                <input
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="输入您的户型/风格/需求..."
                  className="flex-1 px-3 py-2 rounded-xl border border-[#DDD] text-xs"
                />
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#111111] text-white text-xs font-semibold cursor-pointer">发送</button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* ==================== 弹窗 1：0 元预约免费上门量尺 ==================== */}
      {measureOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white text-[#111111] rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl border border-[#E5E2DC]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FAF5EE] text-[#9E784B] mb-1.5">Aikstar 极简整家高定</span>
                <h3 className="text-lg font-bold">{measureTitle}</h3>
                <p className="text-xs text-[#4B4B4B] mt-1">提交后 30 分钟内专属设计师致电，72 小时内免费出 3D 效果图与预算书</p>
              </div>
              <button type="button" onClick={() => setMeasureOpen(false)} className="text-base text-[#555] px-2 cursor-pointer">✕</button>
            </div>
            <form onSubmit={handleSubmitLead} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">您的称呼 *</label>
                <input required value={leadForm.customerName} onChange={(e) => setLeadForm({ ...leadForm, customerName: e.target.value })} placeholder="如：陈先生 / 林女士" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFCBC2] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">手机号码 *</label>
                <input required value={leadForm.phone} onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })} placeholder="请输入 11 位手机号码" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFCBC2] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">短信验证码（防刷验证）</label>
                <div className="flex gap-2">
                  <input value={leadForm.smsCode} onChange={(e) => setLeadForm({ ...leadForm, smsCode: e.target.value })} placeholder="输入短信验证码" className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#CFCBC2] text-sm" />
                  <button type="button" onClick={handleSendSms} className="px-4 py-2.5 rounded-xl border border-[#111111] text-sm font-medium whitespace-nowrap cursor-pointer">获取验证码</button>
                </div>
                {smsTip && <div className="text-xs text-[#9E784B] mt-1.5">{smsTip}</div>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input value={leadForm.city} onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })} placeholder="所在城市（如广州）" className="px-3.5 py-2.5 rounded-xl border border-[#CFCBC2] text-sm" />
                <input value={leadForm.areaSqm} onChange={(e) => setLeadForm({ ...leadForm, areaSqm: e.target.value })} placeholder="房屋面积（如138㎡）" className="px-3.5 py-2.5 rounded-xl border border-[#CFCBC2] text-sm" />
              </div>
              <label className="flex items-start gap-2 text-xs text-[#4B4B4B] cursor-pointer">
                <input type="checkbox" checked={agreedTerms} onChange={(e) => setAgreedTerms(e.target.checked)} className="mt-0.5" />
                <span>我已阅读并同意 <Link href="/legal/user_agreement" className="underline text-[#111]">《用户服务协议》</Link> 与 <Link href="/legal/privacy_policy" className="underline text-[#111]">《隐私保护政策》</Link></span>
              </label>
              {leadFeedback && <div className="p-3 rounded-xl bg-[#F6F5F2] text-xs font-medium">{leadFeedback}</div>}
              <button type="submit" className="w-full py-3 rounded-full bg-[#111111] text-white text-sm font-semibold cursor-pointer">确认提交 · 立即 0 元预约</button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== 弹窗 2：扫码下载 App / 小程序 / 公众号二维码 ==================== */}
      {downloadModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white text-[#111111] rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">扫码下载 Aikstar 极简家具全端应用</h3>
                <p className="text-xs text-[#4B4B4B] mt-0.5">支持手机扫码直接下载 Android / iOS App、进入微信小程序或关注公众号</p>
              </div>
              <button type="button" onClick={() => setDownloadModalOpen(false)} className="text-base text-[#555] px-2 cursor-pointer">✕</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { title: 'Android / iOS App', desc: '4K 视频预播 · 离线画册', url: `${origin}/download?platform=android` },
                { title: '微信小程序', desc: '视频逛逛 · 在线高定选配', url: `${origin}/download?platform=miniapp` },
                { title: '官方微信公众号', desc: '量尺进度通知 · 领设计方案', url: `${origin}/download?platform=wechat_mp` }
              ].map((item, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5E0D6] flex flex-col items-center text-center space-y-2.5">
                  <img src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=6&data=${encodeURIComponent(item.url)}`} alt={item.title} className="w-36 h-36 rounded-lg bg-white p-1.5 border" />
                  <div className="text-sm font-bold">{item.title}</div>
                  <div className="text-xs text-[#555]">{item.desc}</div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#EFECE7]">
              <span className="text-xs text-[#555]">需要直接下载 APK / IPA 安装包或导出公众号菜单？</span>
              <Link href="/download" className="px-5 py-2 rounded-full bg-[#111111] text-white text-xs font-semibold">进入完整下载中心 →</Link>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 弹窗 3：多图 + 视频商品详情 ==================== */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="bg-white text-[#111111] rounded-2xl max-w-4xl w-full overflow-hidden grid grid-cols-1 md:grid-cols-12 max-h-[90vh]">
            <div className="md:col-span-7 bg-[#F6F5F2] p-4 flex flex-col justify-between">
              <div className="relative rounded-xl overflow-hidden bg-black h-72 sm:h-80">
                {showVideo ? (
                  <video src={selectedProduct.videos[0]?.url} poster={selectedProduct.coverImage} controls autoPlay className="w-full h-full object-cover" />
                ) : (
                  <img src={selectedProduct.galleryImages[activeImgIdx] || selectedProduct.coverImage} alt={selectedProduct.title} className="w-full h-full object-cover" />
                )}
              </div>
              <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1">
                <button type="button" onClick={() => setShowVideo(true)} className={`px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 border cursor-pointer ${showVideo ? 'bg-[#111111] text-white border-[#111111]' : 'bg-white border-[#CCC]'}`}>▶ 播放实拍视频</button>
                {selectedProduct.galleryImages.map((img, i) => (
                  <img key={i} src={img} onClick={() => { setShowVideo(false); setActiveImgIdx(i); }} className={`w-14 h-10 rounded-lg object-cover cursor-pointer border-2 ${!showVideo && activeImgIdx === i ? 'border-[#9E784B]' : 'border-transparent'}`} />
                ))}
              </div>
            </div>
            <div className="md:col-span-5 p-6 overflow-y-auto space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#9E784B]">{selectedProduct.spaceName} · {selectedProduct.styleName}</div>
                  <h3 className="text-lg font-bold mt-0.5">{selectedProduct.title}</h3>
                </div>
                <button type="button" onClick={() => setSelectedProduct(null)} className="text-base text-[#555] px-2 cursor-pointer">✕</button>
              </div>
              <div className="text-2xl font-bold">¥{selectedProduct.basePrice.toLocaleString()}<span className="text-xs font-normal text-[#555]">/{selectedProduct.priceUnit} 起</span></div>
              <p className="text-sm text-[#4B4B4B] leading-relaxed">{selectedProduct.subtitle}</p>
              <div className="space-y-1.5 pt-2 border-t border-[#EFECE7]">
                <div className="text-xs font-bold">执行家具国家标准与环保认证</div>
                {selectedProduct.standards.map((s, idx) => <div key={idx} className="text-xs text-[#3F3F3F]">✓ {s}</div>)}
              </div>
              <div className="flex gap-2 pt-3">
                <Link href={`/custom?productId=${selectedProduct.id}`} className="flex-1 text-center py-2.5 rounded-full bg-[#111111] text-white text-sm font-medium">进入高定选配</Link>
                <button type="button" onClick={() => handleOneClickShare(selectedProduct)} className="px-4 py-2.5 rounded-full border border-[#9E784B] text-[#9E784B] text-sm font-medium cursor-pointer">一键分享</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 弹窗 4：一键分享极简海报 ==================== */}
      {shareItem && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white text-[#111111] rounded-2xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold">一键分享产品 · 极简品牌海报</span>
              <button type="button" onClick={() => setShareItem(null)} className="text-[#555] cursor-pointer">✕</button>
            </div>
            <div className="rounded-xl p-3.5 bg-[#FAF9F6] border border-[#E5E0D6] space-y-3">
              <div className="flex justify-between text-xs"><span className="font-bold tracking-widest">AIKSTAR 极简家具</span><span className="text-[#9E784B] font-semibold">整家高定</span></div>
              <img src={shareItem.img} alt={shareItem.title} className="w-full h-44 object-cover rounded-lg" />
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="text-sm font-bold">{shareItem.title}</div>
                  <div className="text-sm font-bold text-[#9E784B] mt-0.5">{shareItem.price}</div>
                  <div className="text-xs text-[#666] mt-0.5 font-mono">{bootstrap?.domainConfig?.primaryDomain || 'aikstar.cn'}</div>
                </div>
                <img src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&margin=4&data=${encodeURIComponent(shareItem.url)}`} alt="二维码" className="w-16 h-16 rounded-lg bg-white p-1 border shrink-0" />
              </div>
            </div>
            <button type="button" onClick={() => { navigator.clipboard?.writeText(shareItem.copyText); alert('已复制商品分享链接与推广文案！'); }} className="w-full py-2.5 rounded-full bg-[#111111] text-white text-sm font-medium cursor-pointer">
              一键复制分享链接与推广文案
            </button>
          </div>
        </div>
      )}
      {/* ==================== 弹窗 5：网页版会员登录 / 注册弹窗 ==================== */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white text-[#111111] rounded-2xl max-w-md w-full p-7 space-y-5 shadow-2xl border border-[#E5E2DC]">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold">Aikstar 会员登录 / 注册</h3>
                <p className="text-xs text-[#475569] mt-1">网页版、小程序、App 账号互通，同步查看订单与专车定位</p>
              </div>
              <button type="button" onClick={() => setLoginModalOpen(false)} className="text-base text-[#555] px-2 cursor-pointer">✕</button>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F6F5F2] text-sm">
              <button
                type="button"
                onClick={() => { setAuthTab('sms'); setLoginErr(''); }}
                className={`py-2 rounded-lg font-semibold cursor-pointer ${authTab === 'sms' ? 'bg-white text-[#111111] shadow-sm' : 'text-[#64748B]'}`}
              >
                手机验证码登录
              </button>
              <button
                type="button"
                onClick={() => { setAuthTab('password'); setLoginErr(''); }}
                className={`py-2 rounded-lg font-semibold cursor-pointer ${authTab === 'password' ? 'bg-white text-[#111111] shadow-sm' : 'text-[#64748B]'}`}
              >
                账号密码登录
              </button>
            </div>

            <form onSubmit={handleWebLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1">手机号码</label>
                <input required value={loginPhone} onChange={(e) => setLoginPhone(e.target.value)} placeholder="请输入 11 位手机号" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm" />
              </div>

              {authTab === 'sms' ? (
                <div>
                  <label className="block text-sm font-semibold mb-1">短信验证码（未注册自动创建）</label>
                  <div className="flex gap-2">
                    <input required value={loginSmsCode} onChange={(e) => setLoginSmsCode(e.target.value)} placeholder="输入 6 位验证码" className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm" />
                    <button type="button" onClick={handleSendLoginSms} className="px-4 py-2.5 rounded-xl border border-[#111111] text-sm font-semibold whitespace-nowrap cursor-pointer">获取验证码</button>
                  </div>
                  {loginSmsTip && <div className="text-xs text-[#9E784B] mt-1.5">{loginSmsTip}</div>}
                </div>
              ) : (
                <>
                  {isRegister && (
                    <div>
                      <label className="block text-sm font-semibold mb-1">您的称呼</label>
                      <input value={loginName} onChange={(e) => setLoginName(e.target.value)} placeholder="如：陈先生" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm" />
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-semibold mb-1">登录密码</label>
                    <input required type="password" value={loginPwd} onChange={(e) => setLoginPwd(e.target.value)} placeholder="至少 6 位密码" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] text-sm" />
                  </div>
                  <div className="text-right">
                    <button type="button" onClick={() => setIsRegister(!isRegister)} className="text-xs text-[#9E784B] underline cursor-pointer">
                      {isRegister ? '已有账号？去密码登录' : '没有密码？注册新账号'}
                    </button>
                  </div>
                </>
              )}

              {loginErr && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{loginErr}</div>}

              <button type="submit" className="w-full py-3 rounded-full bg-[#111111] text-white text-sm font-semibold cursor-pointer">
                {authTab === 'sms' ? '一键登录 / 注册' : isRegister ? '立即注册并登录' : '立即登录'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
