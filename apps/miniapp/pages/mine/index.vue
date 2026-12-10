<template>
  <view class="mine-page">
    <view class="header">
      <text class="name">Aikstar 尊享会员</text>
      <text class="sub">极简家具全渠道高定服务中心 · v1.0.0</text>
    </view>
    <view class="menu">
      <view class="item">我的高定方案与量尺进度</view>
      <view class="item">离线高清画册缓存（门店导购模式）</view>
      <view class="item">国家家具环保标准（ENF / GB 18584-2024）</view>
      <view class="item">《用户服务协议》与《隐私保护政策》</view>
    </view>
  </view>
</template>

<style scoped>
.mine-page { background: #F6F5F2; min-height: 100vh; padding: 28rpx; display: flex; flex-direction: column; gap: 24rpx; }
.header { background: #181818; color: #FFF; border-radius: 24rpx; padding: 36rpx; display: flex; flex-direction: column; gap: 8rpx; }
.name { font-size: 36rpx; font-weight: 600; }
.sub { font-size: 22rpx; opacity: 0.7; }
.menu { background: #FFF; border-radius: 24rpx; overflow: hidden; }
.item { padding: 30rpx; border-bottom: 1px solid #F2EFE9; font-size: 28rpx; color: #181818; }
</style>
