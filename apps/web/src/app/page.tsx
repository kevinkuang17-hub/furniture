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

export default function HomePage() {
  const [bootstrap, setBootstrap] = useState<any>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [activeSpace, setActiveSpace] = useState<string>('all');
  const [activeStyle, setActiveStyle] = useState<string>('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [origin, setOrigin] = useState('https://www.aikstar.cn');

  // 弹窗状态：0元预约量尺弹窗 / 扫码下载App弹窗 / 一键分享海报弹窗
  const [measureOpen, setMeasureOpen] = useState(false);
  const [measureTitle, setMeasureTitle] = useState('0 元预约免费上门量尺设计');
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [shareItem, setShareItem] = useState<{ title: string; price: string; img: string; url: string; copyText: string } | null>(null);

  // 预约量尺表单（含短信验证）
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
    if (typeof window !== 'undefined') setOrigin(window.location.origin);
    fetch('/api/bootstrap')
      .then((r) => r.json())
      .then(setBootstrap)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (activeSpace !== 'all') params.set('space', activeSpace);
    if (activeStyle !== 'all') params.set('style', activeStyle);
    fetch(`/api/products?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setProducts(d.items || []))
      .catch(() => {});
  }, [activeSpace, activeStyle]);

  function openMeasure(title = '0 元预约免费上门量尺设计', leadType = 'measure') {
    setMeasureTitle(title);
    setLeadForm((prev) => ({ ...prev, leadType }));
    setLeadFeedback('');
    setSmsTip('');
    setMeasureOpen(true);
  }

  async function handleOneClickShare(p: Product) {
    try {
      const res = await fetch(`/api/products/${p.slug}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referrerId: 'web_visitor' })
      });
      const data = await res.json();
      setShareItem({
        title: p.title,
        price: `¥${p.basePrice.toLocaleString()}/${p.priceUnit} 起`,
        img: p.coverImage,
        url: data.shareUrl,
        copyText: data.copyText
      });
    } catch {
      const fallbackUrl = `${origin}/custom?productId=${p.id}`;
      setShareItem({
        title: p.title,
        price: `¥${p.basePrice.toLocaleString()}/${p.priceUnit} 起`,
        img: p.coverImage,
        url: fallbackUrl,
        copyText: `【Aikstar 极简家具】${p.title}，支持高定选配：${fallbackUrl}`
      });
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
    if (data.ok) {
      setLeadForm({ customerName: '', phone: '', smsCode: '', city: '', areaSqm: '', stylePreference: '意式极简', leadType: 'measure' });
    }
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

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      {/* 顶部清晰高对比导航栏 */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E5E2DC] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-baseline gap-2.5 shrink-0">
            <span className="text-xl font-bold tracking-[0.18em] text-[#111111]">AIKSTAR</span>
            <span className="text-sm font-medium text-[#4B4B4B]">极简家具</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#222222]">
            <a href="#products" className="hover:text-[#9E784B] transition">极简产品库</a>
            <Link href="/custom" className="text-[#9E784B] font-semibold hover:opacity-80 transition">高端整家定制</Link>
            <a href="#exhibition" className="hover:text-[#9E784B] transition">产品展览馆</a>
            <a href="#designers" className="hover:text-[#9E784B] transition">设计师天团</a>
            <a href="#partners" className="hover:text-[#9E784B] transition">合作伙伴</a>
            <a href="#contact" className="hover:text-[#9E784B] transition">联系方式</a>
            <button type="button" onClick={() => setDownloadModalOpen(true)} className="hover:text-[#9E784B] transition cursor-pointer">
              下载 App
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link href="/custom" className="hidden sm:inline-block px-4 py-2 rounded-full text-sm font-medium border border-[#111111] text-[#111111] hover:bg-[#F6F5F2] transition">
              在线高定选配
            </Link>
            <button
              type="button"
              onClick={() => openMeasure('0 元预约免费上门量尺设计', 'measure')}
              className="px-5 py-2 rounded-full text-sm font-medium bg-[#111111] text-white hover:opacity-90 transition cursor-pointer"
            >
              0元预约量尺
            </button>
          </div>
        </div>
      </header>

      {/* 首屏沉浸式真实极简实景 Hero */}
      <section className="relative bg-[#F6F5F2] border-b border-[#E5E2DC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#E2DDD4] text-sm font-medium text-[#333333]">
              <span className="w-2 h-2 rounded-full bg-[#B8956A]" />
              2026 意式极简 · 全屋高端定制美学
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight leading-tight text-[#111111]">
              少即是多<br />
              <span className="font-bold">极简全屋 · 高端定制</span>
            </h1>
            <p className="text-sm text-[#3F3F3F] leading-7">
              严选奥地利爱格板、意大利可丽芙与头层纳帕牛皮，全系执行国家 ENF 级环保标准（GB/T 39600-2021）。支持高清多图与实拍视频验质、在线多样化高定选配及 72 小时免费出 3D 全屋效果图。
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/custom" className="px-6 py-3 rounded-full text-sm font-medium bg-[#111111] text-white hover:opacity-90 transition">
                进入高端定制工作台 →
              </Link>
              <button
                type="button"
                onClick={() => setDownloadModalOpen(true)}
                className="px-6 py-3 rounded-full text-sm font-medium border border-[#111111] bg-white text-[#111111] hover:bg-[#F2EFE9] transition cursor-pointer"
              >
                扫码下载 App / 小程序
              </button>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#E2DDD4]">
              <div><div className="text-lg font-bold text-[#111111]">ENF 级</div><div className="text-xs text-[#4B4B4B] mt-0.5">≤0.025mg/m³ 环保</div></div>
              <div><div className="text-lg font-bold text-[#111111]">24 款预设</div><div className="text-xs text-[#4B4B4B] mt-0.5">多图多视频实拍</div></div>
              <div><div className="text-lg font-bold text-[#111111]">3 年质保</div><div className="text-xs text-[#4B4B4B] mt-0.5">全国送装一体</div></div>
            </div>
          </div>

          <div className="lg:col-span-7 relative rounded-2xl overflow-hidden shadow-xl border border-[#E2DDD4] bg-white">
            <img
              src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1600&q=85"
              alt="Aikstar 意式极简客厅实景"
              className="w-full h-[340px] sm:h-[450px] object-cover"
            />
            <div className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-[#111111]/85 text-white text-xs font-medium">
              ▶ 4K 极简空间实景 · 点击下方产品查看多图与视频
            </div>
            <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-white/95 flex flex-wrap items-center justify-between gap-3 shadow-md">
              <div>
                <div className="text-sm font-bold text-[#111111]">「意式静谧」160㎡ 大平层全屋高定方案</div>
                <div className="text-xs text-[#4B4B4B] mt-0.5">云朵模块沙发 + 一门到顶极简衣柜 + 进口岩板餐桌</div>
              </div>
              <Link href="/custom" className="px-4 py-2 rounded-full text-xs bg-[#9E784B] text-white font-semibold hover:opacity-90">
                定制同款
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 极简全屋高定 4 步尊享服务条（点击弹出 0元预约量尺 弹窗，页面清爽无冗余表单） */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6 relative z-10">
        <div className="p-5 sm:p-6 rounded-2xl bg-white shadow-lg border border-[#E5E2DC] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#9E784B] text-white">Aikstar 整家高定服务</span>
              <h2 className="text-base font-bold text-[#111111]">0 元预约免费上门量尺 · 72 小时出 3D 全屋方案</h2>
            </div>
            <div className="text-sm text-[#4B4B4B]">
              01 在线预约量尺 → 02 免费顺丰寄材质小样 → 03 首席设计师出 3D 效果图 → 04 环保交付白手套送装一体
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => openMeasure('免费申领 6 块高定材质小样礼盒', 'sample_box')}
              className="px-4 py-2.5 rounded-full text-sm font-medium border border-[#9E784B] text-[#9E784B] hover:bg-[#FAF7F2] transition cursor-pointer"
            >
              免费领材质小样
            </button>
            <button
              type="button"
              onClick={() => openMeasure('0 元预约免费上门量尺设计', 'measure')}
              className="px-6 py-2.5 rounded-full text-sm font-medium bg-[#111111] text-white hover:opacity-90 transition cursor-pointer"
            >
              立即 0 元预约量尺
            </button>
          </div>
        </div>
      </section>

      {/* 24 款预设极简家具产品画廊（真实高清实拍图 + 空间/风格筛选 + 一键分享） */}
      <section id="products" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold tracking-widest text-[#9E784B] uppercase">Minimalist Collection</div>
            <h2 className="text-2xl font-bold text-[#111111] mt-1">预设极简家具精选（{products.length} 款实景在售/可高定）</h2>
          </div>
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
                className={`px-4 py-1.5 rounded-full border font-medium transition cursor-pointer ${
                  activeSpace === s.code ? 'bg-[#111111] text-white border-[#111111]' : 'bg-white text-[#333333] border-[#DDD8CE] hover:border-[#111111]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-[#4B4B4B] font-medium">极简风格：</span>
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
              className={`px-3 py-1 rounded-lg cursor-pointer ${activeStyle === st.code ? 'bg-[#F2EFE9] text-[#111111] font-semibold' : 'text-[#555555] hover:text-[#111111]'}`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((p) => (
            <div key={p.id} className="group rounded-2xl overflow-hidden border border-[#E5E0D6] bg-white hover:shadow-lg transition flex flex-col">
              <div
                onClick={() => {
                  setSelectedProduct(p);
                  setActiveImgIdx(0);
                  setShowVideo(false);
                }}
                className="relative h-56 overflow-hidden bg-[#F6F5F2] cursor-pointer"
              >
                <img src={p.coverImage} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-medium bg-[#111111]/80 text-white">
                  ▶ 视频 · {p.galleryImages.length}图
                </span>
                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-medium bg-[#9E784B] text-white">
                  {p.mode === 'whole_house' ? '全屋高定' : p.mode === 'package' ? '整屋套餐' : '支持定制'}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="text-xs font-medium text-[#666666]">{p.spaceName} · {p.styleName}</div>
                  <h3 className="text-base font-bold text-[#111111] mt-1 line-clamp-1">{p.title}</h3>
                  <p className="text-xs text-[#4B4B4B] mt-1 line-clamp-2 leading-relaxed">{p.subtitle}</p>
                </div>
                <div className="flex items-center justify-between pt-2.5 border-t border-[#EFECE7]">
                  <div>
                    <span className="text-base font-bold text-[#111111]">¥{p.basePrice.toLocaleString()}</span>
                    <span className="text-xs text-[#555555]">/{p.priceUnit} 起</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOneClickShare(p)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#CCCCCC] text-[#222222] hover:border-[#111111] cursor-pointer"
                    >
                      一键分享
                    </button>
                    <Link href={`/custom?productId=${p.id}`} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#111111] text-white">
                      高定
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 产品展览馆 */}
      <section id="exhibition" className="bg-[#F6F5F2] border-y border-[#E5E2DC] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold tracking-widest text-[#9E784B] uppercase">Exhibition & Digital Showroom</div>
              <h2 className="text-2xl font-bold text-[#111111] mt-1">产品展览馆 · 线上数字展厅与国际家具大展</h2>
            </div>
            <button type="button" onClick={() => openMeasure('预约免费领取 CIFF VIP 观展邀请函', 'exhibition_vip')} className="text-sm text-[#9E784B] font-semibold hover:underline cursor-pointer">
              预约 VIP 观展邀请函 →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(bootstrap?.exhibitions || []).map((ex: any) => (
              <div key={ex.id} className="rounded-2xl overflow-hidden bg-white border border-[#E2DDD4] flex flex-col shadow-sm">
                <div className="relative h-64">
                  <img src={ex.coverImage} alt={ex.title} className="w-full h-full object-cover" />
                  <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-medium bg-[#111111]/85 text-white">
                    {ex.type === 'digital' ? '线上 720° 数字展厅' : `线下大展 · 展位 ${ex.boothNo}`}
                  </span>
                </div>
                <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-medium text-[#666666]">{ex.location} · {ex.dateRange}</div>
                    <h3 className="text-lg font-bold text-[#111111] mt-1">{ex.title}</h3>
                    <p className="text-sm text-[#4B4B4B] mt-2 leading-relaxed">{ex.summary}</p>
                  </div>
                  <div className="pt-2">
                    {ex.type === 'digital' ? (
                      <Link href="/custom" className="inline-block px-5 py-2.5 rounded-full text-sm font-medium bg-[#111111] text-white">
                        进入线上定制展厅
                      </Link>
                    ) : (
                      <button type="button" onClick={() => openMeasure('预约免费领取 VIP 观展门票', 'exhibition_vip')} className="px-5 py-2.5 rounded-full text-sm font-medium bg-[#111111] text-white cursor-pointer">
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

      {/* 首席设计师天团 */}
      <section id="designers" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-6">
        <div>
          <div className="text-xs font-semibold tracking-widest text-[#9E784B] uppercase">Chief Bespoke Designers</div>
          <h2 className="text-2xl font-bold text-[#111111] mt-1">首席高定设计师天团 · 1 对 1 免费出 3D 方案</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(bootstrap?.designers || []).map((d: any) => (
            <div key={d.id} className="p-5 rounded-2xl border border-[#E5E0D6] bg-white flex items-center gap-4 shadow-sm">
              <img src={d.avatar} alt={d.name} className="w-20 h-20 rounded-xl object-cover shrink-0" />
              <div className="space-y-1">
                <div className="text-base font-bold text-[#111111]">{d.name} <span className="text-xs font-semibold text-[#9E784B]">{d.years}年经验</span></div>
                <div className="text-xs font-medium text-[#333333]">{d.title}</div>
                <div className="text-xs text-[#555555]">擅长：{d.specialty}</div>
                <button
                  type="button"
                  onClick={() => openMeasure(`指定首席设计师【${d.name}】为您免费设计`, 'measure')}
                  className="inline-block text-xs font-semibold text-[#111111] underline pt-1 cursor-pointer"
                >
                  指定 TA 为我免费设计
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 全球供应链与战略合作伙伴 */}
      <section id="partners" className="bg-[#FAF9F6] border-t border-[#E5E2DC] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold tracking-widest text-[#9E784B] uppercase">Global Supply Chain & Partners</div>
              <h2 className="text-2xl font-bold text-[#111111] mt-1">全球顶级供应链合作伙伴与城市合伙人招商</h2>
            </div>
            <button
              type="button"
              onClick={() => openMeasure('城市合伙人 / 工程采购合作申请', 'franchise')}
              className="px-5 py-2.5 rounded-full text-sm font-medium border border-[#9E784B] text-[#9E784B] hover:bg-[#9E784B] hover:text-white transition cursor-pointer"
            >
              申请成为城市合伙人 / 工程合作 →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(bootstrap?.partners || []).map((pt: any) => (
              <div key={pt.id} className="p-5 rounded-2xl bg-white border border-[#E5E0D6] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-base font-bold tracking-wider text-[#111111]">{pt.englishName}</span>
                  <span className="px-2.5 py-0.5 rounded text-xs font-medium bg-[#F6F5F2] text-[#4B4B4B]">{pt.country} · {pt.category}</span>
                </div>
                <div className="text-sm font-semibold text-[#111111]">{pt.name}</div>
                <p className="text-xs text-[#4B4B4B] leading-relaxed">{pt.highlight}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 全渠道联系方式 + 扫码下载 + 合规与国标页脚 */}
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
            {/* 页脚直接放高清 App 下载二维码 */}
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

      {/* ==================== 弹窗 1：0 元预约免费上门量尺 ==================== */}
      {measureOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl border border-[#E5E2DC]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FAF5EE] text-[#9E784B] mb-1.5">
                  Aikstar 极简整家高定
                </span>
                <h3 className="text-lg font-bold text-[#111111]">{measureTitle}</h3>
                <p className="text-xs text-[#4B4B4B] mt-1">提交后 30 分钟内专属设计师致电，72 小时内免费出 3D 效果图与预算书</p>
              </div>
              <button type="button" onClick={() => setMeasureOpen(false)} className="text-base text-[#555] hover:text-[#111] px-2 cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleSubmitLead} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#222222] mb-1">您的称呼 *</label>
                <input
                  required
                  value={leadForm.customerName}
                  onChange={(e) => setLeadForm({ ...leadForm, customerName: e.target.value })}
                  placeholder="如：陈先生 / 林女士"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFCBC2] text-sm text-[#111111] placeholder-[#777]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#222222] mb-1">手机号码 *</label>
                <input
                  required
                  value={leadForm.phone}
                  onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                  placeholder="请输入 11 位手机号码"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFCBC2] text-sm text-[#111111] placeholder-[#777]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#222222] mb-1">短信验证码（防刷验证）</label>
                <div className="flex gap-2">
                  <input
                    value={leadForm.smsCode}
                    onChange={(e) => setLeadForm({ ...leadForm, smsCode: e.target.value })}
                    placeholder="输入短信验证码"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#CFCBC2] text-sm text-[#111111] placeholder-[#777]"
                  />
                  <button
                    type="button"
                    onClick={handleSendSms}
                    className="px-4 py-2.5 rounded-xl border border-[#111111] text-sm font-medium text-[#111111] hover:bg-[#F6F5F2] whitespace-nowrap cursor-pointer"
                  >
                    获取验证码
                  </button>
                </div>
                {smsTip && <div className="text-xs text-[#9E784B] mt-1.5">{smsTip}</div>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">所在城市</label>
                  <input
                    value={leadForm.city}
                    onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })}
                    placeholder="如：广州 / 深圳"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFCBC2] text-sm text-[#111111] placeholder-[#777]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">房屋面积</label>
                  <input
                    value={leadForm.areaSqm}
                    onChange={(e) => setLeadForm({ ...leadForm, areaSqm: e.target.value })}
                    placeholder="如：138㎡"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CFCBC2] text-sm text-[#111111] placeholder-[#777]"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2 text-xs text-[#4B4B4B] cursor-pointer pt-1">
                <input type="checkbox" checked={agreedTerms} onChange={(e) => setAgreedTerms(e.target.checked)} className="mt-0.5" />
                <span>
                  我已阅读并同意 <Link href="/legal/user_agreement" className="underline text-[#111]">《用户服务协议》</Link> 与 <Link href="/legal/privacy_policy" className="underline text-[#111]">《隐私保护政策》</Link>
                </span>
              </label>

              {leadFeedback && (
                <div className="p-3 rounded-xl bg-[#F6F5F2] text-xs font-medium text-[#111111]">{leadFeedback}</div>
              )}

              <button type="submit" className="w-full py-3 rounded-full bg-[#111111] text-white text-sm font-semibold hover:opacity-90 cursor-pointer">
                确认提交 · 立即 0 元预约
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== 弹窗 2：扫码下载 App / 微信小程序 / H5 二维码 ==================== */}
      {downloadModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl border border-[#E5E2DC]">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#111111]">扫码下载 Aikstar 极简家具全端应用</h3>
                <p className="text-xs text-[#4B4B4B] mt-0.5">支持手机扫码直接下载 Android / iOS App、进入微信小程序或移动端 H5</p>
              </div>
              <button type="button" onClick={() => setDownloadModalOpen(false)} className="text-base text-[#555] hover:text-[#111] px-2 cursor-pointer">✕</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { title: 'Android / iOS App', desc: '4K 视频预播 · 离线画册', url: `${origin}/download?platform=android` },
                { title: '微信小程序', desc: '视频逛逛 · 在线高定选配', url: `${origin}/download?platform=miniapp` },
                { title: '官方微信公众号', desc: '量尺进度通知 · 领设计方案', url: `${origin}/download?platform=wechat_mp` }
              ].map((item, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5E0D6] flex flex-col items-center text-center space-y-2.5">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=6&data=${encodeURIComponent(item.url)}`}
                    alt={item.title}
                    className="w-36 h-36 rounded-lg bg-white p-1.5 border border-[#E2DDD4]"
                  />
                  <div className="text-sm font-bold text-[#111111]">{item.title}</div>
                  <div className="text-xs text-[#555555]">{item.desc}</div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#EFECE7]">
              <span className="text-xs text-[#555555]">需要直接下载 APK / IPA 安装包或导出公众号菜单？</span>
              <Link href="/download" className="px-5 py-2 rounded-full bg-[#111111] text-white text-xs font-semibold">
                进入完整下载中心 →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 弹窗 3：多图 + 视频沉浸式商品详情 ==================== */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden grid grid-cols-1 md:grid-cols-12 max-h-[90vh]">
            <div className="md:col-span-7 bg-[#F6F5F2] p-4 flex flex-col justify-between">
              <div className="relative rounded-xl overflow-hidden bg-black h-72 sm:h-80">
                {showVideo ? (
                  <video src={selectedProduct.videos[0]?.url} poster={selectedProduct.coverImage} controls autoPlay className="w-full h-full object-cover" />
                ) : (
                  <img src={selectedProduct.galleryImages[activeImgIdx] || selectedProduct.coverImage} alt={selectedProduct.title} className="w-full h-full object-cover" />
                )}
              </div>
              <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setShowVideo(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 border cursor-pointer ${showVideo ? 'bg-[#111111] text-white border-[#111111]' : 'bg-white border-[#CCC]'}`}
                >
                  ▶ 播放实拍视频
                </button>
                {selectedProduct.galleryImages.map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    onClick={() => {
                      setShowVideo(false);
                      setActiveImgIdx(i);
                    }}
                    className={`w-14 h-10 rounded-lg object-cover cursor-pointer border-2 ${!showVideo && activeImgIdx === i ? 'border-[#9E784B]' : 'border-transparent'}`}
                  />
                ))}
              </div>
            </div>
            <div className="md:col-span-5 p-6 overflow-y-auto space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#9E784B]">{selectedProduct.spaceName} · {selectedProduct.styleName}</div>
                  <h3 className="text-lg font-bold text-[#111111] mt-0.5">{selectedProduct.title}</h3>
                </div>
                <button type="button" onClick={() => setSelectedProduct(null)} className="text-base text-[#555] px-2 cursor-pointer">✕</button>
              </div>
              <div className="text-2xl font-bold text-[#111111]">
                ¥{selectedProduct.basePrice.toLocaleString()}<span className="text-xs font-normal text-[#555]">/{selectedProduct.priceUnit} 起</span>
              </div>
              <p className="text-sm text-[#4B4B4B] leading-relaxed">{selectedProduct.subtitle}</p>
              <div className="space-y-1.5 pt-2 border-t border-[#EFECE7]">
                <div className="text-xs font-bold text-[#111111]">执行家具国家标准与环保认证</div>
                {selectedProduct.standards.map((s, idx) => (
                  <div key={idx} className="text-xs text-[#3F3F3F]">✓ {s}</div>
                ))}
              </div>
              <div className="flex gap-2 pt-3">
                <Link href={`/custom?productId=${selectedProduct.id}`} className="flex-1 text-center py-2.5 rounded-full bg-[#111111] text-white text-sm font-medium">
                  进入高定选配
                </Link>
                <button type="button" onClick={() => handleOneClickShare(selectedProduct)} className="px-4 py-2.5 rounded-full border border-[#9E784B] text-[#9E784B] text-sm font-medium cursor-pointer">
                  一键分享
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 弹窗 4：一键分享产品极简海报（含真实可扫二维码） ==================== */}
      {shareItem && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#111111]">一键分享产品 · 极简品牌海报</span>
              <button type="button" onClick={() => setShareItem(null)} className="text-[#555] cursor-pointer">✕</button>
            </div>
            <div className="rounded-xl p-3.5 bg-[#FAF9F6] border border-[#E5E0D6] space-y-3">
              <div className="flex justify-between text-xs">
                <span className="font-bold tracking-widest text-[#111111]">AIKSTAR 极简家具</span>
                <span className="text-[#9E784B] font-semibold">整家高定</span>
              </div>
              <img src={shareItem.img} alt={shareItem.title} className="w-full h-44 object-cover rounded-lg" />
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-[#111111]">{shareItem.title}</div>
                  <div className="text-sm font-bold text-[#9E784B] mt-0.5">{shareItem.price}</div>
                  <div className="text-xs text-[#666666] mt-0.5 font-mono">{bootstrap?.domainConfig?.primaryDomain || 'aikstar.cn'}</div>
                </div>
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&margin=4&data=${encodeURIComponent(shareItem.url)}`}
                  alt="商品分享二维码"
                  className="w-16 h-16 rounded-lg bg-white p-1 border border-[#DDD] shrink-0"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(shareItem.copyText);
                alert('已复制商品分享链接与推广文案！');
              }}
              className="w-full py-2.5 rounded-full bg-[#111111] text-white text-sm font-medium cursor-pointer"
            >
              一键复制分享链接与推广文案
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
