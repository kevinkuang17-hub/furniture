import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Aikstar 极简家具 — 意式极简与整家高端定制官网',
  description: 'Aikstar 极简家具，参考林氏木业全渠道整家定制标准与意式极简画廊美学，提供多图多视频展示、高端多样化定制选配、免费预约上门量尺与全国送装一体服务。',
  keywords: 'Aikstar,极简家具,意式极简,全屋定制,整家定制,一门到顶衣柜,云朵沙发,高端定制'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="antialiased selection:bg-[#B8956A] selection:text-white">{children}</body>
    </html>
  );
}
