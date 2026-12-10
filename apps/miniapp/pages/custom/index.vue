<template>
  <view class="custom-page">
    <view class="card">
      <text class="h1">Aikstar 高端整家定制选配</text>
      <text class="desc">支持后台一键切换：纯展示预约模式 / 微信·支付宝·第三方聚合在线收款模式</text>
      <input v-model="customerName" placeholder="您的称呼" class="ipt" />
      <input v-model="phone" placeholder="11位手机号" class="ipt" />
      <input v-model="city" placeholder="所在城市与房屋面积" class="ipt" />
      <button v-if="paymentEnabled" class="btn-dark" @tap="submitOrder">在线下单（预付 30% 高定定金）</button>
      <button v-else class="btn-dark" @tap="submitMeasure">0 元预约免费上门量尺与 3D 方案</button>
      <text v-if="tip" class="tip">{{ tip }}</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { requestApi } from '../../utils/api';

const paymentEnabled = ref(false);
const customerName = ref('');
const phone = ref('');
const city = ref('');
const tip = ref('');

onMounted(async () => {
  const b = await requestApi('/api/bootstrap');
  paymentEnabled.value = Boolean(b?.paymentSwitch?.enableOnlinePayment && b?.paymentSwitch?.enableMiniappPayment);
});

async function submitMeasure() {
  const res = await requestApi('/api/leads', 'POST', {
    leadType: 'measure',
    customerName: customerName.value,
    phone: phone.value,
    city: city.value,
    sourceChannel: 'miniapp'
  });
  tip.value = res.message || '预约成功';
}

async function submitOrder() {
  const res = await requestApi('/api/orders', 'POST', {
    customerName: customerName.value,
    userPhone: phone.value,
    shippingAddress: city.value,
    channelSource: 'miniapp',
    orderMode: 'custom_deposit',
    totalAmount: 19800,
    payChannel: 'wechat',
    items: [{ productTitle: '极简整家定制套餐', specSummary: 'ENF多层实木 · 奶油白', unitPrice: 19800, qty: 1 }]
  });
  tip.value = `订单 ${res.order?.orderNo} 创建成功，需付定金 ¥${res.order?.payableAmount}`;
}
</script>

<style scoped>
.custom-page { background: #F6F5F2; min-height: 100vh; padding: 28rpx; }
.card { background: #FFF; border-radius: 24rpx; padding: 32rpx; display: flex; flex-direction: column; gap: 20rpx; }
.h1 { font-size: 34rpx; font-weight: 600; color: #181818; }
.desc { font-size: 24rpx; color: #777; }
.ipt { border: 1px solid #E5E1D8; border-radius: 16rpx; padding: 20rpx; font-size: 26rpx; }
.btn-dark { background: #181818; color: #FFF; border-radius: 999rpx; font-size: 28rpx; }
.tip { font-size: 24rpx; color: #B8956A; }
</style>
