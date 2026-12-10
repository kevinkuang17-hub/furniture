'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

export default function DownloadCenterPage() {
  const [data, setData] = useState<any>(null);
  const [origin, setOrigin] = useState('https://www.aikstar.cn');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
    fetch('/api/bootstrap').then((r) => r.json()).then(setData).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#111111]">
      <header className="bg-white border-b border-[#E5E2DC] px-6 h-16 flex items-center justify-between">
        <Link href="/" className="text-sm font-semibold tracking-widest text-[#111111]">← 返回 AIKSTAR 极简家具</Link>
        <span className="text-sm text-[#4B4B4B]">全端扫码下载中心 · {data?.domainConfig?.primaryDomain || 'aikstar.cn'}</span>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="text-center space-y-2.5">
          <div className="text-xs font-semibold tracking-widest text-[#9E784B] uppercase">Omnichannel Distribution</div>
          <h1 className="text-3xl font-semibold text-[#111111]">扫码下载 Aikstar 极简家具全端应用</h1>
          <p className="text-sm text-[#4B4B4B]">支持手机直接扫码下载 Android / iOS App、打开微信小程序与 H5 移动端，或关注官方服务号</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(data?.distributions || []).map((item: any) => {
            const targetUrl = `${origin}${item.downloadUrl}`;
            const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(targetUrl)}`;
            return (
              <div key={item.platform} className="bg-white rounded-2xl p-6 border border-[#E2DDD4] shadow-sm flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-semibold text-[#111111]">{item.name}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F6F5F2] text-[#9E784B]">v{item.version}</span>
                  </div>

                  {/* 清晰可扫描二维码 */}
                  <div className="py-4 rounded-xl bg-[#FAF9F6] border border-[#EAE5DC] flex flex-col items-center justify-center gap-2">
                    <img
                      src={qrImg}
                      alt={`${item.name} 下载二维码`}
                      className="w-40 h-40 rounded-lg bg-white p-1.5 border border-[#E5E2DC]"
                    />
                    <span className="text-xs font-medium text-[#4B4B4B]">微信 / 手机相机扫码立即获取</span>
                  </div>

                  <p className="text-sm text-[#4B4B4B] leading-relaxed">{item.releaseNotes}</p>
                  <div className="text-xs text-[#666666]">文件：{item.fileName} · 累计获取 {item.downloadCount} 次</div>
                </div>

                <a
                  href={item.downloadUrl}
                  className="block text-center py-3 rounded-full bg-[#111111] text-white text-sm font-medium hover:opacity-90"
                >
                  直接下载安装包 / 配置文件
                </a>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
