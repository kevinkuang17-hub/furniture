import React, { useEffect, useState } from 'react';

type Tab = 'bi' | 'layout' | 'products' | 'leads' | 'orders' | 'vehicles' | 'distribution' | 'legal_brand' | 'payment_sms' | 'security' | 'manual';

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

  // 商品可视化编辑/新建 & 一键智能导入弹窗
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<any>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importText, setImportText] = useState('');

  // 量尺图纸与尺寸留底弹窗 & 带链接分享弹窗 & 预设底图管理弹窗
  const [measureModalLead, setMeasureModalLead] = useState<any>(null);
  const [shareLeadModal, setShareLeadModal] = useState<any>(null);
  const [tplModalOpen, setTplModalOpen] = useState(false);
  const [newTpl, setNewTpl] = useState({ name: '', category: '房子空间', imageUrl: '', defaultW: '3200', defaultH: '2750', defaultD: '600', tip: '' });
  const [measureForm, setMeasureForm] = useState({
    templateType: 'wardrobe_wall',
    widthMm: '3400',
    heightMm: '2750',
    depthMm: '600',
    beamObstacleNote: '',
    socketNote: '',
    photoUrl: ''
  });

  // 订单打印明细弹窗 & 导出抬头配置弹窗 & 物流/自配送司机配置弹窗
  const [printOrder, setPrintOrder] = useState<any>(null);
  const [exportCfgOpen, setExportCfgOpen] = useState(false);
  const [exportCfg, setExportCfg] = useState<any>({
    headerTitle: 'Aikstar 极简家具 — 生产、发货与安装签收明细单',
    senderCompany: '艾克星极简家居科技有限公司（佛山顺德乐从中心仓）',
    payeeCompany: '艾克星极简家居科技有限公司',
    footerNote: '请核对货物外包装完好及配件齐全后签收；主体框架 3 年质保，服务热线 400-888-2026',
    includeConsignee: true,
    includeItems: true,
    includePayee: true,
    includeSender: true,
    includeDriver: true
  });
  const [logisticsOrder, setLogisticsOrder] = useState<any>(null);
  const [logisticsForm, setLogisticsForm] = useState({
    deliveryType: 'self_delivery',
    carrierName: '德邦大件物流',
    trackingNo: '',
    vehicleId: 1,
    estimatedArrival: '预计明日 18:00 前送达并安装',
    newTrackDesc: ''
  });

  // 新增自配送车辆表单 & 自动派单开关
  const [newVehicle, setNewVehicle] = useState({ driverName: '', driverPhone: '', plateNumber: '', vehicleType: '4.2米防震厢式货车', currentLocation: '佛山顺德中心仓待命' });
  const [autoDispatch, setAutoDispatch] = useState(true);

  // 修改密码/2FA手机与开关表单
  const [secForm, setSecForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '', adminPhone: '', require2FA: false });

  // 忘记密码重置弹窗状态（支持手机短信找回 + 企业恢复口令找回）
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetMode, setResetMode] = useState<'sms' | 'key'>('sms');
  const [resetForm, setResetForm] = useState({ phone: '', smsCode: '', recoveryKey: '', newPassword: '' });
  const [resetMsg, setResetMsg] = useState('');

  // 动态品牌官网地址（解决独立后台域名点击返回官网无效的问题）
  const [websiteUrl, setWebsiteUrl] = useState('https://home.aikstar.cn');

  // 一键清除预配数据状态
  const [clearTargets, setClearTargets] = useState({ products: true, leads: true, orders: true, vehicles: true, visits: true });
  const [clearConfirmText, setClearConfirmText] = useState('');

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
    if (json.settings?.dispatchConfig) setAutoDispatch(Boolean(json.settings.dispatchConfig.autoDispatchEnabled));
    if (json.settings?.orderExportConfig) setExportCfg(json.settings.orderExportConfig);
    if (json.securityInfo) {
      setSecForm((prev) => ({ ...prev, require2FA: Boolean(json.securityInfo.require2FA) }));
    }
  }

  useEffect(() => {
    // 无论是否登录，先获取当前动态配置的品牌官网地址
    fetch('/api/bootstrap')
      .then((r) => r.json())
      .then((b) => {
        if (b?.domainConfig?.wwwDomain) {
          const proto = b.domainConfig.protocol || window.location.protocol.replace(':', '') || 'https';
          setWebsiteUrl(`${proto}://${b.domainConfig.wwwDomain}`);
        } else if (window.location.port === '3001') {
          setWebsiteUrl(`${window.location.protocol}//${window.location.hostname}`);
        }
      })
      .catch(() => {
        if (window.location.port === '3001') {
          setWebsiteUrl(`${window.location.protocol}//${window.location.hostname}`);
        }
      });
  }, []);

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
    if (secForm.newPassword && secForm.newPassword !== secForm.confirmPassword) {
      showToast('两次输入的新密码不一致，请核对');
      return;
    }
    const res = await fetch('/api/admin/auth/change-password', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(secForm)
    });
    const json = await res.json();
    showToast(json.message || '安全配置已更新');
    if (json.ok) setSecForm((prev) => ({ ...prev, oldPassword: '', newPassword: '', confirmPassword: '', adminPhone: '' }));
    loadDashboard();
  }

  async function handleSendResetSms() {
    setResetMsg('');
    const res = await fetch('/api/admin/auth/send-reset-sms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: resetForm.phone })
    });
    const json = await res.json();
    setResetMsg(json.message || '已发送');
  }

  async function handleResetPasswordBySms(e: React.FormEvent) {
    e.preventDefault();
    setResetMsg('');
    const endpoint = resetMode === 'sms' ? '/api/admin/auth/reset-password-sms' : '/api/admin/auth/reset-password-key';
    const payload = resetMode === 'sms'
      ? { phone: resetForm.phone, smsCode: resetForm.smsCode, newPassword: resetForm.newPassword }
      : { recoveryKey: resetForm.recoveryKey, newPassword: resetForm.newPassword };
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    setResetMsg(json.message || '');
    if (json.ok) {
      setTimeout(() => {
        setResetModalOpen(false);
        setResetForm({ phone: '', smsCode: '', recoveryKey: '', newPassword: '' });
        setAuthMsg('密码已重置成功，请使用新密码登录');
      }, 1200);
    }
  }

  async function handleClearPresetData() {
    const res = await fetch('/api/admin/data/clear-presets', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ confirmText: clearConfirmText, targets: clearTargets })
    });
    const json = await res.json();
    showToast(json.message || '操作完成');
    if (json.ok) {
      setClearConfirmText('');
      loadDashboard();
    }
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

  async function handleSmartImport(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/products/smart-import', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ rawText: importText })
    });
    const json = await res.json();
    showToast(json.message || '智能导入完成');
    if (json.ok) {
      setImportModalOpen(false);
      setImportText('');
      loadDashboard();
    }
  }

  async function handleSmartMatch() {
    const res = await fetch('/api/admin/products/smart-match', { method: 'POST', headers: authHeaders() });
    const json = await res.json();
    showToast(json.message || '一键智能匹配完成');
    loadDashboard();
  }

  async function handleSmartArrange() {
    const res = await fetch('/api/admin/layout/smart-arrange', { method: 'POST', headers: authHeaders() });
    const json = await res.json();
    showToast(json.message || 'AI 智能排版完成');
    loadDashboard();
  }

  function shareLeadToStaff(l: any) {
    setShareLeadModal(l);
  }

  async function handleAddMeasureTemplate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/measure-templates', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(newTpl)
    });
    const json = await res.json();
    showToast(json.message || '底图已添加');
    if (json.ok) {
      setNewTpl({ name: '', category: '房子空间', imageUrl: '', defaultW: '3200', defaultH: '2750', defaultD: '600', tip: '' });
      loadDashboard();
    }
  }

  async function handleDeleteMeasureTemplate(id: number) {
    await fetch(`/api/admin/measure-templates/${id}`, { method: 'DELETE', headers: authHeaders() });
    showToast('底图已删除');
    loadDashboard();
  }

  async function acceptLeadOrder(l: any) {
    await fetch(`/api/admin/leads/${l.id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ dispatchStatus: 'accepted', status: 'contacted' })
    });
    showToast(`师傅【${l.assignedDesigner}】已确认接单，请及时联系客户上门`);
    loadDashboard();
  }

  async function saveMeasureDrawing(e: React.FormEvent) {
    e.preventDefault();
    if (!measureModalLead) return;
    const res = await fetch(`/api/admin/leads/${measureModalLead.id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({
        measureRecord: {
          templateType: measureForm.templateType,
          widthMm: measureForm.widthMm,
          heightMm: measureForm.heightMm,
          depthMm: measureForm.depthMm,
          beamObstacleNote: measureForm.beamObstacleNote,
          socketNote: measureForm.socketNote,
          photos: measureForm.photoUrl ? [measureForm.photoUrl] : (measureModalLead.measureRecord?.photos || [])
        }
      })
    });
    const json = await res.json();
    showToast(json.message || '量尺图纸与尺寸已留底归档');
    setMeasureModalLead(null);
    loadDashboard();
  }

  async function exportOrdersCsv() {
    const res = await fetch('/api/admin/orders/export-csv', { headers: { Authorization: `Bearer ${token}` } });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aikstar-orders-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('已导出订单明细 CSV（Excel 可直接打开）');
  }

  async function saveOrderLogistics(e: React.FormEvent) {
    e.preventDefault();
    if (!logisticsOrder) return;
    const res = await fetch(`/api/admin/orders/${logisticsOrder.orderNo}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({
        logistics: {
          deliveryType: logisticsForm.deliveryType,
          shippingStatus: 'in_transit',
          carrierName: logisticsForm.carrierName,
          trackingNo: logisticsForm.trackingNo,
          vehicleId: logisticsForm.deliveryType === 'self_delivery' ? Number(logisticsForm.vehicleId) : undefined,
          estimatedArrival: logisticsForm.estimatedArrival
        },
        newTrackDesc: logisticsForm.newTrackDesc
      })
    });
    const json = await res.json();
    showToast(json.message || '物流与配送信息已更新');
    setLogisticsOrder(null);
    loadDashboard();
  }

  async function handleAddVehicle(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/admin/vehicles', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(newVehicle)
    });
    const json = await res.json();
    showToast(json.message || '已添加车辆');
    if (json.ok) {
      setNewVehicle({ driverName: '', driverPhone: '', plateNumber: '', vehicleType: '4.2米防震厢式货车', currentLocation: '佛山顺德中心仓待命' });
      loadDashboard();
    }
  }

  async function simulateVehicleMove(v: any) {
    const nextLat = Number((v.lat + (Math.random() - 0.4) * 0.015).toFixed(4));
    const nextLng = Number((v.lng + (Math.random() - 0.4) * 0.015).toFixed(4));
    await fetch('/api/logistics/vehicle-location', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        vehicleId: v.id,
        lat: nextLat,
        lng: nextLng,
        speedKmh: Math.floor(35 + Math.random() * 25),
        status: 'delivering',
        currentLocation: `实时行驶中（GPS ${nextLat}, ${nextLng}）`
      })
    });
    showToast(`车辆 ${v.plateNumber} 实时 GPS 坐标已刷新`);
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
            <a href={websiteUrl} className="text-sm font-semibold text-[#9E784B] hover:underline">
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
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => { setResetMsg(''); setResetModalOpen(true); }}
                    className="text-xs font-medium text-[#9E784B] hover:underline cursor-pointer"
                  >
                    忘记密码？通过绑定手机重置 →
                  </button>
                </div>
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

        {/* 忘记密码：双通道自助找回重置弹窗（绑定手机短信 / 企业应急恢复口令） */}
        {resetModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
            <form onSubmit={handleResetPasswordBySms} className="bg-white rounded-2xl max-w-md w-full p-7 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#111111]">找回 / 重置管理员密码</h3>
                <button type="button" onClick={() => setResetModalOpen(false)} className="text-[#555] cursor-pointer">✕</button>
              </div>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F6F5F2] text-xs">
                <button
                  type="button"
                  onClick={() => { setResetMode('sms'); setResetMsg(''); }}
                  className={`py-2 rounded-lg font-semibold cursor-pointer ${resetMode === 'sms' ? 'bg-white text-[#111] shadow-sm' : 'text-[#64748B]'}`}
                >
                  绑定手机短信找回
                </button>
                <button
                  type="button"
                  onClick={() => { setResetMode('key'); setResetMsg(''); }}
                  className={`py-2 rounded-lg font-semibold cursor-pointer ${resetMode === 'key' ? 'bg-white text-[#111] shadow-sm' : 'text-[#64748B]'}`}
                >
                  企业应急口令找回
                </button>
              </div>
              {resetMode === 'sms' ? (
                <div className="space-y-3">
                  <input required value={resetForm.phone} onChange={(e) => setResetForm({ ...resetForm, phone: e.target.value })} placeholder="管理员绑定手机号" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                  <div className="flex gap-2">
                    <input required value={resetForm.smsCode} onChange={(e) => setResetForm({ ...resetForm, smsCode: e.target.value })} placeholder="6位短信验证码" className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                    <button type="button" onClick={handleSendResetSms} className="px-4 py-2.5 rounded-xl border border-[#111111] font-semibold whitespace-nowrap cursor-pointer">获取验证码</button>
                  </div>
                  <input required type="password" value={resetForm.newPassword} onChange={(e) => setResetForm({ ...resetForm, newPassword: e.target.value })} placeholder="设置新密码（至少 6 位）" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                </div>
              ) : (
                <div className="space-y-3">
                  <input required value={resetForm.recoveryKey} onChange={(e) => setResetForm({ ...resetForm, recoveryKey: e.target.value })} placeholder="输入服务器 .env 中配置的 ADMIN_RECOVERY_KEY" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] font-mono" />
                  <input required type="password" value={resetForm.newPassword} onChange={(e) => setResetForm({ ...resetForm, newPassword: e.target.value })} placeholder="设置新密码（至少 6 位）" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                </div>
              )}
              {resetMsg && <div className="p-3 rounded-xl bg-[#FAF5EE] text-xs font-medium text-[#7A5930]">{resetMsg}</div>}
              <button type="submit" className="w-full py-3 rounded-full bg-[#111111] text-white font-semibold cursor-pointer">确认重置管理员密码</button>
            </form>
          </div>
        )}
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
        <nav className="mt-5 space-y-1 text-sm flex-1 overflow-y-auto">
          {[
            { id: 'bi', label: 'BI 驾驶舱与访问日志' },
            { id: 'layout', label: '官网可视化装修与换肤' },
            { id: 'products', label: '极简商品智能管理' },
            { id: 'leads', label: '量尺派单与图纸留底' },
            { id: 'orders', label: '订单打印导出与物流' },
            { id: 'vehicles', label: '自配司机与车辆定位' },
            { id: 'distribution', label: '全端应用与分发下载' },
            { id: 'legal_brand', label: '版权 / 隐私 / 协议管理' },
            { id: 'payment_sms', label: '收款模式 / 对公 / 短信' },
            { id: 'security', label: '密码 2FA 与审计日志' },
            { id: 'manual', label: '📖 后台使用手册' }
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

        {/* 2. 预约量尺自动派单、分享师傅与图纸留底 CRM */}
        {tab === 'leads' && (
          <div className="bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold">预约量尺自动派单、分享师傅与图纸尺寸留底（共 {data?.leads?.length || 0} 条）</h2>
                <div className="text-xs text-[#475569] mt-0.5">支持一键分享工单给业务员/师傅、接单流转、按标准图纸填写毫米尺寸与现场拍照留底</div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setTplModalOpen(true)}
                  className="px-4 py-2 rounded-xl border border-[#111111] text-xs font-semibold cursor-pointer"
                >
                  🏠 管理预设房子 / 家具底图（{data?.measureTemplates?.length || 0} 套）
                </button>
                <label className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FAF5EE] border border-[#E6D5BC] text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoDispatch}
                    onChange={(e) => {
                      setAutoDispatch(e.target.checked);
                      saveSettings({ dispatchConfig: { autoDispatchEnabled: e.target.checked } });
                    }}
                  />
                  <span>{autoDispatch ? '✦ 智能自动派单：已开启' : '智能自动派单：已关闭'}</span>
                </label>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#EFECE7] text-[#475569]">
                  <tr>
                    <th className="py-2.5 pr-3">单号 / 预约时间</th>
                    <th className="py-2.5 pr-3">客户与手机号</th>
                    <th className="py-2.5 pr-3">城市 / 面积 / 风格</th>
                    <th className="py-2.5 pr-3">派单师傅与接单状态</th>
                    <th className="py-2.5 pr-3">量尺图纸与尺寸留底</th>
                    <th className="py-2.5">快捷操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EFE9]">
                  {(data?.leads || []).map((l: any) => (
                    <tr key={l.id} className="align-top hover:bg-[#FAF9F6]">
                      <td className="py-3 pr-3">
                        <div className="font-mono font-bold">{l.leadNo}</div>
                        <div className="text-[#475569] mt-0.5">{l.createdAt}</div>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[#FAF5EE] text-[#9E784B]">{l.leadType}</span>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-bold">{l.customerName}</div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono">{revealedPhones[l.id] || l.phone}</span>
                          {!revealedPhones[l.id] && (
                            <button onClick={() => revealLeadPhone(l.id)} className="text-[#9E784B] underline cursor-pointer">看明文</button>
                          )}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-medium">{l.city || '-'} · {l.areaSqm || '-'}</div>
                        <div className="text-[#475569]">风格：{l.stylePreference}</div>
                      </td>
                      <td className="py-3 pr-3 space-y-1">
                        <div className="font-bold">{l.assignedDesigner}</div>
                        <span className="inline-block px-2 py-0.5 rounded bg-[#F2EFE9] text-[#111]">
                          {l.dispatchStatus === 'onsite_done' ? '已上门留底' : l.dispatchStatus === 'accepted' ? '师傅已接单' : l.dispatchStatus === 'dispatched' ? '已自动派单' : '待派单'}
                        </span>
                      </td>
                      <td className="py-3 pr-3 max-w-xs">
                        {l.measureRecord ? (
                          <div className="space-y-1">
                            <div className="font-semibold text-green-700">✓ 已留底：{l.measureRecord.widthMm}×{l.measureRecord.heightMm}×{l.measureRecord.depthMm}mm</div>
                            <div className="text-[#475569]">{l.measureRecord.beamObstacleNote || '无梁柱避让'}</div>
                            <div className="flex gap-2 mt-1">
                              {l.measureRecord.generatedBlueprint && (
                                <img
                                  src={l.measureRecord.generatedBlueprint}
                                  alt="自动生成标注图纸"
                                  onClick={() => setLightbox({ title: `${l.leadNo} 自动生成量尺标注图纸`, subtitle: `尺寸：${l.measureRecord.widthMm}×${l.measureRecord.heightMm}×${l.measureRecord.depthMm}mm`, images: [l.measureRecord.generatedBlueprint, ...(l.measureRecord.photos || [])], index: 0 })}
                                  title="点击放大查看自动生成的标注图纸"
                                  className="w-20 h-14 rounded object-cover border-2 border-[#9E784B] cursor-zoom-in"
                                />
                              )}
                              {l.measureRecord.photos?.[0] && (
                                <img
                                  src={l.measureRecord.photos[0]}
                                  alt="量尺实拍"
                                  onClick={() => setLightbox({ title: `${l.leadNo} 现场量尺拍照留底`, subtitle: `尺寸：${l.measureRecord.widthMm}×${l.measureRecord.heightMm}×${l.measureRecord.depthMm}mm`, images: l.measureRecord.photos, index: 0 })}
                                  className="w-16 h-14 rounded object-cover border cursor-zoom-in"
                                />
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[#64748B]">待上门测量留底</span>
                        )}
                      </td>
                      <td className="py-3 space-y-1.5">
                        <div className="flex flex-wrap gap-1.5">
                          <button onClick={() => shareLeadToStaff(l)} className="px-2.5 py-1 rounded-lg border border-[#9E784B] text-[#9E784B] font-medium cursor-pointer">
                            分享给师傅
                          </button>
                          {l.dispatchStatus !== 'accepted' && l.dispatchStatus !== 'onsite_done' && (
                            <button onClick={() => acceptLeadOrder(l)} className="px-2.5 py-1 rounded-lg bg-[#111111] text-white cursor-pointer">
                              确认接单
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setMeasureModalLead(l);
                              setMeasureForm({
                                templateType: l.measureRecord?.templateType || 'wardrobe_wall',
                                widthMm: l.measureRecord?.widthMm || '3400',
                                heightMm: l.measureRecord?.heightMm || '2750',
                                depthMm: l.measureRecord?.depthMm || '600',
                                beamObstacleNote: l.measureRecord?.beamObstacleNote || '',
                                socketNote: l.measureRecord?.socketNote || '',
                                photoUrl: l.measureRecord?.photos?.[0] || ''
                              });
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#9E784B] text-white font-medium cursor-pointer"
                          >
                            录入量尺图纸
                          </button>
                        </div>
                        <select value={l.status} onChange={(e) => updateLeadStatus(l.id, e.target.value)} className="px-2 py-1 rounded-lg border border-[#CBD5E1] bg-white">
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

        {/* 3. 在线订单导出打印与物流配置 */}
        {tab === 'orders' && (
          <div className="bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold">订单明细管理、一键导出打印与物流/专车配置（共 {data?.orders?.length || 0} 笔）</h2>
                <div className="text-xs text-[#475569] mt-0.5">客户可在官网「查订单/物流」实时查看以下发货状态与自配送车辆位置</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setExportCfgOpen(true)} className="px-4 py-2.5 rounded-full border border-[#9E784B] text-[#9E784B] text-sm font-semibold cursor-pointer">
                  ⚙️ 配置抬头 / 发货与收款单位
                </button>
                <button onClick={exportOrdersCsv} className="px-5 py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold cursor-pointer">
                  ↓ 一键导出订单明细 (Excel/CSV)
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#EFECE7] text-[#475569]">
                  <tr>
                    <th className="py-2.5 pr-3">订单号 / 下单时间</th>
                    <th className="py-2.5 pr-3">客户 / 收货地址</th>
                    <th className="py-2.5 pr-3">商品与定制规格</th>
                    <th className="py-2.5 pr-3">总额 / 应付 / 通道</th>
                    <th className="py-2.5 pr-3">配送物流 / 关联司机</th>
                    <th className="py-2.5">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EFE9]">
                  {(data?.orders || []).map((o: any) => (
                    <tr key={o.orderNo} className="align-top hover:bg-[#FAF9F6]">
                      <td className="py-3 pr-3">
                        <div className="font-mono font-bold">{o.orderNo}</div>
                        <div className="text-[#475569] mt-0.5">{o.createdAt}</div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-bold">{o.customerName} ({o.userPhone})</div>
                        <div className="text-[#475569] mt-0.5 max-w-[190px]">{o.shippingAddress || '-'}</div>
                      </td>
                      <td className="py-3 pr-3 max-w-xs">
                        {(o.items || []).map((it: any, idx: number) => (
                          <div key={idx}>
                            <div className="font-semibold">{it.productTitle} × {it.qty}</div>
                            <div className="text-[#475569]">{it.specSummary}</div>
                          </div>
                        ))}
                      </td>
                      <td className="py-3 pr-3">
                        <div>总：¥{o.totalAmount?.toLocaleString()}</div>
                        <div className="font-bold text-[#9E784B]">付：¥{o.payableAmount?.toLocaleString()}</div>
                        <div className="text-[#475569]">{o.payChannel}</div>
                      </td>
                      <td className="py-3 pr-3">
                        {o.logistics?.deliveryType === 'self_delivery' && o.vehicle ? (
                          <div>
                            <span className="px-2 py-0.5 rounded bg-[#111111] text-white">自配专车 {o.vehicle.plateNumber}</span>
                            <div className="mt-1 font-medium">{o.vehicle.driverName} · {o.vehicle.driverPhone}</div>
                            <div className="text-green-700 mt-0.5">📍 {o.vehicle.currentLocation}</div>
                          </div>
                        ) : (
                          <div>
                            <span className="px-2 py-0.5 rounded bg-[#F2EFE9]">{o.logistics?.carrierName || '第三方物流'}</span>
                            <div className="font-mono mt-1">{o.logistics?.trackingNo || '待填单号'}</div>
                          </div>
                        )}
                      </td>
                      <td className="py-3 space-y-1.5">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            onClick={() => {
                              setLogisticsOrder(o);
                              setLogisticsForm({
                                deliveryType: o.logistics?.deliveryType || 'self_delivery',
                                carrierName: o.logistics?.carrierName || '德邦大件物流',
                                trackingNo: o.logistics?.trackingNo || '',
                                vehicleId: o.logistics?.vehicleId || 1,
                                estimatedArrival: o.logistics?.estimatedArrival || '预计明日送达并安装',
                                newTrackDesc: ''
                              });
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#9E784B] text-white font-medium cursor-pointer"
                          >
                            配置物流/司机
                          </button>
                          <button onClick={() => setPrintOrder(o)} className="px-2.5 py-1 rounded-lg border border-[#111111] font-medium cursor-pointer">
                            打印明细单
                          </button>
                        </div>
                        <select value={o.productionNode} onChange={(e) => updateOrderNode(o.orderNo, e.target.value)} className="px-2 py-1 rounded-lg border border-[#CBD5E1] bg-white">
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

        {/* 3.5 企业自配送司机资料与车辆实时定位监控 */}
        {tab === 'vehicles' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
              <h2 className="text-base font-bold">企业自配送司机资料与车辆实时 GPS 定位追踪</h2>
              <div className="space-y-4">
                {(data?.driverVehicles || []).map((v: any) => (
                  <div key={v.id} className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E5E0D6] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="px-3 py-1 rounded-lg bg-[#111111] text-white font-bold">{v.plateNumber}</span>
                        <span className="font-bold text-base">{v.driverName}（{v.driverPhone}）</span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                          {v.status === 'delivering' ? '配送行驶中' : '中心仓待命'}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => simulateVehicleMove(v)} className="px-3.5 py-1.5 rounded-lg border border-[#9E784B] text-[#9E784B] font-medium cursor-pointer">
                          刷新/模拟 GPS 定位
                        </button>
                        <a
                          href={`https://uri.amap.com/marker?position=${v.lng},${v.lat}&name=${encodeURIComponent(`Aikstar专车 ${v.plateNumber}`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 py-1.5 rounded-lg bg-[#111111] text-white font-medium"
                        >
                          高德地图查看位置 →
                        </a>
                      </div>
                    </div>
                    <div className="text-sm text-[#334155]">车型：{v.vehicleType}</div>
                    <div className="text-sm text-[#111111]">
                      📍 实时位置：<b>{v.currentLocation}</b> · 坐标：<span className="font-mono">{v.lat}, {v.lng}</span> · 车速 <b>{v.speedKmh} km/h</b>（更新：{v.updatedAt}）
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleAddVehicle} className="lg:col-span-4 bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4 h-fit">
              <h2 className="text-base font-bold">新增自配送司机与车辆资料</h2>
              <div className="space-y-3">
                <input required value={newVehicle.driverName} onChange={(e) => setNewVehicle({ ...newVehicle, driverName: e.target.value })} placeholder="司机姓名 *" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                <input required value={newVehicle.driverPhone} onChange={(e) => setNewVehicle({ ...newVehicle, driverPhone: e.target.value })} placeholder="司机手机号 *" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                <input required value={newVehicle.plateNumber} onChange={(e) => setNewVehicle({ ...newVehicle, plateNumber: e.target.value })} placeholder="车牌号（如 粤X·99A88）*" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                <input value={newVehicle.vehicleType} onChange={(e) => setNewVehicle({ ...newVehicle, vehicleType: e.target.value })} placeholder="车型与安装人员说明" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                <input value={newVehicle.currentLocation} onChange={(e) => setNewVehicle({ ...newVehicle, currentLocation: e.target.value })} placeholder="当前驻车/仓库位置" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
              </div>
              <button type="submit" className="w-full py-3 rounded-full bg-[#111111] text-white font-semibold cursor-pointer">
                + 添加司机与车辆
              </button>
            </form>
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
              <h2 className="text-base font-bold">极简家具商品库智能管理（共 {data?.products?.length || 0} 款）</h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setImportModalOpen(true)} className="px-4 py-2 rounded-full bg-[#9E784B] text-white text-xs font-semibold cursor-pointer">
                  ✦ 一键智能导入（自动归类/识别）
                </button>
                <button type="button" onClick={handleSmartMatch} className="px-4 py-2 rounded-full border border-[#9E784B] text-[#9E784B] text-xs font-semibold cursor-pointer">
                  ✦ 一键匹配配图与国标
                </button>
                <button type="button" onClick={handleSmartArrange} className="px-4 py-2 rounded-full border border-[#111111] text-[#111111] text-xs font-semibold cursor-pointer">
                  ✦ AI 智能排版
                </button>
                <button type="button" onClick={openNewProductModal} className="px-4 py-2 rounded-full bg-[#111111] text-white text-xs font-semibold cursor-pointer">
                  + 新增商品
                </button>
              </div>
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

        {/* 7. 收款模式（纯展示/在线/第三方聚合/企业对公）+ 短信 + 动态域名 */}
        {tab === 'payment_sms' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* 收款模式与第三方聚合支付配置 */}
              <div className="bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
                <h2 className="text-base font-bold">1. 收款模式总控与第三方聚合收款配置</h2>
                <div>
                  <label className="block text-[#334155] font-medium mb-1">当前业务收款模式</label>
                  <select
                    value={payCfg.tradeMode || 'showcase_only'}
                    onChange={(e) => setPayCfg({ ...payCfg, tradeMode: e.target.value, enableOnlinePayment: e.target.value !== 'showcase_only' })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white font-semibold"
                  >
                    <option value="showcase_only">纯展示 / 预约留资模式（不在线收款）</option>
                    <option value="online_all">在线下单收款模式（微信 / 支付宝 / 第三方聚合）</option>
                    <option value="corporate_transfer">企业对公银行收款模式（展示对公账号汇款）</option>
                    <option value="hybrid">全能混合模式（在线支付 + 企业对公银行转账）</option>
                  </select>
                </div>

                <div className="space-y-2">
                  {(payCfg.channels || []).map((ch: any, idx: number) => (
                    <div key={ch.code} className="p-3 rounded-xl bg-[#FAF9F6] flex items-center justify-between">
                      <div>
                        <div className="font-semibold">{ch.name}</div>
                        <div className="text-xs text-[#475569]">{ch.providerNote}</div>
                      </div>
                      <input
                        type="checkbox"
                        className="w-4 h-4 accent-[#9E784B]"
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

                <div className="pt-3 border-t border-[#EFECE7] space-y-2.5">
                  <div className="font-bold">第三方聚合收款参数（拉卡拉 / 汇付 / 易宝 / 通联）</div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      value={payCfg.thirdPartyConfig?.providerName || ''}
                      onChange={(e) => setPayCfg({ ...payCfg, thirdPartyConfig: { ...(payCfg.thirdPartyConfig || {}), providerName: e.target.value } })}
                      placeholder="第三方服务商名称"
                      className="px-3 py-2 rounded-xl border border-[#CBD5E1]"
                    />
                    <input
                      value={payCfg.thirdPartyConfig?.merchantId || ''}
                      onChange={(e) => setPayCfg({ ...payCfg, thirdPartyConfig: { ...(payCfg.thirdPartyConfig || {}), merchantId: e.target.value } })}
                      placeholder="第三方商户号 MchId"
                      className="px-3 py-2 rounded-xl border border-[#CBD5E1]"
                    />
                    <input
                      value={payCfg.thirdPartyConfig?.appId || ''}
                      onChange={(e) => setPayCfg({ ...payCfg, thirdPartyConfig: { ...(payCfg.thirdPartyConfig || {}), appId: e.target.value } })}
                      placeholder="第三方 AppID"
                      className="px-3 py-2 rounded-xl border border-[#CBD5E1]"
                    />
                    <input
                      type="password"
                      value={payCfg.thirdPartyConfig?.apiSecret || ''}
                      onChange={(e) => setPayCfg({ ...payCfg, thirdPartyConfig: { ...(payCfg.thirdPartyConfig || {}), apiSecret: e.target.value } })}
                      placeholder="API 密钥（AES加密保存）"
                      className="px-3 py-2 rounded-xl border border-[#CBD5E1]"
                    />
                  </div>
                </div>
                <button onClick={() => saveSettings({ paymentConfig: payCfg })} className="w-full py-3 rounded-full bg-[#111111] text-white font-semibold cursor-pointer">
                  保存收款模式与第三方支付配置
                </button>
              </div>

              {/* 企业对公收款银行信息配置 */}
              <div className="bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">2. 企业对公银行收款信息配置</h2>
                  <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(payCfg.corporateBank?.enabled)}
                      onChange={(e) => setPayCfg({ ...payCfg, corporateBank: { ...(payCfg.corporateBank || {}), enabled: e.target.checked } })}
                    />
                    <span>启用对公收款</span>
                  </label>
                </div>
                <div className="space-y-3">
                  {[
                    { k: 'accountName', label: '企业对公户名' },
                    { k: 'bankName', label: '开户银行' },
                    { k: 'branchName', label: '开户支行名称' },
                    { k: 'accountNumber', label: '对公银行账号' },
                    { k: 'cnapsCode', label: '银行联行号' },
                    { k: 'financePhone', label: '财务核验联系电话' },
                    { k: 'transferNote', label: '前台客户汇款提示语' }
                  ].map((f) => (
                    <div key={f.k}>
                      <label className="block text-[#475569] text-xs mb-1">{f.label}</label>
                      <input
                        value={payCfg.corporateBank?.[f.k] || ''}
                        onChange={(e) => setPayCfg({ ...payCfg, corporateBank: { ...(payCfg.corporateBank || {}), [f.k]: e.target.value } })}
                        className="w-full px-3.5 py-2 rounded-xl border border-[#CBD5E1]"
                      />
                    </div>
                  ))}
                </div>
                <button onClick={() => saveSettings({ paymentConfig: payCfg })} className="w-full py-3 rounded-full bg-[#9E784B] text-white font-semibold cursor-pointer">
                  保存企业对公收款信息（同步前台）
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
                <h2 className="text-base font-bold">3. 华为云 / 第三方企业短信配置</h2>
                <div className="space-y-3">
                  <select value={smsCfg.activeProvider} onChange={(e) => setSmsCfg({ ...smsCfg, activeProvider: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]">
                    <option value="huawei">华为云短信 MSG SMS（主推）</option>
                    <option value="aliyun">阿里云短信</option>
                    <option value="tencent">腾讯云短信</option>
                    <option value="third_party">第三方企业 HTTP 短信网关</option>
                    <option value="mock">测试模式</option>
                  </select>
                  <input value={smsCfg.signature || ''} onChange={(e) => setSmsCfg({ ...smsCfg, signature: e.target.value })} placeholder="企业短信签名" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                  <input type="number" value={smsCfg.cooldownSeconds || 60} onChange={(e) => setSmsCfg({ ...smsCfg, cooldownSeconds: Number(e.target.value) })} placeholder="防刷冷却秒数" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                </div>
                <button onClick={() => saveSettings({ smsConfig: smsCfg })} className="w-full py-2.5 rounded-full bg-[#111111] text-white font-semibold cursor-pointer">
                  保存短信配置
                </button>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-4">
                <h2 className="text-base font-bold">4. 动态域名配置（随时可改）</h2>
                <div className="grid grid-cols-2 gap-2.5">
                  {['primaryDomain', 'wwwDomain', 'adminDomain', 'apiDomain', 'mediaDomain'].map((k) => (
                    <div key={k}>
                      <label className="block text-[#475569] text-xs font-mono mb-1">{k}</label>
                      <input value={domainCfg[k] || ''} onChange={(e) => setDomainCfg({ ...domainCfg, [k]: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] font-mono" />
                    </div>
                  ))}
                </div>
                <button onClick={() => saveSettings({ domainConfig: domainCfg })} className="w-full py-2.5 rounded-full bg-[#111111] text-white font-semibold cursor-pointer">
                  保存动态域名
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 8. 管理员密码重置 + 2FA + 一键清除预配数据 + 审计日志 */}
        {tab === 'security' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={handleChangeSecurity} className="lg:col-span-6 bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-5">
                <h2 className="text-base font-bold">1. 管理员密码重置与二次认证 (2FA) 设置</h2>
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
                <div className="space-y-3 text-sm">
                  <div>
                    <label className="block text-[#334155] font-medium mb-1">原登录密码（修改密码时必填）</label>
                    <input type="password" value={secForm.oldPassword} onChange={(e) => setSecForm({ ...secForm, oldPassword: e.target.value })} placeholder="验证原密码" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[#334155] font-medium mb-1">新登录密码（至少 6 位）</label>
                      <input type="password" value={secForm.newPassword} onChange={(e) => setSecForm({ ...secForm, newPassword: e.target.value })} placeholder="输入新密码" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                    </div>
                    <div>
                      <label className="block text-[#334155] font-medium mb-1">确认新密码</label>
                      <input type="password" value={secForm.confirmPassword} onChange={(e) => setSecForm({ ...secForm, confirmPassword: e.target.value })} placeholder="再次输入新密码" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[#334155] font-medium mb-1">绑定 2FA / 找回密码手机号</label>
                    <input value={secForm.adminPhone} onChange={(e) => setSecForm({ ...secForm, adminPhone: e.target.value })} placeholder="11 位管理员手机号" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                  </div>
                </div>
                <button type="submit" className="w-full py-3 rounded-full bg-[#111111] text-white text-sm font-semibold cursor-pointer">
                  保存新密码与 2FA 安全设置
                </button>
              </form>

              {/* 一键清除预配演示数据卡片 */}
              <div className="lg:col-span-6 bg-white rounded-2xl p-6 border-2 border-red-200 space-y-5">
                <div>
                  <h2 className="text-base font-bold text-red-700">2. ⚠️ 一键清除预配演示数据（正式上线前清理）</h2>
                  <p className="text-xs text-[#475569] mt-1">
                    勾选需要清空的预配测试数据后，输入确认口令 <b className="font-mono text-red-700">CLEAR</b> 即可一键清零，随后通过「一键智能导入」录入您的正式商品与业务数据。
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                  {[
                    { k: 'products', label: `预配极简商品库（当前 ${data?.products?.length || 0} 款）` },
                    { k: 'leads', label: `预配预约量尺线索（当前 ${data?.leads?.length || 0} 条）` },
                    { k: 'orders', label: `预配演示订单（当前 ${data?.orders?.length || 0} 笔）` },
                    { k: 'vehicles', label: `预配自配司机与车辆（当前 ${data?.driverVehicles?.length || 0} 辆）` },
                    { k: 'visits', label: `历史访问统计与访客日志` }
                  ].map((item) => (
                    <label key={item.k} className="flex items-center gap-2.5 p-3 rounded-xl bg-red-50/60 border border-red-100 cursor-pointer">
                      <input
                        type="checkbox"
                        className="w-4 h-4 accent-red-600"
                        checked={(clearTargets as any)[item.k]}
                        onChange={(e) => setClearTargets({ ...clearTargets, [item.k]: e.target.checked })}
                      />
                      <span className="font-medium text-[#111111]">{item.label}</span>
                    </label>
                  ))}
                </div>

                <div className="space-y-2.5 pt-2">
                  <label className="block text-xs font-bold text-red-700">防误删确认：请输入 CLEAR 后点击清除</label>
                  <div className="flex gap-3">
                    <input
                      value={clearConfirmText}
                      onChange={(e) => setClearConfirmText(e.target.value)}
                      placeholder="输入 CLEAR"
                      className="flex-1 px-4 py-2.5 rounded-xl border border-red-300 font-mono uppercase"
                    />
                    <button
                      type="button"
                      onClick={handleClearPresetData}
                      className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold cursor-pointer whitespace-nowrap"
                    >
                      一键清除选中数据
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[#E5E0D6] space-y-3">
              <h2 className="text-base font-bold">3. RBAC 安全操作与敏感查阅审计日志</h2>
              <div className="space-y-2 text-xs max-h-80 overflow-y-auto">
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

        {/* 9. 内置后台使用手册 */}
        {tab === 'manual' && (
          <div className="bg-white rounded-2xl p-8 border border-[#E5E0D6] space-y-6 max-w-5xl">
            <div className="border-b border-[#EFECE7] pb-4">
              <h2 className="text-2xl font-bold text-[#111111]">📖 Aikstar 极简家具 · 管理后台使用手册</h2>
              <p className="text-sm text-[#475569] mt-1">涵盖安全登录、智能导入与排版、量尺自动派单与图纸留底、订单导出打印、自配车辆实时定位与收款配置</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[
                {
                  title: '1. 登录安全与 2FA 二次认证',
                  body: '默认仅需账号密码登录；进入「密码 2FA 与审计日志」可随时修改管理员密码、绑定手机并勾选开启二次认证（2FA）。所有查看客户明文手机号操作均自动记录审计日志。'
                },
                {
                  title: '2. 商品一键智能导入与智能排版',
                  body: '在「极简商品智能管理」点击「✦ 一键智能导入」，粘贴每行「商品名称, 价格, 卖点」或 JSON，系统自动识别空间、极简风格、匹配高清图与 ENF 国标；点击「✦ AI 智能排版」一键置顶爆款。'
                },
                {
                  title: '3. 官网可视化装修与 4 套换肤',
                  body: '在「官网可视化装修与换肤」自由切换极简暖白/意式暗黑/法式奶油/莫兰迪灰主题，上下排序 6 大楼层，编辑首屏主图与文案，保存后官网立即生效。'
                },
                {
                  title: '4. 量尺自动派单、分享与图纸留底',
                  body: '在「量尺派单与图纸留底」开启自动派单后，新预约自动按区域分配给空闲师傅；支持一键复制派单文案发微信给师傅，上门后点击「录入量尺图纸」按标准图填写毫米尺寸与现场拍照留底。'
                },
                {
                  title: '5. 订单导出打印与专车实时定位',
                  body: '在「订单打印导出与物流」支持一键导出 Excel(CSV) 与打印 A4 订单明细单；支持配置德邦/顺丰大件物流或关联企业自配送专车，客户可在官网「查订单/物流」实时查看车辆 GPS 位置。'
                },
                {
                  title: '6. 收款模式、第三方聚合与对公收款',
                  body: '在「收款模式 / 对公 / 短信」可自由切换纯展示留资、在线收款、企业对公银行转账或混合模式，支持配置拉卡拉/汇付/易宝等第三方收款及企业对公账户信息。'
                }
              ].map((m, idx) => (
                <div key={idx} className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E5E0D6] space-y-2">
                  <div className="font-bold text-base text-[#111111]">{m.title}</div>
                  <p className="text-sm text-[#334155] leading-relaxed">{m.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* 一键智能导入商品弹窗 */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <form onSubmit={handleSmartImport} className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">✦ 一键智能导入商品（自动识别价格、归类空间风格、匹配实拍图与国标）</h3>
              <button type="button" onClick={() => setImportModalOpen(false)} className="text-[#475569] cursor-pointer">✕</button>
            </div>
            <div className="flex items-center justify-between text-xs text-[#475569]">
              <span>支持粘贴 CSV / 每行「名称,价格,卖点」或 JSON 数组</span>
              <button
                type="button"
                onClick={() =>
                  setImportText(
                    '意式极简真皮模块转角沙发, 13800, 意大利头层纳帕牛皮 · 支持4.2米大横厅定制\n奶油风一门到顶免拉手衣柜, 1380, ENF级爱格板 · 标配百隆阻尼五金与感应灯带\n北美黑胡桃实木侘寂书桌, 4280, FAS级全实木直拼 · 双电机静音升降'
                  )
                }
                className="text-[#9E784B] font-semibold underline cursor-pointer"
              >
                一键填入示例数据体验
              </button>
            </div>
            <textarea
              required
              rows={7}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={'每行一条，例如：\n意式极简真皮模块沙发, 12800, 头层牛皮可定制\n全屋一门到顶极简衣柜, 1280, ENF环保板材'}
              className="w-full p-3.5 rounded-xl border border-[#CBD5E1] font-mono text-sm"
            />
            <div className="flex gap-3">
              <button type="button" onClick={() => setImportModalOpen(false)} className="px-5 py-2.5 rounded-full border cursor-pointer">取消</button>
              <button type="submit" className="flex-1 py-2.5 rounded-full bg-[#9E784B] text-white font-semibold cursor-pointer">
                开始智能识别、归类并一键导入
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 分享量尺工单给师傅/业务员弹窗（带微信/浏览器直开链接 + 二维码） */}
      {shareLeadModal && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">分享量尺工单给师傅 / 业务员 · {shareLeadModal.leadNo}</h3>
              <button type="button" onClick={() => setShareLeadModal(null)} className="text-[#475569] cursor-pointer">✕</button>
            </div>
            <div className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5E0D6] flex flex-col sm:flex-row items-center gap-4">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=6&data=${encodeURIComponent(shareLeadModal.shareLink || `${websiteUrl}/measure/${shareLeadModal.leadNo}`)}`}
                alt="微信扫码接单量尺"
                className="w-36 h-36 rounded-xl bg-white p-1.5 border shrink-0"
              />
              <div className="space-y-2 text-sm">
                <div className="font-bold">微信扫一扫或点击链接直接量尺出图</div>
                <div className="text-xs text-[#475569]">师傅无需登录后台，在微信或手机浏览器打开此链接即可确认接单、选择预设房子/家具底图、填尺寸自动出图并现场拍照提交！</div>
                <a
                  href={shareLeadModal.shareLink || `${websiteUrl}/measure/${shareLeadModal.leadNo}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block text-xs font-mono text-[#9E784B] underline break-all"
                >
                  {shareLeadModal.shareLink || `${websiteUrl}/measure/${shareLeadModal.leadNo}`}
                </a>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  const url = shareLeadModal.shareLink || `${websiteUrl}/measure/${shareLeadModal.leadNo}`;
                  const txt = `【Aikstar 量尺派单】单号：${shareLeadModal.leadNo}\n客户：${shareLeadModal.customerName}（${shareLeadModal.city} ${shareLeadModal.areaSqm}）\n指派师傅：${shareLeadModal.assignedDesigner}\n👉 请直接点击链接在微信/浏览器接单并自动生成量尺图纸：${url}`;
                  navigator.clipboard?.writeText(txt);
                  showToast('已复制带直达链接的派单文案，可直接发微信给师傅！');
                }}
                className="flex-1 py-3 rounded-full bg-[#111111] text-white font-semibold cursor-pointer"
              >
                一键复制「派单文案 + 微信可打开链接」
              </button>
              <a
                href={shareLeadModal.shareLink || `${websiteUrl}/measure/${shareLeadModal.leadNo}`}
                target="_blank"
                rel="noreferrer"
                className="px-5 py-3 rounded-full border border-[#9E784B] text-[#9E784B] font-semibold"
              >
                立即打开预览
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 后台管理预设房子图像 / 家具图像底图库弹窗 */}
      {tplModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">管理预设房子图像 / 家具图像底图库（师傅量尺时直接选用）</h3>
              <button type="button" onClick={() => setTplModalOpen(false)} className="text-[#475569] cursor-pointer">✕</button>
            </div>
            <form onSubmit={handleAddMeasureTemplate} className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5E0D6] grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <input required value={newTpl.name} onChange={(e) => setNewTpl({ ...newTpl, name: e.target.value })} placeholder="底图名称（如主卧衣柜墙）*" className="px-3 py-2 rounded-lg border bg-white" />
              <select value={newTpl.category} onChange={(e) => setNewTpl({ ...newTpl, category: e.target.value })} className="px-3 py-2 rounded-lg border bg-white">
                <option value="房子空间">房子空间 / 户型图</option>
                <option value="家具底图">家具标准底图</option>
              </select>
              <input required value={newTpl.imageUrl} onChange={(e) => setNewTpl({ ...newTpl, imageUrl: e.target.value })} placeholder="高清底图 URL *" className="px-3 py-2 rounded-lg border bg-white font-mono" />
              <input value={newTpl.defaultW} onChange={(e) => setNewTpl({ ...newTpl, defaultW: e.target.value })} placeholder="默认宽 W(mm)" className="px-3 py-2 rounded-lg border bg-white" />
              <input value={newTpl.defaultH} onChange={(e) => setNewTpl({ ...newTpl, defaultH: e.target.value })} placeholder="默认高 H(mm)" className="px-3 py-2 rounded-lg border bg-white" />
              <button type="submit" className="py-2 rounded-lg bg-[#111111] text-white font-semibold cursor-pointer">+ 添加到预设底图库</button>
            </form>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {(data?.measureTemplates || []).map((t: any) => (
                <div key={t.id} className="rounded-xl overflow-hidden border border-[#E5E0D6] bg-white">
                  <img
                    src={t.imageUrl}
                    alt={t.name}
                    onClick={() => setLightbox({ title: t.name, subtitle: `${t.category} · 默认 ${t.defaultW}×${t.defaultH}×${t.defaultD}mm`, images: [t.imageUrl], index: 0 })}
                    className="w-full h-32 object-cover cursor-zoom-in"
                  />
                  <div className="p-3 space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-[#9E784B] font-semibold">{t.category}</span>
                      <button type="button" onClick={() => handleDeleteMeasureTemplate(t.id)} className="text-xs text-red-600 cursor-pointer">删除</button>
                    </div>
                    <div className="font-bold text-sm truncate">{t.name}</div>
                    <div className="text-xs text-[#64748B]">默认：{t.defaultW}×{t.defaultH}×{t.defaultD}mm</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 量尺图纸与尺寸拍照留底弹窗 */}
      {measureModalLead && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <form onSubmit={saveMeasureDrawing} className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">量尺图纸与精准尺寸拍照留底 · {measureModalLead.leadNo}</h3>
                <div className="text-xs text-[#475569]">客户：{measureModalLead.customerName} · {measureModalLead.city} {measureModalLead.areaSqm}</div>
              </div>
              <button type="button" onClick={() => setMeasureModalLead(null)} className="text-[#475569] cursor-pointer">✕</button>
            </div>

            {/* 系统自动生成标准量尺 CAD 示意蓝图（实时标注填入的毫米尺寸） */}
            <div className="p-4 rounded-xl bg-[#0F172A] text-white">
              <div className="flex items-center justify-between mb-2 text-xs">
                <span>系统生成标准量尺 CAD 留底图纸（单位：mm）</span>
                <select
                  value={measureForm.templateType}
                  onChange={(e) => setMeasureForm({ ...measureForm, templateType: e.target.value })}
                  className="bg-[#1E293B] text-white px-2.5 py-1 rounded border border-white/20"
                >
                  <option value="wardrobe_wall">卧室一门到顶衣柜墙</option>
                  <option value="living_sofa_wall">客厅沙发 / 电视背景墙</option>
                  <option value="l_kitchen">L 型极简岛台橱柜</option>
                </select>
              </div>
              <svg viewBox="0 0 520 180" className="w-full h-40">
                <rect x="70" y="26" width="380" height="115" fill="none" stroke="#38BDF8" strokeWidth="2" />
                <line x1="165" y1="26" x2="165" y2="141" stroke="#38BDF8" strokeWidth="1" strokeDasharray="4 4" />
                <line x1="260" y1="26" x2="260" y2="141" stroke="#38BDF8" strokeWidth="1" strokeDasharray="4 4" />
                <line x1="355" y1="26" x2="355" y2="141" stroke="#38BDF8" strokeWidth="1" strokeDasharray="4 4" />
                <text x="260" y="18" textAnchor="middle" fill="#FDE047" fontSize="13">总宽 W = {measureForm.widthMm || '0'} mm</text>
                <text x="34" y="88" textAnchor="middle" fill="#FDE047" fontSize="13">H={measureForm.heightMm || '0'}</text>
                <text x="260" y="164" textAnchor="middle" fill="#94A3B8" fontSize="12">深度 D = {measureForm.depthMm || '0'} mm · 梁柱/电源备注：{measureForm.beamObstacleNote || '无'}</text>
              </svg>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-[#475569] mb-1">实测总宽 (mm)</label>
                <input required value={measureForm.widthMm} onChange={(e) => setMeasureForm({ ...measureForm, widthMm: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]" />
              </div>
              <div>
                <label className="block text-xs text-[#475569] mb-1">实测净高 (mm)</label>
                <input required value={measureForm.heightMm} onChange={(e) => setMeasureForm({ ...measureForm, heightMm: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]" />
              </div>
              <div>
                <label className="block text-xs text-[#475569] mb-1">预留深度 (mm)</label>
                <input required value={measureForm.depthMm} onChange={(e) => setMeasureForm({ ...measureForm, depthMm: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1]" />
              </div>
            </div>
            <input value={measureForm.beamObstacleNote} onChange={(e) => setMeasureForm({ ...measureForm, beamObstacleNote: e.target.value })} placeholder="梁柱 / 空调出风口 / 踢脚线避让说明" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
            <input value={measureForm.socketNote} onChange={(e) => setMeasureForm({ ...measureForm, socketNote: e.target.value })} placeholder="灯带电源 / 开关插座点位留底" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
            <input value={measureForm.photoUrl} onChange={(e) => setMeasureForm({ ...measureForm, photoUrl: e.target.value })} placeholder="现场量尺拍照图片 URL（支持华为云 OBS 图片链接）" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] font-mono" />

            <div className="flex gap-3">
              <button type="button" onClick={() => setMeasureModalLead(null)} className="px-5 py-2.5 rounded-full border cursor-pointer">取消</button>
              <button type="submit" className="flex-1 py-2.5 rounded-full bg-[#111111] text-white font-semibold cursor-pointer">保存量尺图纸与尺寸留底</button>
            </div>
          </form>
        </div>
      )}

      {/* 订单物流与自配送司机配置弹窗 */}
      {logisticsOrder && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <form onSubmit={saveOrderLogistics} className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">配置订单物流与自配送专车 · {logisticsOrder.orderNo}</h3>
              <button type="button" onClick={() => setLogisticsOrder(null)} className="text-[#475569] cursor-pointer">✕</button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[#475569] mb-1">配送模式</label>
                <select value={logisticsForm.deliveryType} onChange={(e) => setLogisticsForm({ ...logisticsForm, deliveryType: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]">
                  <option value="self_delivery">企业自配送专车（关联司机与实时 GPS 定位）</option>
                  <option value="third_party_express">第三方大件物流（德邦 / 顺丰快运 / 日日顺）</option>
                </select>
              </div>
              {logisticsForm.deliveryType === 'self_delivery' ? (
                <div>
                  <label className="block text-xs text-[#475569] mb-1">指派企业专车与司机</label>
                  <select value={logisticsForm.vehicleId} onChange={(e) => setLogisticsForm({ ...logisticsForm, vehicleId: Number(e.target.value) })} className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]">
                    {(data?.driverVehicles || []).map((v: any) => (
                      <option key={v.id} value={v.id}>{v.plateNumber} · {v.driverName}（{v.driverPhone}）</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <input value={logisticsForm.carrierName} onChange={(e) => setLogisticsForm({ ...logisticsForm, carrierName: e.target.value })} placeholder="物流公司名称" className="px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
                  <input value={logisticsForm.trackingNo} onChange={(e) => setLogisticsForm({ ...logisticsForm, trackingNo: e.target.value })} placeholder="物流运单号" className="px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] font-mono" />
                </div>
              )}
              <input value={logisticsForm.estimatedArrival} onChange={(e) => setLogisticsForm({ ...logisticsForm, estimatedArrival: e.target.value })} placeholder="预计送达与上门安装时间" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
              <input value={logisticsForm.newTrackDesc} onChange={(e) => setLogisticsForm({ ...logisticsForm, newTrackDesc: e.target.value })} placeholder="新增一条物流发货轨迹动态（选填）" className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1]" />
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={() => setLogisticsOrder(null)} className="px-5 py-2.5 rounded-full border cursor-pointer">取消</button>
              <button type="submit" className="flex-1 py-2.5 rounded-full bg-[#111111] text-white font-semibold cursor-pointer">保存并同步至客户端查询</button>
            </div>
          </form>
        </div>
      )}

      {/* 一键打印 A4 订单明细单弹窗（严格按自定义抬头、发货/收款单位、收货人、货物明细与司机资料渲染） */}
      {printOrder && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-8 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b-2 border-[#111111] pb-4 gap-4">
              <div>
                <div className="text-xl font-bold tracking-wider">{exportCfg.headerTitle}</div>
                {exportCfg.includeSender && <div className="text-sm text-[#334155] mt-1">发货单位：{exportCfg.senderCompany}</div>}
                {exportCfg.includePayee && <div className="text-sm text-[#334155]">收款单位：{exportCfg.payeeCompany}</div>}
              </div>
              <div className="text-right text-xs font-mono shrink-0">
                <div>订单号：{printOrder.orderNo}</div>
                <div>下单日期：{printOrder.createdAt}</div>
              </div>
            </div>

            {exportCfg.includeConsignee && (
              <div className="grid grid-cols-2 gap-3 text-sm bg-[#FAF9F6] p-4 rounded-xl border border-[#E5E0D6]">
                <div>收货人姓名：<b>{printOrder.customerName}</b></div>
                <div>联系电话：{printOrder.userPhone}</div>
                <div className="col-span-2">收货地址：{printOrder.shippingAddress}</div>
                <div>收款通道：{printOrder.payChannel}</div>
                <div>当前生产/交付节点：<b>{printOrder.productionNode}</b></div>
              </div>
            )}

            {exportCfg.includeItems && (
              <table className="w-full text-sm border border-[#E2DDD4]">
                <thead className="bg-[#F6F5F2]">
                  <tr>
                    <th className="p-2.5 border text-left">货物明细与高定规格</th>
                    <th className="p-2.5 border text-center">数量</th>
                    <th className="p-2.5 border text-right">金额</th>
                  </tr>
                </thead>
                <tbody>
                  {(printOrder.items || []).map((it: any, idx: number) => (
                    <tr key={idx}>
                      <td className="p-2.5 border"><b>{it.productTitle}</b><div className="text-xs text-[#475569]">{it.specSummary}</div></td>
                      <td className="p-2.5 border text-center">{it.qty}</td>
                      <td className="p-2.5 border text-right font-bold">¥{it.unitPrice?.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {exportCfg.includeDriver && (
              <div className="p-4 rounded-xl bg-[#F6F5F2] border border-[#E5E0D6] text-sm space-y-1">
                <div className="font-bold">送货司机与配送资料</div>
                {printOrder.logistics?.deliveryType === 'self_delivery' && printOrder.vehicle ? (
                  <div>
                    企业自配专车：<b>{printOrder.vehicle.plateNumber}</b> · 送货司机：<b>{printOrder.vehicle.driverName}</b>（{printOrder.vehicle.driverPhone}）· 车型：{printOrder.vehicle.vehicleType}
                  </div>
                ) : (
                  <div>
                    第三方大件物流：<b>{printOrder.logistics?.carrierName || '待指定'}</b> · 运单号：<b className="font-mono">{printOrder.logistics?.trackingNo || '-'}</b>
                  </div>
                )}
              </div>
            )}

            <div className="text-xs text-[#475569]">{exportCfg.footerNote}</div>
            <div className="flex justify-between items-center text-sm pt-2">
              <div>客户验收签字：_______________________</div>
              <div className="text-base font-bold">订单总额：¥{printOrder.totalAmount?.toLocaleString()}（应付 ¥{printOrder.payableAmount?.toLocaleString()}）</div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t">
              <button type="button" onClick={() => setPrintOrder(null)} className="px-5 py-2 rounded-full border cursor-pointer">关闭</button>
              <button type="button" onClick={() => window.print()} className="px-6 py-2 rounded-full bg-[#111111] text-white font-semibold cursor-pointer">
                🖨️ 立即打印订单明细单
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 订单导出与打印抬头/单位自定义配置弹窗 */}
      {exportCfgOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">配置订单导出与打印抬头 / 单位 / 字段</h3>
              <button type="button" onClick={() => setExportCfgOpen(false)} className="text-[#475569] cursor-pointer">✕</button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[#475569] mb-1">单据抬头标题</label>
                <input value={exportCfg.headerTitle || ''} onChange={(e) => setExportCfg({ ...exportCfg, headerTitle: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#CBD5E1]" />
              </div>
              <div>
                <label className="block text-xs text-[#475569] mb-1">发货单位名称</label>
                <input value={exportCfg.senderCompany || ''} onChange={(e) => setExportCfg({ ...exportCfg, senderCompany: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#CBD5E1]" />
              </div>
              <div>
                <label className="block text-xs text-[#475569] mb-1">收款单位名称</label>
                <input value={exportCfg.payeeCompany || ''} onChange={(e) => setExportCfg({ ...exportCfg, payeeCompany: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#CBD5E1]" />
              </div>
              <div>
                <label className="block text-xs text-[#475569] mb-1">单据底部签收与质保说明</label>
                <input value={exportCfg.footerNote || ''} onChange={(e) => setExportCfg({ ...exportCfg, footerNote: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-[#CBD5E1]" />
              </div>
              <div className="pt-2">
                <div className="text-xs font-bold text-[#334155] mb-2">勾选导出 CSV 与打印单据包含的板块：</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-sm">
                  {[
                    { k: 'includeConsignee', label: '收货人信息' },
                    { k: 'includeItems', label: '货物明细规格' },
                    { k: 'includePayee', label: '收款单位与金额' },
                    { k: 'includeSender', label: '发货单位' },
                    { k: 'includeDriver', label: '送货司机资料' }
                  ].map((f) => (
                    <label key={f.k} className="flex items-center gap-2 p-2 rounded-lg bg-[#FAF9F6] cursor-pointer">
                      <input type="checkbox" checked={Boolean(exportCfg[f.k])} onChange={(e) => setExportCfg({ ...exportCfg, [f.k]: e.target.checked })} />
                      <span>{f.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setExportCfgOpen(false)} className="px-5 py-2.5 rounded-full border cursor-pointer">取消</button>
              <button
                type="button"
                onClick={() => {
                  saveSettings({ orderExportConfig: exportCfg });
                  setExportCfgOpen(false);
                }}
                className="flex-1 py-2.5 rounded-full bg-[#111111] text-white font-semibold cursor-pointer"
              >
                保存导出与打印模板配置
              </button>
            </div>
          </div>
        </div>
      )}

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
