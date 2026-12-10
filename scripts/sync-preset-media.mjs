#!/usr/bin/env node
/**
 * 预设极简家具真实高清图片一键本地化 / 华为云 OBS 同步脚本
 * 用法：node scripts/sync-preset-media.mjs
 * 将全部预设极简家具真实摄影图下载到 ./deploy/media/presets/，可直接上传华为云 OBS 或由 Nginx 静态托管
 */
import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';

const OUT_DIR = path.resolve('deploy/media/presets');
fs.mkdirSync(OUT_DIR, { recursive: true });

const PHOTO_MAP = {
  'living-hero.jpg': 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1600&q=85',
  'sofa-italian-1.jpg': 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85',
  'sofa-cloud-1.jpg': 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1200&q=85',
  'sofa-curved.jpg': 'https://images.unsplash.com/photo-1631679706909-1844bbd07221?auto=format&fit=crop&w=1200&q=85',
  'wardrobe-1.jpg': 'https://images.unsplash.com/photo-1558997519-83ea9252edf8?auto=format&fit=crop&w=1200&q=85',
  'wardrobe-2.jpg': 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=85',
  'dining-1.jpg': 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1200&q=85',
  'bedroom-2.jpg': 'https://images.unsplash.com/photo-1617325247661-675ab4b64ae2?auto=format&fit=crop&w=1200&q=85',
  'study-1.jpg': 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1200&q=85',
  'kitchen-island.jpg': 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
  'exhibition-digital.jpg': 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1400&q=85',
  'exhibition-ciff.jpg': 'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1400&q=85'
};

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https
      .get(url, (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return download(res.headers.location, dest).then(resolve).catch(reject);
        }
        res.pipe(file);
        file.on('finish', () => file.close(() => resolve(true)));
      })
      .on('error', reject);
  });
}

(async () => {
  console.log('开始同步 Aikstar 极简家具真实高清摄影实拍图...');
  for (const [name, url] of Object.entries(PHOTO_MAP)) {
    const dest = path.join(OUT_DIR, name);
    try {
      await download(url, dest);
      console.log(`✓ 已下载: ${name}`);
    } catch (e) {
      console.error(`✗ 下载失败 ${name}:`, e.message);
    }
  }
  console.log(`全部完成！目录：${OUT_DIR}，可使用华为云 obsutil 一键同步至 OBS Bucket。`);
})();
