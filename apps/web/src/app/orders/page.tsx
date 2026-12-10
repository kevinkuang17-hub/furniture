'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

export default function CustomerOrderCenterPage() {
  const [userToken, setUserToken] = useState<string>('');
  const [userInfo, setUserInfo] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);

  // 登录/注册表单状态
  const [authTab, setAuthTab] = useState<'sms' | 'password'>('sms');
  const [isRegister, setIsRegister] = useState(false);
  const [phone, setPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [smsTip, setSmsTip] = useState('');
  const [authErr, setAuthErr] = useState('');

  // 大厂订单中心 Tab 与搜索
  const [activeTab, setActiveTab] = useState<'all' | 'pending_pay' | 'in_production' | 'shipping' | 'completed' | 'leads'>('all');
  const [searchKw, setSearchKw] = useState('');
  const [detailOrder, setDetailOrder] = useState<any>(null);

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('aikstar_user_token') || '' : '';
    if (saved) setUserToken(saved);
  }, []);

  async function loadUserOrders(tok = userToken) {
    if (!tok) return;
    const res = await fetch('/api/user/orders', {
      headers: { Authorization: `Bearer ${tok}` }
    });
    if (res.status === 401) {
      localStorage.removeItem('aikstar_user_token');
      setUserToken('');
      return;
    }
    const data = await res.json();
    if (data.ok) {
      setUserInfo(data.user);
      setOrders(data.orders || []);
      setLeads(data.leads || []);
    }
  }

  useEffect(() => {
    if (userToken) loadUserOrders(userToken).catch(() => {});
  }, [userToken]);

  async function handleSendSms() {
    if (!phone) return setSmsTip('请先输入 11 位手机号');
    const res = await fetch('/api/sms/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, scene: 'login' })
    });
    const data = await res.json();
    setSmsTip(data.debugCode ? `${data.message}（验证码: ${data.debugCode}）` : data.message);
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthErr('');
    const endpoint = authTab === 'sms' ? '/api/auth/login-sms' : '/api/auth/login-password';
    const payload = authTab === 'sms' ? { phone, smsCode, name } : { phone, password, isRegister, name };
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setAuthErr(data.message || '登录失败');
      return;
    }
    localStorage.setItem('aikstar_user_token', data.token);
    setUserToken(data.token);
    setUserInfo(data.user);
  }

  function handleLogout() {
    localStorage.removeItem('aikstar_user_token');
    setUserToken('');
    setUserInfo(null);
    setOrders([]);
  }

  // ==================== 未登录：大厂级会员登录 / 注册界面 ====================
  if (!userToken) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-[#0f172a] flex flex-col">
        <header className="bg-white border-b border-[#E5E2DC] px-6 h-16 flex items-center justify-between">
          <Link href="/" className="text-sm font-bold tracking-widest text-[#111111]">← 返回 AIKSTAR 极简家具</Link>
          <span className="text-sm text-[#475569]">会员中心 · 我的订单与专车定位</span>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-8 border border-[#E5E0D6] shadow-xl space-y-6">
            <div className="text-center space-y-1.5">
              <div className="text-xl font-bold tracking-[0.2em]">AIKSTAR 会员中心</div>
              <p className="text-sm text-[#475569]">登录后即可查看您的全部极简定制订单、发货状态与专车实时定位</p>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F6F5F2] text-sm">
              <button
                type="button"
                onClick={() => { setAuthTab('sms'); setAuthErr(''); }}
                className={`py-2 rounded-lg font-semibold cursor-pointer ${authTab === 'sms' ? 'bg-white text-[#111111] shadow-sm' : 'text-[#64748B]'}`}
              >
                手机验证码登录/注册
              </button>
              <button
                type="button"
                onClick={() => { setAuthTab('password'); setAuthErr(''); }}
                className={`py-2 rounded-lg font-semibold cursor-pointer ${authTab === 'password' ? 'bg-white text-[#111111] shadow-sm' : 'text-[#64748B]'}`}
              >
                账号密码登录
              </button>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5">手机号码</label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="请输入 11 位手机号"
                  className="w-full px-4 py-3 rounded-xl border border-[#CBD5E1] text-base"
                />
              </div>

              {authTab === 'sms' ? (
                <div>
                  <label className="block text-sm font-semibold mb-1.5">短信验证码（未注册自动创建账号）</label>
                  <div className="flex gap-2">
                    <input
                      required
                      value={smsCode}
                      onChange={(e) => setSmsCode(e.target.value)}
                      placeholder="6 位短信验证码"
                      className="flex-1 px-4 py-3 rounded-xl border border-[#CBD5E1] text-base"
                    />
                    <button type="button" onClick={handleSendSms} className="px-4 py-3 rounded-xl border border-[#111111] text-sm font-semibold whitespace-nowrap cursor-pointer">
                      获取验证码
                    </button>
                  </div>
                  {smsTip && <div className="text-xs text-[#9E784B] mt-1.5">{smsTip}</div>}
                </div>
              ) : (
                <>
                  {isRegister && (
                    <div>
                      <label className="block text-sm font-semibold mb-1.5">您的称呼</label>
                      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="如：陈先生" className="w-full px-4 py-3 rounded-xl border border-[#CBD5E1] text-base" />
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-semibold mb-1.5">登录密码</label>
                    <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="至少 6 位密码" className="w-full px-4 py-3 rounded-xl border border-[#CBD5E1] text-base" />
                  </div>
                  <div className="text-right">
                    <button type="button" onClick={() => setIsRegister(!isRegister)} className="text-xs text-[#9E784B] underline cursor-pointer">
                      {isRegister ? '已有账号？去密码登录' : '没有密码？注册新账号'}
                    </button>
                  </div>
                </>
              )}

              {authErr && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{authErr}</div>}

              <button type="submit" className="w-full py-3.5 rounded-full bg-[#111111] text-white text-base font-semibold hover:opacity-90 cursor-pointer">
                {authTab === 'sms' ? '一键登录 / 注册' : isRegister ? '立即注册并登录' : '登录查看我的订单'}
              </button>

              <div className="text-center text-xs text-[#64748B]">
                登录即同意 <Link href="/legal/user_agreement" className="underline">《用户服务协议》</Link> 与 <Link href="/legal/privacy_policy" className="underline">《隐私保护政策》</Link>
              </div>
            </form>
          </div>
        </main>
      </div>
    );
  }

  // ==================== 已登录：大厂级个人订单与物流中心 ====================
  const filteredOrders = orders.filter((o) => {
    const matchTab = activeTab === 'all' || o.status === activeTab;
    const kw = searchKw.trim().toLowerCase();
    const matchKw = !kw || o.orderNo.toLowerCase().includes(kw) || (o.items || []).some((it: any) => it.productTitle.toLowerCase().includes(kw));
    return matchTab && matchKw;
  });

  const stepIndex = (node: string) => {
    if (node.includes('已完成')) return 4;
    if (node.includes('配送')) return 3;
    if (node.includes('开料') || node.includes('封边') || node.includes('质检')) return 2;
    return 1;
  };

  return (
    <div className="min-h-screen bg-[#F6F5F2] text-[#0f172a]">
      <header className="bg-white border-b border-[#E5E2DC] px-6 h-16 flex items-center justify-between">
        <Link href="/" className="text-sm font-bold tracking-widest text-[#111111]">← 返回 AIKSTAR 极简家具</Link>
        <div className="flex items-center gap-4 text-sm">
          <span><b>{userInfo?.name}</b>（{userInfo?.phone}）· <span className="text-[#9E784B] font-semibold">{userInfo?.level}</span></span>
          <button onClick={handleLogout} className="px-3.5 py-1.5 rounded-full border border-[#CBD5E1] text-xs cursor-pointer">退出登录</button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* 顶部会员概览卡片 */}
        <div className="bg-[#181818] text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-[#E6C596] tracking-widest uppercase">AIKSTAR MEMBER CENTER</div>
            <h1 className="text-2xl font-bold">我的订单与全屋定制进度中心</h1>
          </div>
          <div className="flex items-center gap-6 text-center">
            <div><div className="text-2xl font-bold">{orders.length}</div><div className="text-xs text-white/70">全部订单</div></div>
            <div><div className="text-2xl font-bold text-[#E6C596]">{orders.filter((o) => o.status === 'shipping').length}</div><div className="text-xs text-white/70">专车配送中</div></div>
            <div><div className="text-2xl font-bold">{leads.length}</div><div className="text-xs text-white/70">量尺预约</div></div>
          </div>
        </div>

        {/* 大厂级状态分类 Tab + 搜索栏 */}
        <div className="bg-white rounded-2xl p-4 border border-[#E5E0D6] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2 text-sm">
            {[
              { id: 'all', label: `全部订单 (${orders.length})` },
              { id: 'pending_pay', label: '待支付' },
              { id: 'in_production', label: '生产质检中' },
              { id: 'shipping', label: '专车配送中' },
              { id: 'completed', label: '已完成' },
              { id: 'leads', label: `我的量尺预约 (${leads.length})` }
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as any)}
                className={`px-4 py-2 rounded-full font-semibold transition cursor-pointer ${
                  activeTab === t.id ? 'bg-[#111111] text-white' : 'bg-[#F6F5F2] text-[#334155] hover:bg-[#EAE5DC]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {activeTab !== 'leads' && (
            <input
              value={searchKw}
              onChange={(e) => setSearchKw(e.target.value)}
              placeholder="搜索订单号或商品名称..."
              className="px-4 py-2 rounded-full border border-[#CBD5E1] text-sm w-60"
            />
          )}
        </div>

        {/* 我的量尺预约列表 */}
        {activeTab === 'leads' ? (
          <div className="space-y-4">
            {leads.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-[#E5E0D6] text-sm text-[#475569]">暂无量尺预约记录</div>
            ) : (
              leads.map((l) => (
                <div key={l.id} className="bg-white rounded-2xl p-6 border border-[#E5E0D6] flex flex-wrap justify-between gap-4">
                  <div className="space-y-1">
                    <div className="font-mono font-bold">预约单号：{l.leadNo}</div>
                    <div className="text-sm text-[#334155]">城市/面积：{l.city} {l.areaSqm} · 偏好风格：{l.stylePreference}</div>
                    <div className="text-sm text-[#475569]">专属量尺设计师：<b>{l.assignedDesigner}</b></div>
                  </div>
                  <div className="text-right">
                    <span className="px-3 py-1 rounded-full bg-[#FAF5EE] text-[#9E784B] text-xs font-bold">{l.status}</span>
                    <div className="text-xs text-[#64748B] mt-2">{l.createdAt}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          /* 大厂标准订单卡片列表 */
          <div className="space-y-6">
            {filteredOrders.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-[#E5E0D6] space-y-3">
                <div className="text-base font-semibold text-[#334155]">当前分类下暂无订单</div>
                <Link href="/custom" className="inline-block px-6 py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold">去定制我的极简家具 →</Link>
              </div>
            ) : (
              filteredOrders.map((o) => {
                const curStep = stepIndex(o.productionNode || '');
                return (
                  <div key={o.orderNo} className="bg-white rounded-2xl border border-[#E5E0D6] overflow-hidden shadow-sm">
                    <div className="px-6 py-4 bg-[#FAF9F6] border-b border-[#E5E0D6] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-3 text-sm">
                        <span className="font-mono font-bold">订单号：{o.orderNo}</span>
                        <span className="text-[#64748B]">{o.createdAt}</span>
                        <span className="px-3 py-0.5 rounded-full bg-[#9E784B] text-white text-xs font-semibold">{o.productionNode}</span>
                      </div>
                      <button onClick={() => setDetailOrder(o)} className="text-sm font-semibold text-[#9E784B] hover:underline cursor-pointer">
                        查看电子发货单明细 →
                      </button>
                    </div>

                    <div className="p-6 space-y-6">
                      {/* 4 步大厂标准履约进度条 */}
                      <div className="grid grid-cols-4 gap-2 text-center text-xs">
                        {['1. 确认下单', '2. 工厂精工生产', '3. 专车/物流发货', '4. 白手套安装签收'].map((label, idx) => (
                          <div key={idx} className={`py-2 rounded-xl font-semibold ${idx + 1 <= curStep ? 'bg-[#111111] text-white' : 'bg-[#F2EFE9] text-[#64748B]'}`}>
                            {idx + 1 <= curStep ? '✓ ' : ''}{label}
                          </div>
                        ))}
                      </div>

                      {/* 商品与金额 */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pb-5 border-b border-[#EFECE7]">
                        <div className="md:col-span-7 space-y-2">
                          {(o.items || []).map((it: any, idx: number) => (
                            <div key={idx}>
                              <div className="font-bold text-base">{it.productTitle} × {it.qty}</div>
                              <div className="text-sm text-[#475569] mt-0.5">{it.specSummary}</div>
                            </div>
                          ))}
                          <div className="text-xs text-[#64748B]">收货地址：{o.customerName}（{o.userPhone}）· {o.shippingAddress}</div>
                        </div>
                        <div className="md:col-span-5 md:text-right space-y-1">
                          <div className="text-sm text-[#475569]">订单总额：¥{o.totalAmount?.toLocaleString()}</div>
                          <div className="text-xl font-bold text-[#9E784B]">实付 / 应付：¥{o.payableAmount?.toLocaleString()}</div>
                          <div className="text-xs text-[#64748B]">发货单位：{o.exportConfig?.senderCompany || 'Aikstar 中心仓'}</div>
                        </div>
                      </div>

                      {/* 自配送专车实时定位模块 或 第三方大件物流 */}
                      {o.logistics?.deliveryType === 'self_delivery' && o.vehicle ? (
                        <div className="p-5 rounded-2xl bg-[#181818] text-white space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse" />
                              <span className="font-bold">Aikstar 防震专车配送中 · {o.vehicle.plateNumber}</span>
                            </div>
                            <span className="text-xs px-3 py-1 rounded-full bg-[#9E784B] font-semibold">{o.logistics.estimatedArrival}</span>
                          </div>
                          <div className="text-sm text-white/90">
                            送货司机：<b>{o.vehicle.driverName}</b>（{o.vehicle.driverPhone}） · {o.vehicle.vehicleType}
                          </div>
                          <div className="p-3 rounded-xl bg-white/10 flex flex-wrap items-center justify-between gap-2 text-sm">
                            <span>📍 当前位置：<b>{o.vehicle.currentLocation}</b>（车速 {o.vehicle.speedKmh} km/h）</span>
                            <a
                              href={`https://uri.amap.com/marker?position=${o.vehicle.lng},${o.vehicle.lat}&name=${encodeURIComponent(`Aikstar专车 ${o.vehicle.plateNumber}`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-4 py-1.5 rounded-full bg-white text-[#111111] text-xs font-bold"
                            >
                              地图实时定位 →
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div className="p-4 rounded-xl bg-[#F6F5F2] text-sm flex flex-wrap justify-between gap-2">
                          <span>物流承运：<b>{o.logistics?.carrierName || '第三方大件物流'}</b> · 运单号：<b className="font-mono">{o.logistics?.trackingNo || '待揽收'}</b></span>
                          <span className="text-[#9E784B] font-semibold">{o.logistics?.estimatedArrival}</span>
                        </div>
                      )}

                      {/* 物流轨迹 */}
                      <div className="space-y-2 pl-4 border-l-2 border-[#9E784B]">
                        {(o.logistics?.tracks || []).map((t: any, i: number) => (
                          <div key={i} className="text-sm">
                            <span className="text-xs font-mono text-[#64748B] mr-2">{t.time}</span>
                            <span>{t.desc}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </main>

      {/* 客户电子发货与签收明细单弹窗 */}
      {detailOrder && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-7 space-y-4 shadow-2xl">
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <div className="text-lg font-bold">{detailOrder.exportConfig?.headerTitle || 'Aikstar 极简家具电子明细单'}</div>
                <div className="text-xs text-[#475569] mt-1">发货单位：{detailOrder.exportConfig?.senderCompany}</div>
                <div className="text-xs text-[#475569]">收款单位：{detailOrder.exportConfig?.payeeCompany}</div>
              </div>
              <button onClick={() => setDetailOrder(null)} className="text-[#475569] cursor-pointer">✕</button>
            </div>
            <div className="text-sm space-y-1 bg-[#FAF9F6] p-4 rounded-xl">
              <div>订单号：<b className="font-mono">{detailOrder.orderNo}</b></div>
              <div>收货人：{detailOrder.customerName}（{detailOrder.userPhone}）</div>
              <div>收货地址：{detailOrder.shippingAddress}</div>
              {detailOrder.vehicle && <div>送货司机：{detailOrder.vehicle.driverName}（{detailOrder.vehicle.driverPhone}）· 车牌 {detailOrder.vehicle.plateNumber}</div>}
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setDetailOrder(null)} className="px-5 py-2 rounded-full border cursor-pointer">关闭</button>
              <button onClick={() => window.print()} className="px-5 py-2 rounded-full bg-[#111111] text-white font-semibold cursor-pointer">打印我的电子明细单</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
