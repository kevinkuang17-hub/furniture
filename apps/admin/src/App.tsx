import React, { useEffect, useState } from 'react';

type Tab = 'bi' | 'leads' | 'distribution' | 'payment_sms' | 'domain_brand';

export default function App() {
  const [tab, setTab] = useState<Tab>('bi');
  const [data, setData] = useState<any>(null);
  const [saveTip, setSaveTip] = useState('');

  // 可编辑配置状态
  const [domainCfg, setDomainCfg] = useState<any>({});
  const [brandCfg, setBrandCfg] = useState<any>({});
  const [payCfg, setPayCfg] = useState<any>({ enableOnlinePayment: false, channels: [] });
  const [smsCfg, setSmsCfg] = useState<any>({ activeProvider: 'huawei', signature: 'Aikstar极简家具' });

  async function loadDashboard() {
    const res = await fetch('/api/admin/dashboard');
    const json = await res.json();
    setData(json);
    setDomainCfg(json.settings?.domainConfig || {});
    setBrandCfg(json.settings?.brandInfo || {});
    setPayCfg(json.settings?.paymentConfig || { enableOnlinePayment: false, channels: [] });
    setSmsCfg(json.settings?.smsConfig || {});
  }

  useEffect(() => {
    loadDashboard().catch(() => {});
  }, []);

  async function saveSettings(partial: any) {
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(partial)
    });
    const json = await res.json();
    setSaveTip(json.message || '保存成功');
    setTimeout(() => setSaveTip(''), 3500);
    loadDashboard();
  }

  return (
    <div className="min-h-screen flex bg-[#F6F5F2] text-[#181818]">
      {/* 左侧导航 */}
      <aside className="w-60 bg-[#181818] text-white flex flex-col p-5 shrink-0">
        <div className="pb-6 border-b border-white/10">
          <div className="text-base font-semibold tracking-[0.2em]">AIKSTAR ADMIN</div>
          <div className="text-xs text-white/60 mt-1">极简家具全渠道管理中台</div>
        </div>
        <nav className="mt-6 space-y-1.5 text-xs flex-1">
          {[
            { id: 'bi', label: 'BI 数据驾驶舱与漏斗' },
            { id: 'leads', label: '量尺 CRM 线索与订单' },
            { id: 'distribution', label: '全端应用与分发下载中心' },
            { id: 'payment_sms', label: '收款开关与企业短信配置' },
            { id: 'domain_brand', label: '动态域名与品牌合规设置' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as Tab)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl transition ${
                tab === item.id ? 'bg-[#B8956A] text-white font-semibold' : 'text-white/75 hover:bg-white/10'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="pt-4 border-t border-white/10 text-[11px] text-white/50">
          <div>当前域名：{domainCfg.primaryDomain || 'aikstar.cn'}</div>
          <div>交易模式：{payCfg.enableOnlinePayment ? '在线收款已开启' : '纯展示/预约留资'}</div>
        </div>
      </aside>

      {/* 右侧主内容 */}
      <main className="flex-1 p-6 lg:p-8 overflow-y-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">Aikstar 极简家具 · 数字化运营中台</h1>
            <p className="text-xs text-[#666] mt-0.5">一套后台统一管理品牌官网、H5、微信小程序、微信公众号与 iOS/Android App</p>
          </div>
          {saveTip && <span className="px-3.5 py-1.5 rounded-full bg-[#181818] text-white text-xs">{saveTip}</span>}
        </div>

        {/* 1. BI 数据驾驶舱 */}
        {tab === 'bi' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
              {[
                { label: '预设极简商品', val: data?.kpis?.totalProducts ?? 24 },
                { label: '全端总浏览', val: (data?.kpis?.totalViews ?? 0).toLocaleString() },
                { label: '一键分享裂变', val: (data?.kpis?.totalShares ?? 0).toLocaleString() },
                { label: '量尺/高定线索', val: data?.kpis?.totalLeads ?? 0 },
                { label: '在线订单数', val: data?.kpis?.totalOrders ?? 0 },
                { label: '全端分发下载', val: (data?.kpis?.totalDownloads ?? 0).toLocaleString() }
              ].map((k, idx) => (
                <div key={idx} className="bg-white rounded-2xl p-4 border border-[#E8E4DC]">
                  <div className="text-xs text-[#777]">{k.label}</div>
                  <div className="text-2xl font-semibold mt-1">{k.val}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-6 border border-[#E8E4DC] space-y-4">
                <h2 className="text-sm font-semibold">全链路转化漏斗（对标大厂 BI 标准）</h2>
                <div className="space-y-3">
                  {(data?.funnel || []).map((f: any, idx: number) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span>{f.stage}</span>
                        <span className="font-semibold">{f.count.toLocaleString()}</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#F2EFE9] overflow-hidden">
                        <div className="h-full bg-[#B8956A]" style={{ width: `${Math.max(8, 100 - idx * 16)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-[#E8E4DC] space-y-3">
                <h2 className="text-sm font-semibold">RBAC 安全与敏感操作审计日志</h2>
                <div className="space-y-2 text-xs">
                  {(data?.auditLogs || []).map((log: any) => (
                    <div key={log.id} className="p-2.5 rounded-xl bg-[#FAF9F6] flex justify-between gap-2">
                      <div>
                        <span className="font-semibold">{log.operator}</span> ({log.role}) · {log.action}
                        <div className="text-[#777] mt-0.5">{log.target}</div>
                      </div>
                      <span className="text-[#999] shrink-0">{log.createdAt}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. CRM 线索与订单（手机号自动脱敏） */}
        {tab === 'leads' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-[#E8E4DC] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">量尺预约 / 材质小样 / 招商线索 CRM（手机号自动脱敏防泄露）</h2>
                <span className="text-xs text-[#B8956A]">RBAC 脱敏保护已启用</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-[#EFECE7] text-[#777]">
                    <tr>
                      <th className="py-2">线索单号</th>
                      <th className="py-2">类型</th>
                      <th className="py-2">客户</th>
                      <th className="py-2">手机号(脱敏)</th>
                      <th className="py-2">城市/面积</th>
                      <th className="py-2">分配设计师</th>
                      <th className="py-2">状态</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F1EB]">
                    {(data?.leads || []).map((l: any) => (
                      <tr key={l.id}>
                        <td className="py-2.5 font-mono">{l.leadNo}</td>
                        <td className="py-2.5">{l.leadType}</td>
                        <td className="py-2.5 font-medium">{l.customerName}</td>
                        <td className="py-2.5 font-mono">{l.phone}</td>
                        <td className="py-2.5">{l.city} {l.areaSqm}</td>
                        <td className="py-2.5">{l.assignedDesigner}</td>
                        <td className="py-2.5"><span className="px-2 py-0.5 rounded bg-[#F6F5F2]">{l.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[#E8E4DC] space-y-4">
              <h2 className="text-sm font-semibold">小程序 / H5 在线订单与生产透明追踪</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-[#EFECE7] text-[#777]">
                    <tr>
                      <th className="py-2">订单号</th>
                      <th className="py-2">来源端</th>
                      <th className="py-2">客户(脱敏)</th>
                      <th className="py-2">总价 / 应付</th>
                      <th className="py-2">收款渠道</th>
                      <th className="py-2">工厂交付节点</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F1EB]">
                    {(data?.orders || []).map((o: any) => (
                      <tr key={o.orderNo}>
                        <td className="py-2.5 font-mono">{o.orderNo}</td>
                        <td className="py-2.5">{o.channelSource}</td>
                        <td className="py-2.5">{o.customerName} ({o.userPhone})</td>
                        <td className="py-2.5">¥{o.totalAmount.toLocaleString()} / <b>¥{o.payableAmount.toLocaleString()}</b></td>
                        <td className="py-2.5">{o.payChannel}</td>
                        <td className="py-2.5 text-[#B8956A]">{o.productionNode}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 3. 全端应用与分发下载中心（后台直接下载 App/小程序/H5/公众号） */}
        {tab === 'distribution' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {(data?.distributions || []).map((d: any) => (
              <div key={d.platform} className="bg-white rounded-2xl p-5 border border-[#E8E4DC] flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{d.name}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs bg-[#F6F5F2] text-[#B8956A]">v{d.version}</span>
                  </div>
                  <p className="text-xs text-[#666] leading-relaxed">{d.releaseNotes}</p>
                  <div className="text-xs text-[#888]">包名：{d.fileName}（{d.size}）· 已下载 {d.downloadCount} 次</div>
                </div>
                <a
                  href={`/api/distributions/${d.platform}/download`}
                  className="block text-center py-2.5 rounded-full bg-[#181818] text-white text-xs font-medium hover:opacity-90"
                >
                  后台一键下载分发包 / 配置文件
                </a>
              </div>
            ))}
          </div>
        )}

        {/* 4. 收款开关与企业短信配置 */}
        {tab === 'payment_sms' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-[#E8E4DC] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">交易模式与多通道收款总开关</h2>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(payCfg.enableOnlinePayment)}
                    onChange={(e) => setPayCfg({ ...payCfg, enableOnlinePayment: e.target.checked })}
                  />
                  <span>{payCfg.enableOnlinePayment ? '已开启在线收款' : '当前为纯展示模式'}</span>
                </label>
              </div>
              <p className="text-xs text-[#666]">关闭时，全端（小程序/H5/官网）自动隐藏支付结算，转为「高端定制选配 + 预约量尺留资」展示模式；开启后立即支持在线下单收款。</p>
              <div className="space-y-2">
                {(payCfg.channels || []).map((ch: any, idx: number) => (
                  <div key={ch.code} className="p-3 rounded-xl bg-[#FAF9F6] flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold">{ch.name}</div>
                      <div className="text-[#777]">{ch.providerNote}</div>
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
              <button onClick={() => saveSettings({ paymentConfig: payCfg })} className="px-5 py-2.5 rounded-full bg-[#181818] text-white text-xs font-medium">
                保存交易与收款配置
              </button>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[#E8E4DC] space-y-4">
              <h2 className="text-sm font-semibold">华为云 / 第三方企业短信验证配置</h2>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[#666] mb-1">主用短信通道</label>
                  <select value={smsCfg.activeProvider} onChange={(e) => setSmsCfg({ ...smsCfg, activeProvider: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]">
                    <option value="huawei">华为云短信服务 MSG SMS（主推）</option>
                    <option value="aliyun">阿里云短信</option>
                    <option value="tencent">腾讯云短信</option>
                    <option value="third_party">第三方企业短信通道（创蓝/梦网/自定义HTTP）</option>
                    <option value="mock">本地测试模式（免扣费）</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#666] mb-1">企业短信签名</label>
                  <input value={smsCfg.signature || ''} onChange={(e) => setSmsCfg({ ...smsCfg, signature: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]" />
                </div>
                <div>
                  <label className="block text-[#666] mb-1">防刷冷却间隔（秒）</label>
                  <input type="number" value={smsCfg.cooldownSeconds || 60} onChange={(e) => setSmsCfg({ ...smsCfg, cooldownSeconds: Number(e.target.value) })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]" />
                </div>
              </div>
              <button onClick={() => saveSettings({ smsConfig: smsCfg })} className="px-5 py-2.5 rounded-full bg-[#181818] text-white text-xs font-medium">
                保存短信与风控配置
              </button>
            </div>
          </div>
        )}

        {/* 5. 动态域名与品牌合规设置 */}
        {tab === 'domain_brand' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-[#E8E4DC] space-y-4">
              <h2 className="text-sm font-semibold">动态域名配置（默认 aikstar.cn，支持随时更改）</h2>
              <div className="space-y-3 text-xs">
                {['primaryDomain', 'wwwDomain', 'apiDomain', 'adminDomain', 'mediaDomain'].map((k) => (
                  <div key={k}>
                    <label className="block text-[#666] mb-1 font-mono">{k}</label>
                    <input value={domainCfg[k] || ''} onChange={(e) => setDomainCfg({ ...domainCfg, [k]: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD] font-mono" />
                  </div>
                ))}
              </div>
              <button onClick={() => saveSettings({ domainConfig: domainCfg })} className="px-5 py-2.5 rounded-full bg-[#181818] text-white text-xs font-medium">
                保存并实时更新全站域名
              </button>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[#E8E4DC] space-y-4">
              <h2 className="text-sm font-semibold">品牌信息、版权、备案号与版本号</h2>
              <div className="space-y-3 text-xs">
                {[
                  { key: 'brandName', label: '品牌名称' },
                  { key: 'copyright', label: '版权声明' },
                  { key: 'icpNumber', label: 'ICP 备案号' },
                  { key: 'policeRecord', label: '公安网备号' },
                  { key: 'version', label: '全端展示版本号' },
                  { key: 'hotline', label: '全国服务热线' }
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block text-[#666] mb-1">{f.label}</label>
                    <input value={brandCfg[f.key] || ''} onChange={(e) => setBrandCfg({ ...brandCfg, [f.key]: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#DDD]" />
                  </div>
                ))}
              </div>
              <button onClick={() => saveSettings({ brandInfo: brandCfg })} className="px-5 py-2.5 rounded-full bg-[#181818] text-white text-xs font-medium">
                保存品牌与合规信息
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
