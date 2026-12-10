<template>
  <view class="mine-page">
    <!-- 未登录：手机密码/验证码一键登录 -->
    <view v-if="!token" class="login-card">
      <text class="h1">Aikstar 极简家具会员登录</text>
      <text class="desc">与网页版账号互通，登录后实时查看您的定制订单与专车定位</text>
      <input v-model="phone" placeholder="请输入 11 位手机号" class="ipt" />
      <input v-model="password" password placeholder="请输入密码（默认体验 123456）" class="ipt" />
      <button class="btn-dark" @tap="doLogin">登录 / 查看我的订单</button>
      <text v-if="msg" class="tip">{{ msg }}</text>
    </view>

    <!-- 已登录：大厂级会员与订单中心 -->
    <view v-else class="content">
      <view class="header">
        <view class="row-between">
          <view>
            <text class="name">{{ user?.name || 'Aikstar 尊享会员' }}</text>
            <text class="sub">{{ user?.phone }} · {{ user?.level }}</text>
          </view>
          <text class="logout" @tap="doLogout">退出</text>
        </view>
      </view>

      <view class="section">
        <text class="sec-title">我的订单与实时物流（{{ orders.length }} 笔）</text>
        <view v-for="o in orders" :key="o.orderNo" class="order-card">
          <view class="row-between">
            <text class="ono">{{ o.orderNo }}</text>
            <text class="badge">{{ o.productionNode }}</text>
          </view>
          <text class="otitle">{{ o.items?.[0]?.productTitle }}</text>
          <text class="oprice">应付：¥{{ o.payableAmount }} / 总额 ¥{{ o.totalAmount }}</text>
          <view v-if="o.vehicle" class="gps-box">
            <text class="gps-txt">🚚 专车 {{ o.vehicle.plateNumber }} · {{ o.vehicle.driverName }}({{ o.vehicle.driverPhone }})</text>
            <text class="gps-loc">📍 {{ o.vehicle.currentLocation }}</text>
          </view>
        </view>
      </view>

      <view class="menu">
        <view class="item">我的高定方案与量尺进度（{{ leads.length }} 条）</view>
        <view class="item">离线高清画册缓存（门店导购模式）</view>
        <view class="item">国家家具环保标准（ENF / GB 18584-2024）</view>
        <view class="item">《用户服务协议》与《隐私保护政策》</view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { requestApi, API_BASE } from '../../utils/api';

const token = ref('');
const user = ref<any>(null);
const orders = ref<any[]>([]);
const leads = ref<any[]>([]);
const phone = ref('13800138001');
const password = ref('123456');
const msg = ref('');

async function doLogin() {
  msg.value = '';
  const res = await requestApi('/api/auth/login-password', 'POST', { phone: phone.value, password: password.value });
  if (!res?.ok) {
    msg.value = res?.message || '登录失败';
    return;
  }
  token.value = res.token;
  user.value = res.user;
  // 拉取当前会员订单与车辆实时定位
  // @ts-ignore
  uni.request({
    url: `${API_BASE}/api/user/orders`,
    header: { Authorization: `Bearer ${token.value}` },
    success: (r: any) => {
      orders.value = r.data?.orders || [];
      leads.value = r.data?.leads || [];
    }
  });
}

function doLogout() {
  token.value = '';
  user.value = null;
  orders.value = [];
}
</script>

<style scoped>
.mine-page { background: #F6F5F2; min-height: 100vh; padding: 28rpx; }
.login-card { background: #FFF; border-radius: 24rpx; padding: 40rpx 32rpx; display: flex; flex-direction: column; gap: 22rpx; }
.h1 { font-size: 36rpx; font-weight: 700; color: #111; }
.desc { font-size: 26rpx; color: #555; }
.ipt { border: 1px solid #CBD5E1; border-radius: 16rpx; padding: 22rpx; font-size: 28rpx; }
.btn-dark { background: #111; color: #FFF; border-radius: 999rpx; font-size: 28rpx; font-weight: 600; }
.tip { color: #B91C1C; font-size: 24rpx; }
.content { display: flex; flex-direction: column; gap: 24rpx; }
.header { background: #181818; color: #FFF; border-radius: 24rpx; padding: 36rpx; }
.row-between { display: flex; justify-content: space-between; align-items: center; }
.name { font-size: 36rpx; font-weight: 700; display: block; }
.sub { font-size: 24rpx; opacity: 0.78; }
.logout { font-size: 24rpx; padding: 8rpx 20rpx; border: 1px solid rgba(255,255,255,0.4); border-radius: 999rpx; }
.section { display: flex; flex-direction: column; gap: 16rpx; }
.sec-title { font-size: 30rpx; font-weight: 700; color: #111; }
.order-card { background: #FFF; border-radius: 20rpx; padding: 26rpx; display: flex; flex-direction: column; gap: 10rpx; }
.ono { font-size: 24rpx; color: #475569; }
.badge { font-size: 22rpx; background: #9E784B; color: #FFF; padding: 4rpx 16rpx; border-radius: 999rpx; }
.otitle { font-size: 28rpx; font-weight: 700; color: #111; }
.oprice { font-size: 26rpx; color: #9E784B; font-weight: 600; }
.gps-box { background: #181818; color: #FFF; border-radius: 14rpx; padding: 18rpx; display: flex; flex-direction: column; gap: 6rpx; margin-top: 6rpx; }
.gps-txt { font-size: 24rpx; font-weight: 600; }
.gps-loc { font-size: 22rpx; color: #E6C596; }
.menu { background: #FFF; border-radius: 24rpx; overflow: hidden; }
.item { padding: 30rpx; border-bottom: 1px solid #F2EFE9; font-size: 28rpx; color: #111; }
</style>
