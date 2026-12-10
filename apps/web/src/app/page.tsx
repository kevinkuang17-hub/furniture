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

  // 一键分享海报弹窗
  const [shareItem, setShareItem] = useState<{ title: string; price: string; img: string; url: string; copyText: string } | null>(null);

  // 预约量尺 / 联系表单（含短信验证）
  const [leadForm, setLeadForm] = useState({ customerName: '', phone: '', smsCode: '', city: '', areaSqm: '', leadType: 'measure' });
  const [smsTip, setSmsTip] = useState('');
  const [leadFeedback, setLeadFeedback] = useState('');

  useEffect(() => {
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
      setShareItem({
        title: p.title,
        price: `¥${p.basePrice.toLocaleString()}/${p.priceUnit} 起`,
        img: p.coverImage,
        url: `https://www.aikstar.cn/products/${p.slug}`,
        copyText: `【Aikstar 极简家具】${p.title}，支持高定选配：https://www.aikstar.cn/products/${p.slug}`
      });
    }
  }

  async function handleSendSms() {
    if (!leadForm.phone) return setSmsTip('请先输入手机号');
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
    const res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...leadForm, sourceChannel: 'web' })
    });
    const data = await res.json();
    setLeadFeedback(data.message || '提交成功');
    if (data.ok) setLeadForm({ customerName: '', phone: '', smsCode: '', city: '', areaSqm: '', leadType: 'measure' });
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
    <div className="min-h-screen bg-white text-[#181818]">
      {/* 顶部极简导航栏 */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E8E6E1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-baseline gap-2">
            <span className="text-xl font-semibold tracking-[0.2em]">AIKSTAR</span>
            <span className="text-xs text-[#8C867E] tracking-widest">极简家具</span>
          </Link>
          <nav className="hidden lg:flex items-center gap-7 text-xs font-medium text-[#444]">
            <a href="#products" className="hover:text-[#181818]">极简产品库</a>
            <Link href="/custom" className="text-[#B8956A] font-semibold">高端整家定制</Link>
            <a href="#exhibition" className="hover:text-[#181818]">产品展览馆</a>
            <a href="#designers" className="hover:text-[#181818]">设计师天团</a>
            <a href="#partners" className="hover:text-[#181818]">合作伙伴</a>
            <a href="#contact" className="hover:text-[#181818]">联系方式</a>
            <Link href="/download" className="hover:text-[#181818]">下载全端</Link>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link href="/custom" className="hidden sm:inline-block px-4 py-2 rounded-full text-xs border border-[#181818] hover:bg-[#F6F5F2]">
              在线高定选配
            </Link>
            <a href="#measure" className="px-4 py-2 rounded-full text-xs font-medium bg-[#181818] text-white hover:opacity-90">
              0元预约量尺
            </a>
          </div>
        </div>
      </header>

      {/* 首屏沉浸式真实极简实景 Hero */}
      <section className="relative bg-[#F6F5F2] border-b border-[#E8E6E1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E8E6E1] text-xs text-[#666]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#B8956A]" />
              2026 意式极简 · 对标林氏整家定制旗舰体验
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-light tracking-tight leading-tight">
              少即是多<br />
              <span className="font-semibold">极简全屋 · 高端定制</span>
            </h1>
            <p className="text-sm text-[#5E5A54] leading-relaxed">
              严选奥地利爱格板、意大利可丽芙与头层纳帕牛皮，全系执行国家 ENF 级环保标准（GB/T 39600-2021）。支持高清多图/实拍视频验质、在线高定选配与 72 小时免费出 3D 全屋效果图。
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/custom" className="px-6 py-3 rounded-full text-xs font-medium bg-[#181818] text-white hover:opacity-90">
                进入高端定制工作台 →
              </Link>
              <Link href="/download" className="px-6 py-3 rounded-full text-xs font-medium border border-[#181818] bg-white hover:bg-[#F6F5F2]">
                下载 App / 扫码进小程序
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#E5E1D8] text-xs">
              <div><div className="text-base font-semibold">ENF 级</div><div className="text-[#777]">≤0.025mg/m³ 环保</div></div>
              <div><div className="text-base font-semibold">24 款预设</div><div className="text-[#777]">多图多视频实拍</div></div>
              <div><div className="text-base font-semibold">3 年质保</div><div className="text-[#777]">全国送装一体</div></div>
            </div>
          </div>

          <div className="lg:col-span-7 relative rounded-2xl overflow-hidden shadow-xl border border-[#E5E0D6] bg-white">
            <img
              src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1600&q=85"
              alt="Aikstar 意式极简客厅实景"
              className="w-full h-[340px] sm:h-[440px] object-cover"
            />
            <div className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-[#181818]/80 text-white text-xs backdrop-blur">
              ▶ 4K 极简空间实景 · 支持点击商品查看多图与视频
            </div>
            <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-white/90 backdrop-blur flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold">「意式静谧」160㎡ 大平层全屋高定方案</div>
                <div className="text-xs text-[#666]">云朵模块沙发 + 一门到顶极简衣柜 + 进口岩板餐桌</div>
              </div>
              <Link href="/custom" className="px-4 py-1.5 rounded-full text-xs bg-[#B8956A] text-white font-medium">
                定制同款
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 林氏木业风格：4步整家定制极速预约条（含大厂短信验证） */}
      <section id="measure" className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6 relative z-10">
        <form onSubmit={handleSubmitLead} className="p-6 rounded-2xl bg-white shadow-lg border border-[#E8E6E1] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#B8956A] text-white">林氏级整家定制</span>
              <h2 className="text-sm font-semibold">0 元预约免费上门量尺 · 72 小时出 3D 全屋方案</h2>
            </div>
            <span className="text-xs text-[#777]">01 预约量尺 → 02 免费寄材质小样 → 03 3D 方案报价 → 04 白手套送装一体</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <input
              required
              value={leadForm.customerName}
              onChange={(e) => setLeadForm({ ...leadForm, customerName: e.target.value })}
              placeholder="您的称呼"
              className="px-3 py-2.5 rounded-xl border border-[#DCD8D0] text-xs"
            />
            <input
              required
              value={leadForm.phone}
              onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
              placeholder="11位手机号码"
              className="px-3 py-2.5 rounded-xl border border-[#DCD8D0] text-xs"
            />
            <div className="flex gap-1.5">
              <input
                value={leadForm.smsCode}
                onChange={(e) => setLeadForm({ ...leadForm, smsCode: e.target.value })}
                placeholder="短信验证码"
                className="w-full px-3 py-2.5 rounded-xl border border-[#DCD8D0] text-xs"
              />
              <button type="button" onClick={handleSendSms} className="px-2.5 py-2 rounded-xl border border-[#181818] text-xs whitespace-nowrap hover:bg-[#F6F5F2]">
                获取
              </button>
            </div>
            <input
              value={leadForm.city}
              onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })}
              placeholder="所在城市（如广州）"
              className="px-3 py-2.5 rounded-xl border border-[#DCD8D0] text-xs"
            />
            <input
              value={leadForm.areaSqm}
              onChange={(e) => setLeadForm({ ...leadForm, areaSqm: e.target.value })}
              placeholder="房屋面积（如138㎡）"
              className="px-3 py-2.5 rounded-xl border border-[#DCD8D0] text-xs"
            />
            <button type="submit" className="py-2.5 rounded-xl bg-[#181818] text-white text-xs font-medium hover:opacity-90">
              立即免费预约
            </button>
          </div>
          {(smsTip || leadFeedback) && (
            <div className="text-xs text-[#B8956A] bg-[#F6F5F2] px-3 py-2 rounded-lg">
              {leadFeedback || smsTip}
            </div>
          )}
        </form>
      </section>

      {/* 24 款预设极简家具产品画廊（真实高清实拍图 + 空间/风格筛选 + 一键分享） */}
      <section id="products" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs tracking-widest text-[#B8956A] uppercase">Minimalist Collection</div>
            <h2 className="text-2xl font-semibold mt-1">预设极简家具精选（{products.length} 款实景在售/可高定）</h2>
          </div>
          {/* 空间筛选 */}
          <div className="flex flex-wrap gap-2 text-xs">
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
                className={`px-3.5 py-1.5 rounded-full border transition ${
                  activeSpace === s.code ? 'bg-[#181818] text-white border-[#181818]' : 'bg-white text-[#555] border-[#E5E1D8] hover:border-[#181818]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* 极简风格二级筛选 */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#888]">极简风格：</span>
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
              className={`px-3 py-1 rounded-lg ${activeStyle === st.code ? 'bg-[#F6F5F2] text-[#181818] font-semibold' : 'text-[#777] hover:text-[#181818]'}`}
            >
              {st.label}
            </button>
          ))}
        </div>

        {/* 真实极简家具图片网格 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((p) => (
            <div key={p.id} className="group rounded-2xl overflow-hidden border border-[#EAE6DF] bg-white hover:shadow-lg transition flex flex-col">
              <div
                onClick={() => {
                  setSelectedProduct(p);
                  setActiveImgIdx(0);
                  setShowVideo(false);
                }}
                className="relative h-56 overflow-hidden bg-[#F6F5F2] cursor-pointer"
              >
                <img src={p.coverImage} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs bg-[#181818]/75 text-white backdrop-blur">
                  ▶ 视频 · {p.galleryImages.length}图
                </span>
                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs bg-[#B8956A] text-white">
                  {p.mode === 'whole_house' ? '全屋高定' : p.mode === 'package' ? '整屋套餐' : '支持定制'}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="text-xs text-[#8C867E]">{p.spaceName} · {p.styleName}</div>
                  <h3 className="text-sm font-semibold mt-1 line-clamp-1">{p.title}</h3>
                  <p className="text-xs text-[#777] mt-1 line-clamp-2">{p.subtitle}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#F2EFE9]">
                  <div>
                    <span className="text-base font-semibold">¥{p.basePrice.toLocaleString()}</span>
                    <span className="text-xs text-[#888]">/{p.priceUnit} 起</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleOneClickShare(p)}
                      className="px-2.5 py-1.5 rounded-lg text-xs border border-[#DCD8D0] hover:border-[#181818]"
                    >
                      一键分享
                    </button>
                    <Link href={`/custom?productId=${p.id}`} className="px-3 py-1.5 rounded-lg text-xs bg-[#181818] text-white">
                      高定
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 产品展览馆（线上数字特展 + 广州家博会 CIFF） */}
      <section id="exhibition" className="bg-[#F6F5F2] border-y border-[#E8E6E1] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs tracking-widest text-[#B8956A] uppercase">Exhibition & Digital Showroom</div>
              <h2 className="text-2xl font-semibold mt-1">产品展览馆 · 线上数字展厅与国际家具大展</h2>
            </div>
            <a href="#measure" className="text-xs text-[#B8956A] font-medium hover:underline">预约 VIP 观展邀请函 →</a>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(bootstrap?.exhibitions || []).map((ex: any) => (
              <div key={ex.id} className="rounded-2xl overflow-hidden bg-white border border-[#E5E0D6] flex flex-col">
                <div className="relative h-64">
                  <img src={ex.coverImage} alt={ex.title} className="w-full h-full object-cover" />
                  <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-xs bg-[#181818]/80 text-white">
                    {ex.type === 'digital' ? '线上 720° 数字展厅' : `线下大展 · 展位 ${ex.boothNo}`}
                  </span>
                </div>
                <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-[#8C867E]">{ex.location} · {ex.dateRange}</div>
                    <h3 className="text-lg font-semibold mt-1">{ex.title}</h3>
                    <p className="text-xs text-[#666] mt-2 leading-relaxed">{ex.summary}</p>
                  </div>
                  <div className="pt-2 flex items-center gap-3">
                    <Link href="/custom" className="px-4 py-2 rounded-full text-xs bg-[#181818] text-white">
                      {ex.type === 'digital' ? '进入线上定制展厅' : '预约免费领 VIP 门票'}
                    </Link>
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
          <div className="text-xs tracking-widest text-[#B8956A] uppercase">Chief Bespoke Designers</div>
          <h2 className="text-2xl font-semibold mt-1">首席高定设计师天团 · 1 对 1 免费出 3D 方案</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(bootstrap?.designers || []).map((d: any) => (
            <div key={d.id} className="p-5 rounded-2xl border border-[#EAE6DF] bg-white flex items-center gap-4">
              <img src={d.avatar} alt={d.name} className="w-20 h-20 rounded-xl object-cover shrink-0" />
              <div className="space-y-1">
                <div className="text-sm font-semibold">{d.name} <span className="text-xs font-normal text-[#B8956A]">{d.years}年经验</span></div>
                <div className="text-xs text-[#666]">{d.title}</div>
                <div className="text-xs text-[#888]">擅长：{d.specialty}</div>
                <a href="#measure" className="inline-block text-xs font-medium text-[#181818] underline pt-1">指定 TA 为我免费设计</a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 全球供应链与战略合作伙伴 + 招商加盟 */}
      <section id="partners" className="bg-[#FAF9F6] border-t border-[#E8E6E1] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs tracking-widest text-[#B8956A] uppercase">Global Supply Chain & Partners</div>
              <h2 className="text-2xl font-semibold mt-1">全球顶级供应链合作伙伴与城市合伙人招商</h2>
            </div>
            <a href="#contact" className="px-4 py-2 rounded-full text-xs border border-[#B8956A] text-[#B8956A] hover:bg-[#B8956A] hover:text-white transition">
              申请成为城市合伙人 / 工程采购合作 →
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(bootstrap?.partners || []).map((pt: any) => (
              <div key={pt.id} className="p-5 rounded-2xl bg-white border border-[#EAE6DF] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-base font-semibold tracking-wider">{pt.englishName}</span>
                  <span className="px-2 py-0.5 rounded text-xs bg-[#F6F5F2] text-[#666]">{pt.country} · {pt.category}</span>
                </div>
                <div className="text-xs font-medium text-[#181818]">{pt.name}</div>
                <p className="text-xs text-[#777]">{pt.highlight}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 全渠道联系方式 + 大厂合规/家具国标页脚 */}
      <footer id="contact" className="bg-[#181818] text-[#E8E6E1] pt-16 pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-xs">
            <div className="space-y-3">
              <div className="text-lg font-semibold tracking-[0.2em] text-white">AIKSTAR 极简家具</div>
              <p className="text-white/70 leading-relaxed">{brand.slogan}。严守家具国家环保与制造标准，全渠道提供透明高定服务。</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="px-2 py-1 rounded bg-[#B8956A]/20 text-[#E6C89D]">GB/T 39600 ENF级</span>
                <span className="px-2 py-1 rounded bg-white/10">GB 18584-2024</span>
                <span className="px-2 py-1 rounded bg-white/10">QB/T 1952.1/.2</span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-sm font-semibold text-white">全渠道联系方式</div>
              <div className="text-white/85">全国服务与定制热线：{brand.hotline}</div>
              <div className="text-white/65">营业时间：{brand.serviceHours}</div>
              <div className="text-white/65">商务/招商邮箱：{brand.email}</div>
              <div className="text-white/65">总部展厅：{brand.address}</div>
            </div>
            <div className="space-y-2">
              <div className="text-sm font-semibold text-white">快捷通道与业务合作</div>
              <div><Link href="/custom" className="text-white/75 hover:text-white">• 在线高端整家定制引擎</Link></div>
              <div><Link href="/download" className="text-white/75 hover:text-white">• App / 微信小程序 / H5 / 公众号下载</Link></div>
              <div><a href="#measure" className="text-white/75 hover:text-white">• B端地产样板间 / 酒店工程合作</a></div>
              <div><a href="#measure" className="text-white/75 hover:text-white">• 城市合伙人 / 经销加盟申请</a></div>
            </div>
            <div className="space-y-2">
              <div className="text-sm font-semibold text-white">合规与行业标准文档</div>
              <div><Link href="/legal/user_agreement" className="text-white/75 hover:text-white">• 《用户服务协议》</Link></div>
              <div><Link href="/legal/privacy_policy" className="text-white/75 hover:text-white">• 《隐私保护政策与 SDK 清单》</Link></div>
              <div><Link href="/legal/custom_service_terms" className="text-white/75 hover:text-white">• 《家具定制服务协议与国家标准》</Link></div>
              <div className="pt-2 text-white/50">当前主域名：{bootstrap?.domainConfig?.primaryDomain || 'aikstar.cn'}（支持动态变更）</div>
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-white/55">
            <div>{brand.copyright} · {brand.icpNumber} · {brand.policeRecord} · 版本号 {brand.version}</div>
            <div>企业主体：{brand.companyName || '艾克星极简家居科技有限公司'}</div>
          </div>
        </div>
      </footer>

      {/* 多图 + 视频沉浸式商品详情弹窗 */}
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
                  onClick={() => setShowVideo(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs shrink-0 border ${showVideo ? 'bg-[#181818] text-white border-[#181818]' : 'bg-white border-[#DDD]'}`}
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
                    className={`w-14 h-10 rounded-lg object-cover cursor-pointer border-2 ${!showVideo && activeImgIdx === i ? 'border-[#B8956A]' : 'border-transparent'}`}
                  />
                ))}
              </div>
            </div>
            <div className="md:col-span-5 p-6 overflow-y-auto space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-[#B8956A]">{selectedProduct.spaceName} · {selectedProduct.styleName}</div>
                  <h3 className="text-lg font-semibold mt-0.5">{selectedProduct.title}</h3>
                </div>
                <button onClick={() => setSelectedProduct(null)} className="text-sm text-[#777] px-2">✕</button>
              </div>
              <div className="text-2xl font-semibold">
                ¥{selectedProduct.basePrice.toLocaleString()}<span className="text-xs font-normal text-[#777]">/{selectedProduct.priceUnit} 起</span>
              </div>
              <p className="text-xs text-[#666] leading-relaxed">{selectedProduct.subtitle}</p>
              <div className="space-y-1.5 pt-2 border-t border-[#EFECE7]">
                <div className="text-xs font-semibold">执行家具国家标准与环保认证</div>
                {selectedProduct.standards.map((s, idx) => (
                  <div key={idx} className="text-xs text-[#555]">✓ {s}</div>
                ))}
              </div>
              <div className="flex gap-2 pt-3">
                <Link href={`/custom?productId=${selectedProduct.id}`} className="flex-1 text-center py-2.5 rounded-full bg-[#181818] text-white text-xs font-medium">
                  进入高定选配 / 下单
                </Link>
                <button onClick={() => handleOneClickShare(selectedProduct)} className="px-4 py-2.5 rounded-full border border-[#B8956A] text-[#B8956A] text-xs font-medium">
                  一键分享
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 一键分享产品极简海报弹窗 */}
      {shareItem && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">一键分享产品 · 极简品牌海报</span>
              <button onClick={() => setShareItem(null)} className="text-[#777]">✕</button>
            </div>
            <div className="rounded-xl p-3.5 bg-[#FAF9F6] border border-[#E8E4DC] space-y-3">
              <div className="flex justify-between text-xs">
                <span className="font-semibold tracking-widest">AIKSTAR 极简家具</span>
                <span className="text-[#B8956A]">整家高定</span>
              </div>
              <img src={shareItem.img} alt={shareItem.title} className="w-full h-44 object-cover rounded-lg" />
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold">{shareItem.title}</div>
                  <div className="text-xs font-semibold text-[#B8956A] mt-0.5">{shareItem.price}</div>
                  <div className="text-[11px] text-[#888] mt-0.5 font-mono">{bootstrap?.domainConfig?.primaryDomain || 'aikstar.cn'}</div>
                </div>
                <div className="w-12 h-12 rounded-lg border border-[#181818] bg-white flex items-center justify-center text-[10px] font-semibold">扫码看</div>
              </div>
            </div>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(shareItem.copyText);
                alert('已复制带动态域名的商品分享文案与链接！');
              }}
              className="w-full py-2.5 rounded-full bg-[#181818] text-white text-xs font-medium"
            >
              一键复制分享链接与推广文案
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
