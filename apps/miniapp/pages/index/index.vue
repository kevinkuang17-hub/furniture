<template>
  <view class="page">
    <view class="hero">
      <text class="tag">2026 意式极简 · 整家定制</text>
      <text class="title">少即是多 · 极简全屋高定</text>
      <text class="sub">0元预约免费量尺 · 72h出3D效果图 · ENF级环保</text>
      <button class="cta" @tap="goCustom">进入高端定制选配</button>
    </view>

    <view class="grid">
      <view v-for="p in products" :key="p.id" class="card">
        <image :src="p.coverImage" mode="aspectFill" class="cover" />
        <view class="info">
          <text class="p-title">{{ p.title }}</text>
          <text class="p-meta">{{ p.spaceName }} · {{ p.styleName }}</text>
          <view class="row">
            <text class="price">¥{{ p.basePrice }}/{{ p.priceUnit }}起</text>
            <button class="share-btn" open-type="share" @tap.stop="shareProduct(p)">一键分享</button>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { requestApi } from '../../utils/api';

const products = ref<any[]>([]);

onMounted(async () => {
  const res = await requestApi('/api/products');
  products.value = res.items || [];
});

function goCustom() {
  // @ts-ignore
  uni.switchTab({ url: '/pages/custom/index' });
}

async function shareProduct(p: any) {
  const res = await requestApi(`/api/products/${p.slug}/share`, 'POST', { referrerId: 'miniapp_user' });
  // @ts-ignore
  uni.setClipboardData({ data: res.copyText || p.title });
}
</script>

<style scoped>
.page { background: #F6F5F2; min-height: 100vh; padding: 24rpx; }
.hero { background: #181818; color: #FFFFFF; border-radius: 24rpx; padding: 36rpx; margin-bottom: 24rpx; display: flex; flex-direction: column; gap: 12rpx; }
.tag { color: #E2C090; font-size: 22rpx; }
.title { font-size: 40rpx; font-weight: 600; }
.sub { font-size: 24rpx; opacity: 0.78; }
.cta { margin-top: 12rpx; background: #B8956A; color: #FFF; border-radius: 999rpx; font-size: 26rpx; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20rpx; }
.card { background: #FFF; border-radius: 20rpx; overflow: hidden; }
.cover { width: 100%; height: 260rpx; }
.info { padding: 18rpx; display: flex; flex-direction: column; gap: 8rpx; }
.p-title { font-size: 26rpx; font-weight: 600; color: #181818; }
.p-meta { font-size: 22rpx; color: #888; }
.row { display: flex; align-items: center; justify-content: space-between; margin-top: 6rpx; }
.price { font-size: 26rpx; font-weight: 600; color: #181818; }
.share-btn { font-size: 20rpx; padding: 4rpx 16rpx; border-radius: 999rpx; background: #F6F5F2; color: #181818; margin: 0; }
</style>
