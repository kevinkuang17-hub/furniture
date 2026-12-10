import React, { useEffect, useState } from 'react';

type Tab = 'bi' | 'layout' | 'products' | 'leads' | 'orders' | 'distribution' | 'legal_brand' | 'payment_sms' | 'security';

export default function App() {
  // 登录与 2FA 状态
  const [token, setToken] = useState<string>(() => sessionStorage.getItem('aikstar_admin_token') || '');
  const [loginStep, setLoginStep] = useState<1 | 2>(1);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [challengeId, setChallengeId] = useState('');
  const [code2FA, setCode2FA] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [demoCodeHint, setDemoCodeHint] = useState('');

  // 后台主面板状态
  const [tab, setTab] = useState<Tab>('bi');
  const [data, setData] = useState<any>(null);
  const [saveTip, setSaveTip] = useState('');
  const [revealedPhones, setRevealedPhones] = useState<Record<number, string>>({});

  // 可编辑配置状态
  const [domainCfg, setDomainCfg] = useState<any>({});
  const [brandCfg, setBrandCfg] = useState<any>({});
  const [payCfg, setPayCfg] = useState<any>({ enableOnlinePayment: false, channels: [] });
  const [smsCfg, setSmsCfg] = useState<any>({ activeProvider: 'huawei', signature: 'Aikstar极简家具' });
  const [legalDocs, setLegalDocs] = useState<any>({});
  const [activeLegalKey, setActiveLegalKey] = useState<'user_agreement' | 'privacy_policy' | 'custom_service_terms'>('user_agreement');

  // 官网可视化装修配置
  const [layoutCfg, setLayoutCfg] = useState<any>({
    themePreset: 'minimal_white',
    heroBadge: '',
    heroTitleLine1: '',
    heroTitleLine2: '',
    heroDesc: '',
    heroImage: '',
    enableAiAssistant: true,
    sections: []
  });

  // 商品可视化编辑/新建弹窗
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<any>(null);

  // 修改密码/2FA手机与开关表单
  const [secForm, setSecForm] = useState({ oldPassword: '', newPassword: '', adminPhone: '', require2FA: false });

  // 高清图片灯箱预览状态（支持单图或多图画廊切换）
  const [lightbox, setLightbox] = useState<{ title: string; subtitle?: string; images: string[]; index: number } | null>(null);

  function authHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    };
  }

  function showToast(msg: string) {
    setSaveTip(msg);
    setTimeout(() => setSaveTip(''), 3500);
  }

  async function loadDashboard(activeToken = token) {
    if (!activeToken) return;
    const res = await fetch('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${activeToken}` }
    });
    if (res.status === 401) {
      sessionStorage.removeItem('aikstar_admin_token');
      setToken('');
      setLoginStep(1);
      return;
    }
    const json = await res.json();
    setData(json);
    setDomainCfg(json.settings?.domainConfig || {});
    setBrandCfg(json.settings?.brandInfo || {});
    setPayCfg(json.settings?.paymentConfig || { enableOnlinePayment: false, channels: [] });
    setSmsCfg(json.settings?.smsConfig || {});
    setLegalDocs(json.legalDocuments || {});
    if (json.settings?.layoutConfig) setLayoutCfg(json.settings.layoutConfig);
    if (json.securityInfo) {
      setSecForm((prev) => ({ ...prev, require2FA: Boolean(json.securityInfo.require2FA) }));
    }
  }

  useEffect(() => {
    if (token) loadDashboard(token).catch(() => {});
  }, [token]);

  async function handleLoginStep1(e: React.FormEvent) {
    e.preventDefault();
    setAuthMsg('');
    const res = await fetch('/api/admin/auth/login-step1', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setAuthMsg(json.message || '账号或密码错误');
      return;
    }
    // 未开启 2FA 时，直接拿到 Token 登录进入后台
    if (!json.require2FA && json.token) {
      sessionStorage.setItem('aikstar_admin_token', json.token);
      setToken(json.token);
      setPassword('');
      setLoginStep(1);
      return;
    }
    setChallengeId(json.challengeId);
    setDemoCodeHint(`已向管理员绑定手机 ${json.maskedAdminPhone || ''} 发送 6 位二次安全验证码，请查收短信`);
    setAuthMsg('');
    setLoginStep(2);
  }

  async function handleVerify2FA(e: React.FormEvent) {
    e.preventDefault();
    setAuthMsg('');
    const res = await fetch('/api/admin/auth/verify-2fa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challengeId, code: code2FA })
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setAuthMsg(json.message || '二次认证失败');
      return;
    }
    sessionStorage.setItem('aikstar_admin_token', json.token);
    setToken(json.token);
    setPassword('');
    setCode2FA('');
    setLoginStep(1);
  }

  function handleLogout() {
    sessionStorage.removeItem('aikstar_admin_token');
    setToken('');
    setData(null);
    setLoginStep(1);
  }

  async function saveSettings(partial: any) {
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(partial)
    });
    const json = await res.json();
    showToast(json.message || '配置已保存');
    loadDashboard();
  }

  async function revealLeadPhone(id: number) {
    const res = await fetch(`/api/admin/leads/${id}/reveal-phone`, {
      method: 'POST',
      headers: authHeaders()
    });
    const json = await res.json();
    if (json.ok) {
      setRevealedPhones((prev) => ({ ...prev, [id]: json.phone }));
      showToast('已记录敏感信息查阅审计日志');
      loadDashboard();
    }
  }

  async function updateLeadStatus(id: number, status: string) {
    await fetch(`/api/admin/leads/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status })
    });
    showToast('线索跟进状态已更新');
    loadDashboard();
  }

  async function updateOrderNode(orderNo: string, productionNode: string) {
    await fetch(`/api/admin/orders/${orderNo}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ productionNode })
    });
    showToast(`订单 ${orderNo} 生产节点已更新`);
    loadDashboard();
  }

  async function saveLegalDoc(type: string) {
    const doc = legalDocs[type];
    const res = await fetch(`/api/admin/legal/${type}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(doc)
    });
    const json = await res.json();
    showToast(json.message || '协议已保存');
    loadDashboard();
  }

  async function handleChangeSecurity(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/auth/change-password', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(secForm)
    });
    const json = await res.json();
    showToast(json.message || '安全配置已更新');
    if (json.ok) setSecForm((prev) => ({ ...prev, oldPassword: '', newPassword: '', adminPhone: '' }));
    loadDashboard();
  }

  // 官网可视化楼层移动与保存
  function moveSection(index: number, delta: number) {
    const next = [...(layoutCfg.sections || [])];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setLayoutCfg({ ...layoutCfg, sections: next });
  }

  async function saveLayoutConfig() {
    const res = await fetch('/api/admin/layout', {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(layoutCfg)
    });
    const json = await res.json();
    showToast(json.message || '官网可视化排版已保存');
    loadDashboard();
  }

  // 商品新增 / 编辑 / 删除
  function openNewProductModal() {
    setEditingProd({
      title: '',
      subtitle: '意式极简高端定制款 · 支持多尺寸与环保材质选配',
      spaceCode: 'living',
      spaceName: '客厅空间',
      styleCode: 'italian_minimal',
      styleName: '意式极简',
      basePrice: 8800,
      priceUnit: '套',
      coverImage: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85',
      isFeatured: true
    });
    setProdModalOpen(true);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProd) return;
    const isEdit = Boolean(editingProd.id);
    const url = isEdit ? `/api/admin/products/${editingProd.id}` : '/api/admin/products';
    const res = await fetch(url, {
      method: isEdit ? 'PATCH' : 'POST',
      headers: authHeaders(),
      body: JSON.stringify(editingProd)
    });
    const json = await res.json();
    showToast(json.message || '商品已保存');
    setProdModalOpen(false);
    setEditingProd(null);
    loadDashboard();
  }

  async function handleDeleteProduct(id: number, title: string) {
    if (!window.confirm(`确认删除商品「${title}」吗？`)) return;
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    const json = await res.json();
    showToast(json.message || '已删除');
    loadDashboard();
  }

  // ==================== 登录 + 二次认证（2FA）大厂左右分栏高定保护页 ====================
  if (!token) {
    return (
      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white text-[#111111]">
        {/* 左侧：意式极简实景画廊视觉区 */}
        <div className="hidden lg:flex lg:col-span-7 relative overflow-hidden bg-[#181818] text-white flex-col justify-between p-12">
          <img
            src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1600&q=85"
            alt="Aikstar 极简家具美学空间"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/90 via-[#111111]/35 to-[#111111]/60" />

          {/* 顶部品牌标识 */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur border border-white/25 flex items-center justify-center font-bold tracking-wider text-sm">
                AK
              </div>
              <div>
                <div className="text-lg font-bold tracking-[0.22em]">AIKSTAR</div>
                <div className="text-xs text-white/75 tracking-wider">极简家具全渠道数字化中台</div>
              </div>
            </div>
            <span className="px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur border border-white/20 text-xs text-white/90">
              华为云 ECS · 安全加密中台
            </span>
          </div>

          {/* 底部品牌宣言与核心能力标签 */}
          <div className="relative z-10 space-y-6 max-w-xl">
            <div className="space-y-3">
              <div className="text-xs font-semibold tracking-[0.25em] text-[#E6C596] uppercase">
                OMNICHANNEL BESPOKE ENGINE
              </div>
              <h1 className="text-4xl font-light leading-tight tracking-tight">
                少即是多<br />
                <span className="font-bold">一站式掌控全端极简美学</span>
              </h1>
              <p className="text-sm text-white/80 leading-7">
                统一管理品牌官网、H5、微信小程序、微信公众号与移动端 App。支持官网可视化装修换肤、商品全量自定义、预约量尺 CRM、可开关多通道收款与 RBAC 双重安全审计。
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 text-xs">
              <span className="px-3.5 py-1.5 rounded-full bg-white/12 backdrop-blur border border-white/20">✓ 密码 + 2FA 二次安全认证</span>
              <span className="px-3.5 py-1.5 rounded-full bg-white/12 backdrop-blur border border-white/20">✓ 全站访问与转化实时监控</span>
              <span className="px-3.5 py-1.5 rounded-full bg-white/12 backdrop-blur border border-white/20">✓ 官网可视化排版与换肤</span>
            </div>
            <div className="pt-4 border-t border-white/15 text-xs text-white/60 flex items-center justify-between">
              <span>© 2026 Aikstar 极简家具 版权所有</span>
              <span>Admin Console v1.0.0</span>
            </div>
          </div>
        </div>

        {/* 右侧：清晰高对比登录工作区 */}
        <div className="lg:col-span-5 flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-[#FAF9F6]">
          <div className="flex items-center justify-between">
            <div className="lg:hidden font-bold tracking-[0.2em] text-base">AIKSTAR ADMIN</div>
            <div className="hidden lg:block text-xs text-[#666666]">安全访问验证 · TLS / Token 保护</div>
            <a href="/" className="text-xs font-medium text-[#9E784B] hover:underline">
              返回品牌官网 →
            </a>
          </div>

          <div className="w-full max-w-md mx-auto my-auto py-8 space-y-7">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-[#111111]">欢迎登录管理后台</h2>
              <p className="text-sm text-[#475569]">
                {loginStep === 1 ? '请输入管理员账号与密码登录系统' : '您已开启二次安全认证，请输入 6 位短信验证码'}
              </p>
            </div>

            {loginStep === 1 ? (
              <form onSubmit={handleLoginStep1} className="space-y-5 bg-white p-7 rounded-2xl border border-[#E5E0D6] shadow-sm">
                <div>
                  <label className="block text-sm font-semibold text-[#111111] mb-2">管理员账号</label>
                  <input
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-[#CBD5E1] text-base text-[#111111] bg-white focus:outline-none focus:border-[#9E784B] transition"
                    placeholder="请输入管理员账号"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#111111] mb-2">登录密码</label>
                  <div className="relative">
                    <input
                      required
                      type={showPwd ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-4 py-3 pr-16 rounded-xl border border-[#CBD5E1] text-base text-[#111111] bg-white focus:outline-none focus:border-[#9E784B] transition"
                      placeholder="请输入管理员登录密码"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd(!showPwd)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-[#475569] hover:text-[#111111] cursor-pointer"
                    >
                      {showPwd ? '隐藏' : '显示'}
                    </button>
                  </div>
                </div>

                {authMsg && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
                    {authMsg}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl bg-[#111111] text-white text-base font-semibold hover:opacity-90 transition shadow-md cursor-pointer"
                >
                  安全登录后台
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerify2FA} className="space-y-5 bg-white p-7 rounded-2xl border border-[#E5E0D6] shadow-sm">
                <div className="p-4 rounded-xl bg-[#FAF5EE] border border-[#E6D5BC] text-xs text-[#6B4E2A] space-y-1.5">
                  <div className="font-bold text-sm text-[#523A1C]">二次安全认证已触发</div>
                  <div className="leading-relaxed">{demoCodeHint}</div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#111111] mb-2">6 位二次认证安全码</label>
                  <input
                    required
                    autoFocus
                    value={code2FA}
                    onChange={(e) => setCode2FA(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-[#D4CFC6] text-base font-mono tracking-[0.35em] text-center text-[#111111] bg-[#FDFCFB] focus:outline-none focus:border-[#9E784B] focus:bg-white"
                    placeholder="000000"
                    maxLength={6}
                  />
                </div>
                {authMsg && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                    {authMsg}
                  </div>
                )}
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginStep(1);
                      setAuthMsg('');
                    }}
                    className="px-5 py-3.5 rounded-xl border border-[#D4CFC6] text-sm font-medium text-[#333333] hover:bg-[#F6F5F2] cursor-pointer"
                  >
                    返回上一步
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3.5 rounded-xl bg-[#9E784B] text-white text-sm font-semibold hover:opacity-90 shadow-md cursor-pointer"
                  >
                    验证并进入中台
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="text-center text-xs text-[#777777]">
            所有管理操作均受 RBAC 权限控制与安全审计日志全程记录
          </div>
        </div>
      </div>
    );
  }

  // ==================== 已登录：全功能大厂级运营管理后台 ====================
  const activeDoc = legalDocs[activeLegalKey] || { title: '', version: '', effectiveDate: '', content: '' };

  return (
    <div className="min-h-screen flex bg-[#F6F5F2] text-[#111111]">
      {/* 左侧导航栏 */}
      <aside className="w-64 bg-[#181818] text-white flex flex-col p-5 shrink-0">
        <div className="pb-5 border-b border-white/15">
          <div className="text-base font-bold tracking-[0.18em]">AIKSTAR ADMIN</div>
          <div className="text-xs text-white/70 mt-1">极简家具全渠道运营中台</div>
        </div>
        <nav className="mt-5 space-y-1 text-sm flex-1">
          {[
            { id: 'bi', label: 'BI 驾驶舱与访问日志' },
            { id: 'layout', label: '官网可视化装修与换肤' },
            { id: 'products', label: '极简商品自定义管理' },
            { id: 'leads', label: '预约量尺与高定线索 CRM' },
            { id: 'orders', label: '在线订单与交付管理' },
            { id: 'distribution', label: '全端应用与分发下载' },
            { id: 'legal_brand', label: '版权 / 隐私 / 协议管理' },
            { id: 'payment_sms', label: '收款开关 / 短信 / 域名' },
            { id: 'security', label: '密码 2FA 与审计日志' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as Tab)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl transition cursor-pointer ${
                tab === item.id ? 'bg-[#9E784B] text-white font-semibold' : 'text-white/80 hover:bg-white/10'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="pt-4 border-t border-white/15 space-y-2 text-xs text-white/70">
          <div>当前域名：{domainCfg.primaryDomain || 'aikstar.cn'}</div>
          <div>收款模式：{payCfg.enableOnlinePayment ? '在线收款已开启' : '纯展示/留资模式'}</div>
          <button onClick={handleLogout} className="w-full py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium cursor-pointer">
            安全退出登录
          </button>
        </div>
      </aside>

      {/* 右侧主内容区 */}
      <main className="flex-1 p-6 lg:p-8 overflow-y-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#111111]">Aikstar 极简家具 · 全量运营管理中台</h1>
            <p className="text-xs text-[#4B4B4B] mt-0.5">实时监控全站访问量与访问时间、量尺预约详情、订单交付、版权隐私协议与全端分发</p>
          </div>
          <div className="flex items-center gap-2">
            {saveTip && <span className="px-4 py-1.5 rounded-full bg-[#111111] text-white text-xs font-medium">{saveTip}</span>}
            <button onClick={() => loadDashboard()} className="px-3.5 py-1.5 rounded-lg bg-white border border-[#DDD] text-xs font-medium cursor-pointer">
              刷新实时数据
            </button>
          </div>
        </div>

        {/* 1. BI 驾驶舱 + 实时访问量与访问时间明细 */}
        {tab === 'bi' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3.5">
              {[
                { label: '全站总访问量 PV', val: (data?.kpis?.totalSiteVisits ?? 0).toLocaleString() },
                { label: '独立访客 UV', val: (data?.kpis?.uniqueVisitors ?? 0).toLocaleString() },
                { label: '商品总浏览', val: (data?.kpis?.totalProductViews ?? 0).toLocaleString() },
                { label: '一键分享裂变', val: (data?.kpis?.totalShares ?? 0).toLocaleString() },
                { label: '预约量尺线索', val: data?.kpis?.totalLeads ?? 0 },
                { label: '在线订单数', val: data?.kpis?.totalOrders ?? 0 },
                { label: '全端下载次数', val: (data?.kpis?.totalDownloads ?? 0).toLocaleString() }
              ].map((k, idx) => (
                <div key={idx} className="bg-white rounded-2xl p-4 border border-[#E5E0D6]">
                  <div className="text-xs text-[#555]">{k.label}</div>
                  <div className="text-xl font-bold text-[#111111] mt-1">{k.val}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* 实时访问时间、IP、终端明细 */}
              <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-3">
                <h2 className="text-sm font-bold text-[#111111]">全站实时访问明细（访问时间 / 页面 / IP / 终端）</h2>
                <div className="overflow-x-auto max-h-80 overflow-y-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="border-b border-[#EFECE7] text-[#555] sticky top-0 bg-white">
                      <tr>
                        <th className="py-2">访问时间</th>
                        <th className="py-2">访问路径</th>
                        <th className="py-2">访客 IP</th>
                        <th className="py-2">终端类型</th>
                        <th className="py-2">来源</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F4F1EB]">
                      {(data?.visitLogs || []).map((v: any) => (
                        <tr key={v.id}>
                          <td className="py-2 font-mono text-[#333]">{v.time}</td>
                          <td className="py-2 font-mono">{v.path}</td>
                          <td className="py-2 font-mono">{v.ip}</td>
                          <td className="py-2"><span className="px-2 py-0.5 rounded bg-[#F6F5F2]">{v.device}</span></td>
                          <td className="py-2 text-[#666] truncate max-w-[140px]">{v.referrer}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 转化漏斗 */}
              <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
                <h2 className="text-sm font-bold text-[#111111]">全链路业务转化漏斗</h2>
                <div className="space-y-3">
                  {(data?.funnel || []).map((f: any, idx: number) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium">{f.stage}</span>
                        <span className="font-bold">{f.count.toLocaleString()}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#F2EFE9] overflow-hidden">
                        <div className="h-full bg-[#9E784B]" style={{ width: `${Math.max(10, 100 - idx * 16)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. 预约量尺与高定线索 CRM（完整相关信息展示） */}
        {tab === 'leads' && (
          <div className="bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold">预约量尺 / 高定小样 / 招商线索完整档案（共 {data?.leads?.length || 0} 条）</h2>
              <span className="text-xs text-[#9E784B] font-medium">默认脱敏保护 · 点击「查看明文」自动记录审计日志</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#EFECE7] text-[#555]">
                  <tr>
                    <th className="py-2.5 pr-3">单号 / 预约时间</th>
                    <th className="py-2.5 pr-3">业务类型 / 来源</th>
                    <th className="py-2.5 pr-3">客户与手机号</th>
                    <th className="py-2.5 pr-3">城市 / 面积 / 风格</th>
                    <th className="py-2.5 pr-3">高定方案与备注</th>
                    <th className="py-2.5 pr-3">设计师</th>
                    <th className="py-2.5">跟进状态</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EFE9]">
                  {(data?.leads || []).map((l: any) => (
                    <tr key={l.id} className="align-top">
                      <td className="py-3 pr-3">
                        <div className="font-mono font-semibold">{l.leadNo}</div>
                        <div className="text-[#666] mt-0.5">{l.createdAt}</div>
                      </td>
                      <td className="py-3 pr-3">
                        <span className="px-2 py-0.5 rounded bg-[#FAF5EE] text-[#9E784B] font-medium">{l.leadType}</span>
                        <div className="text-[#666] mt-1">端：{l.sourceChannel} / {l.referrerId || '直客'}</div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold">{l.customerName}</div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono">{revealedPhones[l.id] || l.phone}</span>
                          {!revealedPhones[l.id] && (
                            <button onClick={() => revealLeadPhone(l.id)} className="text-[#9E784B] underline cursor-pointer">
                              看明文
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <div>{l.city || '-'} · {l.areaSqm || '-'}</div>
                        <div className="text-[#666] mt-0.5">风格：{l.stylePreference}</div>
                      </td>
                      <td className="py-3 pr-3 max-w-xs">
                        {l.bespokeSnapshot?.productTitle && (
                          <div className="font-medium text-[#111]">
                            {l.bespokeSnapshot.productTitle}（估价 ¥{l.bespokeSnapshot.totalEstimate?.toLocaleString()}）
                          </div>
                        )}
                        <div className="text-[#555] mt-0.5">{l.remark || '无额外备注'}</div>
                      </td>
                      <td className="py-3 pr-3 font-medium">{l.assignedDesigner}</td>
                      <td className="py-3">
                        <select
                          value={l.status}
                          onChange={(e) => updateLeadStatus(l.id, e.target.value)}
                          className="px-2 py-1 rounded-lg border border-[#DDD] bg-white text-xs"
                        >
                          <option value="new">待联系</option>
                          <option value="contacted">已联系</option>
                          <option value="measured">已上门量尺</option>
                          <option value="designing">3D出图中</option>
                          <option value="won">已成交</option>
                          <option value="lost">已流失</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. 在线订单与生产交付完整信息 */}
        {tab === 'orders' && (
          <div className="bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
            <h2 className="text-sm font-bold">小程序 / H5 / 官网下单完整详情与工厂生产追踪（共 {data?.orders?.length || 0} 笔）</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#EFECE7] text-[#555]">
                  <tr>
                    <th className="py-2.5 pr-3">订单号 / 下单时间</th>
                    <th className="py-2.5 pr-3">来源端 / 模式</th>
                    <th className="py-2.5 pr-3">客户 / 收货地址</th>
                    <th className="py-2.5 pr-3">商品与定制规格明细</th>
                    <th className="py-2.5 pr-3">总额 / 应付 / 通道</th>
                    <th className="py-2.5">工厂交付节点</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EFE9]">
                  {(data?.orders || []).map((o: any) => (
                    <tr key={o.orderNo} className="align-top">
                      <td className="py-3 pr-3">
                        <div className="font-mono font-semibold">{o.orderNo}</div>
                        <div className="text-[#666] mt-0.5">下单：{o.createdAt}</div>
                        {o.paidAt && <div className="text-green-700 mt-0.5">支付：{o.paidAt}</div>}
                      </td>
                      <td className="py-3 pr-3">
                        <div>{o.channelSource}</div>
                        <div className="text-[#666] mt-0.5">{o.orderMode === 'custom_deposit' ? '30%定制预付定金' : '成品全款'}</div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold">{o.customerName} ({o.userPhone})</div>
                        <div className="text-[#555] mt-0.5 max-w-[180px]">{o.shippingAddress || '未填地址'}</div>
                      </td>
                      <td className="py-3 pr-3 max-w-xs">
                        {(o.items || []).map((it: any, idx: number) => (
                          <div key={idx} className="mb-1">
                            <div className="font-medium">{it.productTitle} × {it.qty}</div>
                            <div className="text-[#666]">{it.specSummary}</div>
                          </div>
                        ))}
                      </td>
                      <td className="py-3 pr-3">
                        <div>总额：¥{o.totalAmount?.toLocaleString()}</div>
                        <div className="font-bold text-[#9E784B]">应付：¥{o.payableAmount?.toLocaleString()}</div>
                        <div className="text-[#666]">通道：{o.payChannel}</div>
                      </td>
                      <td className="py-3">
                        <select
                          value={o.productionNode}
                          onChange={(e) => updateOrderNode(o.orderNo, e.target.value)}
                          className="px-2 py-1 rounded-lg border border-[#DDD] bg-white text-xs"
                        >
                          <option value="待确认图纸">待确认图纸</option>
                          <option value="选材开料中">选材开料中</option>
                          <option value="激光封边质检中">激光封边质检中</option>
                          <option value="工厂试装质检完成">工厂试装质检完成</option>
                          <option value="专车防震配送中">专车防震配送中</option>
                          <option value="白手套安装已完成">白手套安装已完成</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 1.5 官网可视化装修、楼层编排与个性化主题换肤 */}
        {tab === 'layout' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-5">
              <div>
                <h2 className="text-sm font-bold">1. 个性化品牌视觉主题（一键全站换肤）</h2>
                <p className="text-xs text-[#666] mt-0.5">切换并保存后，官网首页实时切换对应大厂级美学色系</p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  { id: 'minimal_white', name: '极简暖白画廊（默认）', swatch: ['#FFFFFF', '#F6F5F2', '#9E784B'] },
                  { id: 'italian_dark', name: '意式暗黑高定奢感', swatch: ['#141414', '#22201E', '#C8A274'] },
                  { id: 'cream_warm', name: '法式奶油温暖治愈', swatch: ['#FBF8F3', '#F2E9DD', '#A67C52'] },
                  { id: 'morandi_grey', name: '静谧莫兰迪灰绿', swatch: ['#F4F5F3', '#E6E9E4', '#5C6658'] }
                ].map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => setLayoutCfg({ ...layoutCfg, themePreset: th.id })}
                    className={`p-3.5 rounded-xl border text-left space-y-2 cursor-pointer ${
                      layoutCfg.themePreset === th.id ? 'border-[#111111] ring-2 ring-[#9E784B] bg-[#FAF9F6]' : 'border-[#E5E0D6]'
                    }`}
                  >
                    <div className="font-semibold">{th.name}</div>
                    <div className="flex gap-1.5">
                      {th.swatch.map((hex) => (
                        <span key={hex} className="w-6 h-4 rounded border border-black/10" style={{ background: hex }} />
                      ))}
                    </div>
                  </button>
                ))}
              </div>

              <div className="pt-3 border-t border-[#EFECE7] space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold">2. 官网楼层可视化排序与显隐控制</h2>
                  <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(layoutCfg.enableAiAssistant)}
                      onChange={(e) => setLayoutCfg({ ...layoutCfg, enableAiAssistant: e.target.checked })}
                    />
                    <span>开启前台 AI 选品顾问</span>
                  </label>
                </div>
                <div className="space-y-2">
                  {(layoutCfg.sections || []).map((sec: any, idx: number) => (
                    <div key={sec.id} className="p-3 rounded-xl bg-[#FAF9F6] border border-[#EAE5DC] flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-[#111111] text-white flex items-center justify-center text-[11px] font-bold">{idx + 1}</span>
                        <span className="font-semibold">{sec.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => moveSection(idx, -1)} className="px-2 py-1 rounded border bg-white cursor-pointer">↑ 上移</button>
                        <button type="button" onClick={() => moveSection(idx, 1)} className="px-2 py-1 rounded border bg-white cursor-pointer">↓ 下移</button>
                        <label className="flex items-center gap-1 cursor-pointer ml-1">
                          <input
                            type="checkbox"
                            checked={sec.visible}
                            onChange={(e) => {
                              const next = [...layoutCfg.sections];
                              next[idx] = { ...sec, visible: e.target.checked };
                              setLayoutCfg({ ...layoutCfg, sections: next });
                            }}
                          />
                          <span>显示</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
              <h2 className="text-sm font-bold">3. 首屏 Hero 视觉与文案自定义</h2>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[#555] mb-1">顶部徽标文案</label>
                  <input value={layoutCfg.heroBadge || ''} onChange={(e) => setLayoutCfg({ ...layoutCfg, heroBadge: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#555] mb-1">主标题第一行</label>
                    <input value={layoutCfg.heroTitleLine1 || ''} onChange={(e) => setLayoutCfg({ ...layoutCfg, heroTitleLine1: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]" />
                  </div>
                  <div>
                    <label className="block text-[#555] mb-1">主标题第二行（加粗重点）</label>
                    <input value={layoutCfg.heroTitleLine2 || ''} onChange={(e) => setLayoutCfg({ ...layoutCfg, heroTitleLine2: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]" />
                  </div>
                </div>
                <div>
                  <label className="block text-[#555] mb-1">品牌介绍副标题</label>
                  <textarea rows={3} value={layoutCfg.heroDesc || ''} onChange={(e) => setLayoutCfg({ ...layoutCfg, heroDesc: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]" />
                </div>
                <div>
                  <label className="block text-[#555] mb-1">首屏高清实景主图 URL（支持华为云 OBS / 自定义图链）</label>
                  <input value={layoutCfg.heroImage || ''} onChange={(e) => setLayoutCfg({ ...layoutCfg, heroImage: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD] font-mono" />
                </div>
                {layoutCfg.heroImage && (
                  <img
                    src={layoutCfg.heroImage}
                    alt="Hero 预览"
                    onClick={() => setLightbox({ title: '官网首屏 Hero 实景大图', images: [layoutCfg.heroImage], index: 0 })}
                    className="w-full h-48 object-cover rounded-xl border border-[#E5E0D6] cursor-zoom-in hover:opacity-95 transition"
                    title="点击放大查看高清大图"
                  />
                )}
              </div>
              <button type="button" onClick={saveLayoutConfig} className="w-full py-3 rounded-full bg-[#111111] text-white text-sm font-semibold hover:opacity-90 cursor-pointer">
                保存并实时发布官网排版与主题
              </button>
            </div>
          </div>
        )}

        {/* 4. 极简商品全量可视化自定义管理 */}
        {tab === 'products' && (
          <div className="bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold">极简家具商品库自定义管理（共 {data?.products?.length || 0} 款 · 支持新增/改图/改价/删除）</h2>
              <button type="button" onClick={openNewProductModal} className="px-4 py-2 rounded-full bg-[#111111] text-white text-xs font-semibold cursor-pointer">
                + 新增自定义极简商品
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#EFECE7] text-[#555]">
                  <tr>
                    <th className="py-2">实拍图</th>
                    <th className="py-2">SKU / 名称</th>
                    <th className="py-2">空间 / 极简风格</th>
                    <th className="py-2">基准价</th>
                    <th className="py-2">浏览 / 分享</th>
                    <th className="py-2 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F1EB]">
                  {(data?.products || []).map((p: any) => (
                    <tr key={p.id} className="hover:bg-[#FAF9F6] transition">
                      <td className="py-3 pr-3">
                        <img
                          src={p.coverImage}
                          alt={p.title}
                          onClick={() =>
                            setLightbox({
                              title: `${p.title}（${p.skuCode}）`,
                              subtitle: `${p.spaceName} · ${p.styleName} · ¥${p.basePrice.toLocaleString()}/${p.priceUnit}起`,
                              images: p.galleryImages && p.galleryImages.length > 0 ? p.galleryImages : [p.coverImage],
                              index: 0
                            })
                          }
                          title="点击弹出高清大图与多图画廊"
                          className="w-20 h-14 rounded-lg object-cover border border-[#E2DDD4] cursor-zoom-in hover:scale-105 transition shadow-sm"
                        />
                      </td>
                      <td className="py-2">
                        <div className="font-semibold">{p.title}</div>
                        <div className="text-[#666] font-mono">{p.skuCode}</div>
                      </td>
                      <td className="py-2">{p.spaceName} · {p.styleName}</td>
                      <td className="py-2 font-bold">¥{p.basePrice.toLocaleString()}/{p.priceUnit}</td>
                      <td className="py-2">{p.viewCount.toLocaleString()} / <span className="text-[#9E784B] font-semibold">{p.shareCount}</span></td>
                      <td className="py-2 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProd({ ...p });
                            setProdModalOpen(true);
                          }}
                          className="px-2.5 py-1 rounded border border-[#CCC] hover:border-[#111] cursor-pointer"
                        >
                          编辑
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id, p.title)}
                          className="px-2.5 py-1 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          删除
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. 全端应用与分发下载中心（含二维码） */}
        {tab === 'distribution' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {(data?.distributions || []).map((d: any) => {
              const dlUrl = `${window.location.origin}/api/distributions/${d.platform}/download`;
              return (
                <div key={d.platform} className="bg-white rounded-2xl p-5 border border-[#E5E0D6] flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">{d.name}</span>
                      <span className="px-2 py-0.5 rounded-full text-xs bg-[#F6F5F2] text-[#9E784B]">v{d.version}</span>
                    </div>
                    <div className="flex justify-center py-2 bg-[#FAF9F6] rounded-xl">
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(dlUrl)}`}
                        alt={d.name}
                        onClick={() =>
                          setLightbox({
                            title: `${d.name} · 扫码下载二维码`,
                            subtitle: `版本 v${d.version} · 手机扫码即可直接下载`,
                            images: [`https://api.qrserver.com/v1/create-qr-code/?size=420x420&margin=12&data=${encodeURIComponent(dlUrl)}`],
                            index: 0
                          })
                        }
                        title="点击放大二维码"
                        className="w-32 h-32 bg-white p-1.5 rounded-lg border cursor-zoom-in hover:scale-105 transition"
                      />
                    </div>
                    <p className="text-xs text-[#555] leading-relaxed">{d.releaseNotes}</p>
                    <div className="text-xs text-[#777]">文件：{d.fileName}（{d.size}）· 已下载 {d.downloadCount} 次</div>
                  </div>
                  <a href={`/api/distributions/${d.platform}/download`} className="block text-center py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold">
                    后台一键下载分发包
                  </a>
                </div>
              );
            })}
          </div>
        )}

        {/* 6. 版权 / 隐私政策 / 用户协议 / 行业国标在线管理 */}
        {tab === 'legal_brand' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
              <h2 className="text-sm font-bold">品牌信息、版权声明、备案号与版本号</h2>
              <div className="space-y-2.5 text-xs">
                {[
                  { key: 'brandName', label: '品牌名称' },
                  { key: 'companyName', label: '企业主体全称' },
                  { key: 'copyright', label: '版权声明（全端页脚展示）' },
                  { key: 'icpNumber', label: 'ICP 备案号' },
                  { key: 'policeRecord', label: '公安联网备案号' },
                  { key: 'version', label: '全端版本号' },
                  { key: 'hotline', label: '全国 400 热线' },
                  { key: 'email', label: '商务/招商邮箱' },
                  { key: 'address', label: '总部展厅地址' }
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block text-[#555] font-medium mb-1">{f.label}</label>
                    <input value={brandCfg[f.key] || ''} onChange={(e) => setBrandCfg({ ...brandCfg, [f.key]: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]" />
                  </div>
                ))}
              </div>
              <button onClick={() => saveSettings({ brandInfo: brandCfg })} className="w-full py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold cursor-pointer">
                保存品牌与版权信息（全站实时同步）
              </button>
            </div>

            <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold">用户协议 / 隐私保护政策 / 家具定制国标在线编辑</h2>
                <div className="flex gap-1.5 text-xs">
                  {[
                    { k: 'user_agreement', label: '用户协议' },
                    { k: 'privacy_policy', label: '隐私政策' },
                    { k: 'custom_service_terms', label: '定制与国标协议' }
                  ].map((item) => (
                    <button
                      key={item.k}
                      onClick={() => setActiveLegalKey(item.k as any)}
                      className={`px-3 py-1.5 rounded-lg border cursor-pointer ${activeLegalKey === item.k ? 'bg-[#111111] text-white border-[#111111]' : 'bg-white border-[#DDD]'}`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[#555] mb-1">协议标题</label>
                    <input
                      value={activeDoc.title || ''}
                      onChange={(e) => setLegalDocs({ ...legalDocs, [activeLegalKey]: { ...activeDoc, title: e.target.value } })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDD]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#555] mb-1">版本号</label>
                    <input
                      value={activeDoc.version || ''}
                      onChange={(e) => setLegalDocs({ ...legalDocs, [activeLegalKey]: { ...activeDoc, version: e.target.value } })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDD]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[#555] mb-1">协议正文内容（支持随时修改并同步官网/小程序/App）</label>
                  <textarea
                    rows={12}
                    value={activeDoc.content || ''}
                    onChange={(e) => setLegalDocs({ ...legalDocs, [activeLegalKey]: { ...activeDoc, content: e.target.value } })}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DDD] leading-6"
                  />
                </div>
                <button onClick={() => saveLegalDoc(activeLegalKey)} className="px-6 py-2.5 rounded-full bg-[#9E784B] text-white text-xs font-semibold cursor-pointer">
                  保存当前协议并同步全端
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 7. 收款总开关 / 企业短信 / 动态域名 */}
        {tab === 'payment_sms' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">收款总开关与通道</h2>
                <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                  <input type="checkbox" checked={Boolean(payCfg.enableOnlinePayment)} onChange={(e) => setPayCfg({ ...payCfg, enableOnlinePayment: e.target.checked })} />
                  <span>{payCfg.enableOnlinePayment ? '已开启' : '纯展示'}</span>
                </label>
              </div>
              <div className="space-y-2">
                {(payCfg.channels || []).map((ch: any, idx: number) => (
                  <div key={ch.code} className="p-3 rounded-xl bg-[#FAF9F6] flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold">{ch.name}</div>
                      <div className="text-[#666]">{ch.providerNote}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={ch.enabled}
                      onChange={(e) => {
                        const next = [...payCfg.channels];
                        next[idx] = { ...ch, enabled: e.target.checked };
                        setPayCfg({ ...payCfg, channels: next });
                      }}
                    />
                  </div>
                ))}
              </div>
              <button onClick={() => saveSettings({ paymentConfig: payCfg })} className="w-full py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold cursor-pointer">
                保存收款配置
              </button>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
              <h2 className="text-sm font-bold">企业/第三方短信配置</h2>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[#555] mb-1">短信服务商</label>
                  <select value={smsCfg.activeProvider} onChange={(e) => setSmsCfg({ ...smsCfg, activeProvider: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]">
                    <option value="huawei">华为云短信 MSG SMS（主推）</option>
                    <option value="aliyun">阿里云短信</option>
                    <option value="tencent">腾讯云短信</option>
                    <option value="third_party">第三方企业 HTTP 短信网关</option>
                    <option value="mock">测试模式</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#555] mb-1">短信签名</label>
                  <input value={smsCfg.signature || ''} onChange={(e) => setSmsCfg({ ...smsCfg, signature: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]" />
                </div>
                <div>
                  <label className="block text-[#555] mb-1">防刷冷却间隔（秒）</label>
                  <input type="number" value={smsCfg.cooldownSeconds || 60} onChange={(e) => setSmsCfg({ ...smsCfg, cooldownSeconds: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]" />
                </div>
              </div>
              <button onClick={() => saveSettings({ smsConfig: smsCfg })} className="w-full py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold cursor-pointer">
                保存短信配置
              </button>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
              <h2 className="text-sm font-bold">动态域名配置（随时可改）</h2>
              <div className="space-y-2.5 text-xs">
                {['primaryDomain', 'wwwDomain', 'adminDomain', 'apiDomain', 'mediaDomain'].map((k) => (
                  <div key={k}>
                    <label className="block text-[#555] font-mono mb-1">{k}</label>
                    <input value={domainCfg[k] || ''} onChange={(e) => setDomainCfg({ ...domainCfg, [k]: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD] font-mono" />
                  </div>
                ))}
              </div>
              <button onClick={() => saveSettings({ domainConfig: domainCfg })} className="w-full py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold cursor-pointer">
                保存动态域名
              </button>
            </div>
          </div>
        )}

        {/* 8. 管理员密码 + 二次认证安全设置与审计日志 */}
        {tab === 'security' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleChangeSecurity} className="lg:col-span-5 bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-5">
              <h2 className="text-base font-bold">管理员密码与二次认证 (2FA) 设置</h2>
              <div className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5E0D6] flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-[#111111]">启用登录二次安全认证 (2FA)</div>
                  <div className="text-xs text-[#475569] mt-0.5">
                    {secForm.require2FA ? '已开启：下次登录需校验绑定手机 6 位短信安全码' : '已关闭：仅需管理员账号密码即可直接登录'}
                  </div>
                </div>
                <label className="flex items-center gap-2 font-semibold cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    className="w-5 h-5 accent-[#9E784B]"
                    checked={secForm.require2FA}
                    onChange={(e) => setSecForm({ ...secForm, require2FA: e.target.checked })}
                  />
                  <span>{secForm.require2FA ? '开启' : '关闭'}</span>
                </label>
              </div>
              <div className="text-sm text-[#475569]">
                当前账号：<b className="text-[#111]">{data?.securityInfo?.username}</b> · 2FA 手机：<b className="font-mono">{data?.securityInfo?.maskedAdminPhone}</b>
              </div>
              <div className="space-y-3.5 text-sm">
                <div>
                  <label className="block text-[#334155] font-medium mb-1">原登录密码（修改密码时必填）</label>
                  <input type="password" value={secForm.oldPassword} onChange={(e) => setSecForm({ ...secForm, oldPassword: e.target.value })} placeholder="验证原密码" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                </div>
                <div>
                  <label className="block text-[#334155] font-medium mb-1">新登录密码（至少 6 位，不修改请留空）</label>
                  <input type="password" value={secForm.newPassword} onChange={(e) => setSecForm({ ...secForm, newPassword: e.target.value })} placeholder="输入新登录密码" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                </div>
                <div>
                  <label className="block text-[#334155] font-medium mb-1">绑定 2FA 二次认证手机号</label>
                  <input value={secForm.adminPhone} onChange={(e) => setSecForm({ ...secForm, adminPhone: e.target.value })} placeholder="11 位管理员手机号" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                </div>
              </div>
              <button type="submit" className="w-full py-3 rounded-full bg-[#111111] text-white text-sm font-semibold cursor-pointer">
                保存管理员安全与 2FA 设置
              </button>
            </form>

            <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-3">
              <h2 className="text-sm font-bold">RBAC 安全操作与敏感查阅审计日志</h2>
              <div className="space-y-2 text-xs max-h-96 overflow-y-auto">
                {(data?.auditLogs || []).map((log: any) => (
                  <div key={log.id} className="p-3 rounded-xl bg-[#FAF9F6] flex justify-between gap-3">
                    <div>
                      <span className="font-bold">{log.operator}</span> ({log.role}) · <span className="font-mono text-[#9E784B]">{log.action}</span>
                      <div className="text-[#4B4B4B] mt-0.5">{log.target}</div>
                    </div>
                    <span className="text-[#777] font-mono shrink-0">{log.createdAt}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* 商品新增 / 编辑可视化弹窗 */}
      {prodModalOpen && editingProd && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleSaveProduct} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{editingProd.id ? '编辑极简家具商品' : '新增自定义极简家具'}</h3>
              <button type="button" onClick={() => setProdModalOpen(false)} className="text-[#555] cursor-pointer">✕</button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[#555] mb-1">商品名称 *</label>
                <input required value={editingProd.title || ''} onChange={(e) => setEditingProd({ ...editingProd, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]" />
              </div>
              <div>
                <label className="block text-[#555] mb-1">核心卖点副标题</label>
                <input value={editingProd.subtitle || ''} onChange={(e) => setEditingProd({ ...editingProd, subtitle: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]" />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[#555] mb-1">基准价 (¥) *</label>
                  <input required type="number" value={editingProd.basePrice || 0} onChange={(e) => setEditingProd({ ...editingProd, basePrice: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]" />
                </div>
                <div>
                  <label className="block text-[#555] mb-1">计价单位</label>
                  <input value={editingProd.priceUnit || '套'} onChange={(e) => setEditingProd({ ...editingProd, priceUnit: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]" />
                </div>
                <div>
                  <label className="block text-[#555] mb-1">所属空间</label>
                  <select
                    value={editingProd.spaceCode || 'living'}
                    onChange={(e) => {
                      const map: Record<string, string> = { living: '客厅空间', whole_house: '全屋定制', bedroom: '卧室空间', dining: '餐厅空间', study: '书房空间', entryway: '玄关与阳台' };
                      setEditingProd({ ...editingProd, spaceCode: e.target.value, spaceName: map[e.target.value] || '客厅空间' });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD]"
                  >
                    <option value="living">客厅空间</option>
                    <option value="whole_house">全屋定制</option>
                    <option value="bedroom">卧室空间</option>
                    <option value="dining">餐厅空间</option>
                    <option value="study">书房空间</option>
                    <option value="entryway">玄关与阳台</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[#555] mb-1">主图高清实拍 URL</label>
                <input value={editingProd.coverImage || ''} onChange={(e) => setEditingProd({ ...editingProd, coverImage: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD] font-mono" />
              </div>
              {editingProd.coverImage && (
                <img src={editingProd.coverImage} alt="预览" className="w-full h-36 object-cover rounded-xl border" />
              )}
            </div>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setProdModalOpen(false)} className="px-4 py-2.5 rounded-full border text-xs cursor-pointer">取消</button>
              <button type="submit" className="flex-1 py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold cursor-pointer">保存并同步全端</button>
            </div>
          </form>
        </div>
      )}

      {/* 全局高清图片点击放大灯箱（支持多图画廊切换） */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl border border-white/20"
          >
            <div className="px-6 py-4 border-b border-[#E5E0D6] flex items-center justify-between gap-4">
              <div>
                <div className="text-base font-bold text-[#111111]">{lightbox.title}</div>
                {lightbox.subtitle && <div className="text-sm text-[#475569] mt-0.5">{lightbox.subtitle}</div>}
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="px-3.5 py-1.5 rounded-lg bg-[#F6F5F2] hover:bg-[#EAE5DC] text-sm font-semibold text-[#111111] cursor-pointer"
              >
                关闭 ✕
              </button>
            </div>

            <div className="relative bg-[#111111] flex items-center justify-center min-h-[380px] max-h-[70vh]">
              <img
                src={lightbox.images[lightbox.index]}
                alt={lightbox.title}
                className="max-h-[68vh] max-w-full object-contain"
              />
              {lightbox.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox({ ...lightbox, index: (lightbox.index - 1 + lightbox.images.length) % lightbox.images.length })
                    }
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 text-[#111111] text-lg font-bold shadow-lg cursor-pointer"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightbox({ ...lightbox, index: (lightbox.index + 1) % lightbox.images.length })}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 text-[#111111] text-lg font-bold shadow-lg cursor-pointer"
                  >
                    ›
                  </button>
                </>
              )}
            </div>

            {lightbox.images.length > 1 && (
              <div className="px-6 py-3 bg-[#FAF9F6] border-t border-[#E5E0D6] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-x-auto">
                  {lightbox.images.map((img, i) => (
                    <img
                      key={i}
                      src={img}
                      onClick={() => setLightbox({ ...lightbox, index: i })}
                      className={`w-16 h-12 rounded-lg object-cover cursor-pointer border-2 ${
                        lightbox.index === i ? 'border-[#9E784B]' : 'border-transparent opacity-70'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm font-semibold text-[#475569] shrink-0">
                  {lightbox.index + 1} / {lightbox.images.length}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
