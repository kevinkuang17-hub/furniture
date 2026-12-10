<template>
  <view class="video-page">
    <swiper vertical class="swiper" @change="onSwipe">
      <swiper-item v-for="item in videos" :key="item.id" class="slide">
        <video :src="item.videoUrl" :poster="item.posterUrl" autoplay loop muted object-fit="cover" class="player" />
        <view class="overlay">
          <view class="product-dock" @tap="goCustom">
            <image :src="item.product.coverImage" mode="aspectFill" class="thumb" />
            <view class="dock-info">
              <text class="dock-title">{{ item.product.title }}</text>
              <text class="dock-price">¥{{ item.product.basePrice }}/{{ item.product.priceUnit }}起 · 支持高定</text>
            </view>
            <text class="dock-btn">去定制</text>
          </view>
          <text class="v-title">{{ item.title }}</text>
        </view>
      </swiper-item>
    </swiper>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { requestApi } from '../../utils/api';

const videos = ref<any[]>([]);
onMounted(async () => {
  const res = await requestApi('/api/videos');
  videos.value = res.items || [];
});
function onSwipe() {}
function goCustom() {
  // @ts-ignore
  uni.switchTab({ url: '/pages/custom/index' });
}
</script>

<style scoped>
.video-page, .swiper, .slide, .player { width: 100vw; height: 100vh; background: #141414; }
.overlay { position: absolute; left: 24rpx; right: 24rpx; bottom: 48rpx; display: flex; flex-direction: column; gap: 16rpx; }
.product-dock { background: rgba(24,24,24,0.78); border-radius: 20rpx; padding: 16rpx; display: flex; align-items: center; gap: 16rpx; color: #FFF; }
.thumb { width: 84rpx; height: 84rpx; border-radius: 12rpx; }
.dock-info { flex: 1; display: flex; flex-direction: column; }
.dock-title { font-size: 26rpx; font-weight: 600; }
.dock-price { font-size: 22rpx; color: #E7C89E; }
.dock-btn { background: #FFF; color: #181818; padding: 10rpx 24rpx; border-radius: 999rpx; font-size: 22rpx; font-weight: 600; }
.v-title { color: #FFF; font-size: 26rpx; }
</style>
