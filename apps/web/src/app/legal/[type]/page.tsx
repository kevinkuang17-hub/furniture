'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

export default function LegalPage() {
  const params = useParams();
  const type = String(params?.type || 'user_agreement');
  const [doc, setDoc] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/legal/${type}`).then((r) => r.json()).then(setDoc).catch(() => {});
  }, [type]);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#181818]">
      <header className="bg-white border-b border-[#E8E6E1] px-6 h-16 flex items-center justify-between">
        <Link href="/" className="text-sm font-semibold tracking-widest">← 返回 AIKSTAR 极简家具</Link>
        <div className="flex gap-4 text-xs">
          <Link href="/legal/user_agreement" className="hover:underline">用户协议</Link>
          <Link href="/legal/privacy_policy" className="hover:underline">隐私政策</Link>
          <Link href="/legal/custom_service_terms" className="hover:underline">定制与国标协议</Link>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-6 py-12">
        <div className="bg-white rounded-2xl p-8 border border-[#E8E4DC] space-y-4">
          <h1 className="text-2xl font-semibold">{doc?.title || '加载合规协议中...'}</h1>
          <div className="text-xs text-[#888]">版本：{doc?.version} · 生效日期：{doc?.effectiveDate}</div>
          <div className="text-sm text-[#444] leading-8 whitespace-pre-wrap pt-4 border-t border-[#F0ECE6]">
            {doc?.content}
          </div>
        </div>
      </main>
    </div>
  );
}
