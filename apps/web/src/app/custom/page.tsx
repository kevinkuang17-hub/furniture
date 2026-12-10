'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

export default function BespokeStudioPage() {
  const [bootstrap, setBootstrap] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<number>(1);
  const [customMode, setCustomMode] = useState<'single' | 'whole_house' | 'villa' | 'cad'>('single');
  const [dimIndex, setDimIndex] = useState(0);
  const [areaSqm, setAreaSqm] = useState(8);
  const [boardCode, setBoardCode] = useState('egger_eu');
  const [fabricCode, setFabricCode] = useState('italy_nappa');
  const [hardwareCode, setHardwareCode] = useState('blum_austria');
  const [lightingCode, setLightingCode] = useState('smart_led');
  const [colorCode, setColorCode] = useState('cream_white');
  const [engravingText, setEngravingText] = useState('AIKSTAR · BESPOKE');
  const [quote, setQuote] = useState<any>(null);

  // 下单 / 预约弹窗
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [payChannel, setPayChannel] = useState<'wechat' | 'alipay' | 'third_party' | 'corporate_bank'>('wechat');
  const [resultMsg, setResultMsg] = useState('');

  useEffect(() => {
    fetch('/api/bootstrap').then((r) => r.json()).then(setBootstrap).catch(() => {});
    fetch('/api/products').then((r) => r.json()).then((d) => setProducts(d.items || [])).catch(() => {});
  }, []);

  const currentProduct = products.find((p) => p.id === selectedId) || products[0];

  useEffect(() => {
    if (!currentProduct) return;
    const dim = currentProduct.bespokeDimensions?.[dimIndex] || { delta: 0 };
    fetch('/api/bespoke/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: currentProduct.id,
        dimensionDelta: dim.delta,
        boardCode,
        fabricCode,
        hardwareCode,
        lightingCode,
        areaSqm,
        engravingText
      })
    })
      .then((r) => r.json())
      .then(setQuote)
      .catch(() => {});
  }, [currentProduct, dimIndex, boardCode, fabricCode, hardwareCode, lightingCode, areaSqm, engravingText]);

  const paymentEnabled = Boolean(bootstrap?.paymentSwitch?.enableOnlinePayment);

  async function handleSubmitAction(actionType: 'lead' | 'sample_box' | 'order') {
    if (!customerName || !phone) return setResultMsg('请填写您的称呼与手机号');
    if (actionType === 'order' && paymentEnabled) {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          userPhone: phone,
          shippingAddress: address,
          channelSource: 'h5',
          orderMode: 'custom_deposit',
          totalAmount: quote?.totalEstimate || currentProduct?.basePrice || 8680,
          payChannel,
          items: [{ productTitle: currentProduct?.title, specSummary: `${boardCode} / ${fabricCode} / ${colorCode}`, unitPrice: quote?.totalEstimate || 8680, qty: 1 }]
        })
      });
      const data = await res.json();
      setResultMsg(`订单 ${data.order?.orderNo} 已创建！需付定金 ¥${data.order?.payableAmount?.toLocaleString()}（通道：${payChannel}）。`);
    } else {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadType: actionType === 'sample_box' ? 'sample_box' : 'bespoke_plan',
          customerName,
          phone,
          city: address,
          bespokeSnapshot: quote,
          sourceChannel: 'web',
          remark: actionType === 'sample_box' ? '申领6块高定材质小样礼盒' : `高定模式:${customMode} 铭牌:${engravingText}`
        })
      });
      const data = await res.json();
      setResultMsg(data.message || '提交成功');
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#181818]">
      <header className="bg-white border-b border-[#E8E6E1] px-6 h-16 flex items-center justify-between">
        <Link href="/" className="text-sm font-semibold tracking-widest">← 返回 AIKSTAR 极简家具官网</Link>
        <div className="text-xs text-[#B8956A] font-medium">Aikstar Bespoke Studio · 多样化高端定制工作台</div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* 4 大高端定制模式切换 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { id: 'single', title: '单品深度高定', desc: '沙发模块/坐深/意大利真皮选配' },
            { id: 'whole_house', title: '全屋柜类高定', desc: '一门到顶衣柜/铝框衣帽间/岛台' },
            { id: 'villa', title: '大平层/别墅整案', desc: '整屋极简方案一键核价微调' },
            { id: 'cad', title: '非标/来图高定 VIP', desc: '毫米级异形定制 · 首席设计师1对1' }
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setCustomMode(m.id as any)}
              className={`p-4 rounded-2xl text-left border transition ${
                customMode === m.id ? 'bg-[#181818] text-white border-[#181818]' : 'bg-white border-[#E5E1D8] hover:border-[#B8956A]'
              }`}
            >
              <div className="text-sm font-semibold">{m.title}</div>
              <div className={`text-xs mt-1 ${customMode === m.id ? 'text-white/75' : 'text-[#777]'}`}>{m.desc}</div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 左侧：实时高清实拍展示 + 预设极简款切换 */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white rounded-2xl overflow-hidden border border-[#E8E4DC]">
              {currentProduct && (
                <img src={currentProduct.coverImage} alt={currentProduct.title} className="w-full h-80 sm:h-96 object-cover" />
              )}
              <div className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#B8956A]">{currentProduct?.spaceName} · {currentProduct?.styleName}</span>
                  <span className="text-xs text-[#777]">专属激光铭牌：{engravingText}</span>
                </div>
                <h1 className="text-xl font-semibold">{currentProduct?.title}</h1>
                <p className="text-xs text-[#666]">{currentProduct?.subtitle}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-[#E8E4DC]">
              <div className="text-xs font-semibold mb-3">快速切换基础高定款式（24款极简预设）</div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                {products.slice(0, 12).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setSelectedId(p.id);
                      setDimIndex(0);
                    }}
                    className={`p-1.5 rounded-xl border text-left ${selectedId === p.id ? 'border-[#B8956A] bg-[#FAF7F2]' : 'border-[#EEE]'}`}
                  >
                    <img src={p.coverImage} alt={p.title} className="w-full h-14 object-cover rounded-lg" />
                    <div className="text-[11px] font-medium truncate mt-1">{p.title}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 右侧：顶配多维选配器 + 实时估价 + 预约/小样/可开关下单 */}
          <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-[#E8E4DC] space-y-5">
            <div className="p-4 rounded-xl bg-[#F6F5F2] flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs text-[#666]">实时高定参考总价</div>
                <div className="text-3xl font-semibold mt-0.5">¥{(quote?.totalEstimate || currentProduct?.basePrice || 0).toLocaleString()}</div>
              </div>
              <div className="text-right text-xs">
                <div className="text-[#B8956A] font-medium">
                  {paymentEnabled ? `支持在线支付定金（30%：¥${(quote?.depositAmount || 0).toLocaleString()}）` : '当前为展示/高定留资模式（后台可一键开启收款）'}
                </div>
                <div className="text-[#777] mt-0.5">免费顺丰寄送 6 块自选材质小样礼盒</div>
              </div>
            </div>

            {/* 尺寸或投影面积 */}
            <div className="space-y-2">
              <div className="text-xs font-semibold">1. 规格 / 投影面积选配</div>
              {currentProduct?.priceUnit === '㎡' ? (
                <div className="flex items-center gap-3">
                  <input type="range" min={3} max={30} value={areaSqm} onChange={(e) => setAreaSqm(Number(e.target.value))} className="flex-1 accent-[#B8956A]" />
                  <span className="text-xs font-semibold w-20 text-right">{areaSqm} ㎡</span>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {(currentProduct?.bespokeDimensions || []).map((d: any, idx: number) => (
                    <button
                      key={idx}
                      onClick={() => setDimIndex(idx)}
                      className={`px-3 py-2 rounded-xl text-xs border text-left ${dimIndex === idx ? 'border-[#181818] bg-[#F6F5F2] font-semibold' : 'border-[#E5E1D8]'}`}
                    >
                      {d.label} {d.delta > 0 ? `(+¥${d.delta})` : ''}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 顶配板材/面材 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold">2. 环保板材 / 饰面</div>
                <select value={boardCode} onChange={(e) => setBoardCode(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#DDD] text-xs bg-white">
                  {(bootstrap?.bespokeMaterials?.boards || []).map((b: any) => (
                    <option key={b.code} value={b.code}>{b.name} ({b.eco}) {b.delta > 0 ? `+¥${b.delta}/㎡` : ''}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold">3. 顶奢皮料 / 面料</div>
                <select value={fabricCode} onChange={(e) => setFabricCode(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#DDD] text-xs bg-white">
                  {(bootstrap?.bespokeMaterials?.fabrics || []).map((f: any) => (
                    <option key={f.code} value={f.code}>{f.name} {f.delta > 0 ? `+¥${f.delta}` : ''}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold">4. 顶配五金系统</div>
                <select value={hardwareCode} onChange={(e) => setHardwareCode(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#DDD] text-xs bg-white">
                  {(bootstrap?.bespokeMaterials?.hardware || []).map((h: any) => (
                    <option key={h.code} value={h.code}>{h.name} {h.delta > 0 ? `+¥${h.delta}` : ''}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold">5. 智能氛围灯光</div>
                <select value={lightingCode} onChange={(e) => setLightingCode(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#DDD] text-xs bg-white">
                  {(bootstrap?.bespokeMaterials?.lighting || []).map((l: any) => (
                    <option key={l.code} value={l.code}>{l.name} {l.delta > 0 ? `+¥${l.delta}` : ''}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* 极简色卡 + 专属铭牌 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div className="space-y-2">
                <div className="text-xs font-semibold">6. 极简高定色卡</div>
                <div className="flex flex-wrap gap-2">
                  {(bootstrap?.bespokeMaterials?.colors || []).map((c: any) => (
                    <button
                      key={c.code}
                      onClick={() => setColorCode(c.code)}
                      title={c.name}
                      className={`w-7 h-7 rounded-full border ${colorCode === c.code ? 'ring-2 ring-[#B8956A] ring-offset-2' : 'border-[#CCC]'}`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold">7. 免费激光雕刻高定铭牌</div>
                <input value={engravingText} onChange={(e) => setEngravingText(e.target.value)} maxLength={24} className="w-full px-3 py-2 rounded-xl border border-[#DDD] text-xs" />
              </div>
            </div>

            {/* 客户提交与可开关收款区 */}
            <div className="pt-4 border-t border-[#EFECE7] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="您的称呼" className="px-3 py-2 rounded-xl border border-[#DDD] text-xs" />
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="手机号码" className="px-3 py-2 rounded-xl border border-[#DDD] text-xs" />
                <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="城市/收货地址" className="px-3 py-2 rounded-xl border border-[#DDD] text-xs" />
              </div>

              {paymentEnabled && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[#475569] font-medium">选择收款通道：</span>
                    {[
                      { code: 'wechat', label: '微信支付' },
                      { code: 'alipay', label: '支付宝' },
                      { code: 'third_party', label: '第三方聚合收款' },
                      { code: 'corporate_bank', label: '企业对公银行转账' }
                    ].map((ch) => (
                      <button
                        key={ch.code}
                        onClick={() => setPayChannel(ch.code as any)}
                        className={`px-3 py-1.5 rounded-lg border cursor-pointer ${payChannel === ch.code ? 'border-[#111111] bg-[#F6F5F2] font-bold' : 'border-[#DDD]'}`}
                      >
                        {ch.label}
                      </button>
                    ))}
                  </div>
                  {payChannel === 'corporate_bank' && bootstrap?.paymentSwitch?.corporateBank && (
                    <div className="p-4 rounded-xl bg-[#FAF5EE] border border-[#E6D5BC] text-xs space-y-1">
                      <div className="font-bold text-[#111111]">企业对公银行收款信息</div>
                      <div>开户户名：<b>{bootstrap.paymentSwitch.corporateBank.accountName}</b></div>
                      <div>开户银行：{bootstrap.paymentSwitch.corporateBank.bankName}（{bootstrap.paymentSwitch.corporateBank.branchName}）</div>
                      <div className="flex items-center gap-2">
                        <span>对公账号：<b className="font-mono">{bootstrap.paymentSwitch.corporateBank.accountNumber}</b></span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(bootstrap.paymentSwitch.corporateBank.accountNumber);
                            alert('已复制企业对公银行账号！');
                          }}
                          className="px-2 py-0.5 rounded bg-[#111111] text-white cursor-pointer"
                        >
                          一键复制
                        </button>
                      </div>
                      <div className="text-[#7A5930]">{bootstrap.paymentSwitch.corporateBank.transferNote}</div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {paymentEnabled ? (
                  <button onClick={() => handleSubmitAction('order')} className="flex-1 py-3 rounded-full bg-[#181818] text-white text-xs font-medium">
                    立即在线下单（付 30% 定金 ¥{(quote?.depositAmount || 0).toLocaleString()}）
                  </button>
                ) : (
                  <button onClick={() => handleSubmitAction('lead')} className="flex-1 py-3 rounded-full bg-[#181818] text-white text-xs font-medium">
                    保存高定方案并免费预约量尺
                  </button>
                )}
                <button onClick={() => handleSubmitAction('sample_box')} className="px-4 py-3 rounded-full border border-[#B8956A] text-[#B8956A] text-xs font-medium">
                  免费领材质小样礼盒
                </button>
              </div>
              {resultMsg && <div className="p-3 rounded-xl bg-[#F6F5F2] text-xs text-[#181818]">{resultMsg}</div>}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
