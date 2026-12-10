'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

export default function DownloadCenterPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetch('/api/bootstrap').then((r) => r.json()).then(setData).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#181818]">
      <header className="bg-white border-b border-[#E8E6E1] px-6 h-16 flex items-center justify-between">
        <Link href="/" className="text-sm font-semibold tracking-widest">← 返回 AIKSTAR 极简家具</Link>
        <span className="text-xs text-[#777]">全端聚合下载页 · {data?.domainConfig?.primaryDomain || 'aikstar.cn'}</span>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="text-center space-y-2">
          <div className="text-xs tracking-widest text-[#B8956A] uppercase">Omnichannel Distribution</div>
          <h1 className="text-3xl font-semibold">下载 Aikstar 极简家具全端应用</h1>
          <p className="text-xs text-[#666]">同步管理后台「全端分发下载中心」，支持 Android / iOS App、微信小程序、H5 与微信公众号一键获取</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {(data?.distributions || []).map((item: any) => (
            <div key={item.platform} className="bg-white rounded-2xl p-6 border border-[#E8E4DC] flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{item.name}</span>
                  <span className="px-2 py-0.5 rounded-full text-xs bg-[#F6F5F2] text-[#B8956A]">v{item.version}</span>
                </div>
                <p className="text-xs text-[#666] leading-relaxed">{item.releaseNotes}</p>
                <div className="text-xs text-[#999]">文件：{item.fileName} · 累计获取 {item.downloadCount} 次</div>
              </div>
              <a
                href={item.downloadUrl}
                className="block text-center py-2.5 rounded-full bg-[#181818] text-white text-xs font-medium hover:opacity-90"
              >
                立即下载 / 获取分发包
              </a>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
