'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export default function CustomerOrderTrackPage() {
  const [query, setQuery] = useState('13800138001');
  const [orders, setOrders] = useState<any[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSearch(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/track?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      setOrders(data.items || []);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#0f172a]">
      <header className="bg-white border-b border-[#E5E2DC] px-6 h-16 flex items-center justify-between">
        <Link href="/" className="text-sm font-bold tracking-widest text-[#111111]">← 返回 AIKSTAR 极简家具</Link>
        <span className="text-sm text-[#475569]">客户订单、物流轨迹与专车实时定位查询</span>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#E5E0D6] shadow-sm space-y-4">
          <h1 className="text-2xl font-bold text-[#111111]">我的订单与实时物流 / 专车定位查询</h1>
          <p className="text-sm text-[#475569]">
            输入您的下单手机号或订单号（演示可查：<code className="font-mono font-semibold text-[#9E784B]">13800138001</code> 或 <code className="font-mono font-semibold text-[#9E784B]">AK202612100001</code>）
          </p>
          <form onSubmit={handleSearch} className="flex flex-wrap gap-3">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="输入 11 位手机号或订单号..."
              className="flex-1 min-w-[240px] px-4 py-3 rounded-xl border border-[#CBD5E1] text-base bg-white"
            />
            <button type="submit" className="px-7 py-3 rounded-xl bg-[#111111] text-white text-sm font-semibold hover:opacity-90 cursor-pointer">
              {loading ? '查询中...' : '立即查询订单与车辆定位'}
            </button>
          </form>
        </div>

        {searched && orders.length === 0 && (
          <div className="bg-white rounded-2xl p-10 text-center border border-[#E5E0D6] text-sm text-[#475569]">
            未查到相关订单记录，请核对手机号或订单号是否正确。
          </div>
        )}

        <div className="space-y-6">
          {orders.map((o) => (
            <div key={o.orderNo} className="bg-white rounded-2xl border border-[#E5E0D6] overflow-hidden shadow-sm">
              <div className="px-6 py-4 bg-[#F6F5F2] border-b border-[#E5E0D6] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono font-bold text-base">订单号：{o.orderNo}</span>
                  <span className="px-3 py-0.5 rounded-full bg-[#9E784B] text-white text-xs font-semibold">{o.productionNode}</span>
                </div>
                <span className="text-xs text-[#475569]">下单时间：{o.createdAt}</span>
              </div>

              <div className="p-6 space-y-6">
                {/* 商品与金额信息 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-5 border-b border-[#EFECE7]">
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#64748B]">定制商品明细</div>
                    {(o.items || []).map((it: any, idx: number) => (
                      <div key={idx}>
                        <div className="font-bold text-base">{it.productTitle} × {it.qty}</div>
                        <div className="text-sm text-[#475569]">{it.specSummary}</div>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1.5 text-sm">
                    <div>收货人：<b>{o.customerName}</b>（{o.userPhone}）</div>
                    <div>收货地址：{o.shippingAddress}</div>
                    <div>订单总额：<b>¥{o.totalAmount?.toLocaleString()}</b> · 本次应付：<b className="text-[#9E784B]">¥{o.payableAmount?.toLocaleString()}</b></div>
                  </div>
                </div>

                {/* 企业自配送专车实时定位卡片 或 第三方物流卡片 */}
                {o.logistics?.deliveryType === 'self_delivery' && o.vehicle ? (
                  <div className="p-5 rounded-2xl bg-[#181818] text-white space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse" />
                        <span className="font-bold text-base">Aikstar 自配送防震专车 · 实时定位追踪</span>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-[#9E784B] text-xs font-semibold">{o.logistics.estimatedArrival || '配送途中'}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-white/10 rounded-xl p-4">
                      <div>
                        <div className="text-xs text-white/70">承运司机与联系电话</div>
                        <div className="font-bold mt-0.5">{o.vehicle.driverName} · {o.vehicle.driverPhone}</div>
                      </div>
                      <div>
                        <div className="text-xs text-white/70">车牌号与车型</div>
                        <div className="font-bold mt-0.5">{o.vehicle.plateNumber}</div>
                        <div className="text-xs text-white/75">{o.vehicle.vehicleType}</div>
                      </div>
                      <div>
                        <div className="text-xs text-white/70">实时 GPS 坐标 / 车速</div>
                        <div className="font-mono font-bold mt-0.5">{o.vehicle.lat.toFixed(4)}, {o.vehicle.lng.toFixed(4)}</div>
                        <div className="text-xs text-green-300">实时车速 {o.vehicle.speedKmh} km/h · 更新 {o.vehicle.updatedAt}</div>
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white/10 text-sm flex flex-wrap items-center justify-between gap-2">
                      <span>📍 当前位置：<b>{o.vehicle.currentLocation}</b></span>
                      <a
                        href={`https://uri.amap.com/marker?position=${o.vehicle.lng},${o.vehicle.lat}&name=${encodeURIComponent(`Aikstar配送专车 ${o.vehicle.plateNumber}`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-1.5 rounded-full bg-white text-[#111111] text-xs font-bold"
                      >
                        在高德地图查看车辆实时位置 →
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-[#F6F5F2] border border-[#E5E0D6] text-sm flex flex-wrap justify-between gap-2">
                    <div>物流方式：<b>{o.logistics?.carrierName || '第三方大件物流'}</b> · 运单号：<b className="font-mono">{o.logistics?.trackingNo || '待揽收'}</b></div>
                    <div className="text-[#9E784B] font-semibold">{o.logistics?.estimatedArrival || '安排发货中'}</div>
                  </div>
                )}

                {/* 物流与发货轨迹时间轴 */}
                <div className="space-y-3">
                  <div className="text-sm font-bold text-[#111111]">发货与物流轨迹</div>
                  <div className="space-y-2.5 pl-4 border-l-2 border-[#9E784B]">
                    {(o.logistics?.tracks || []).map((t: any, idx: number) => (
                      <div key={idx} className="text-sm">
                        <div className="text-xs font-mono text-[#64748B]">{t.time}</div>
                        <div className="font-medium text-[#111111]">{t.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
