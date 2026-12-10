/**
 * 可开关交易与多通道收款服务
 * 支持后台一键切换：纯展示/预约模式 <-> 在线下单收款模式（微信支付 / 支付宝 / 第三方聚合收款）
 */

export type PayChannelCode = 'wechat' | 'alipay' | 'third_party' | 'offline';

export interface PaymentConfig {
  enableOnlinePayment: boolean; // 全局总开关：false=纯展示留资模式，true=开启在线收款
  enableMiniappPayment: boolean;
  enableH5Payment: boolean;
  enableAppPayment: boolean;
  defaultDepositRate: number;
  channels: {
    code: PayChannelCode;
    name: string;
    enabled: boolean;
    mchId?: string;
    providerNote?: string;
  }[];
}

export interface OrderRecord {
  orderNo: string;
  customerName: string;
  userPhone: string;
  shippingAddress: string;
  channelSource: 'web' | 'h5' | 'miniapp' | 'app';
  orderMode: 'full_payment' | 'custom_deposit';
  totalAmount: number;
  payableAmount: number;
  payChannel: PayChannelCode;
  items: { productTitle: string; specSummary: string; unitPrice: number; qty: number }[];
  status: 'pending_pay' | 'paid_deposit' | 'in_production' | 'shipping' | 'completed';
  productionNode: string;
  createdAt: string;
  paidAt?: string;
}

export const ordersStore: OrderRecord[] = [
  {
    orderNo: 'AK202612100001',
    customerName: '陈先生',
    userPhone: '13800138001',
    shippingAddress: '广州市天河区珠江新城华明路 18 号',
    channelSource: 'miniapp',
    orderMode: 'custom_deposit',
    totalAmount: 19800,
    payableAmount: 5940,
    payChannel: 'wechat',
    items: [{ productTitle: '「轻享极简」两室两厅 16 件套整家套餐', specSummary: '奶油白 · ENF多层实木', unitPrice: 19800, qty: 1 }],
    status: 'in_production',
    productionNode: '激光封边质检中',
    createdAt: '2026-12-09 14:20:00',
    paidAt: '2026-12-09 14:22:18'
  }
];

export function createOrderPayload(
  input: {
    customerName: string;
    userPhone: string;
    shippingAddress: string;
    channelSource: 'web' | 'h5' | 'miniapp' | 'app';
    orderMode: 'full_payment' | 'custom_deposit';
    totalAmount: number;
    payChannel: PayChannelCode;
    items: { productTitle: string; specSummary: string; unitPrice: number; qty: number }[];
  },
  config: PaymentConfig
) {
  const isAllowed =
    config.enableOnlinePayment &&
    ((input.channelSource === 'miniapp' && config.enableMiniappPayment) ||
      ((input.channelSource === 'h5' || input.channelSource === 'web') && config.enableH5Payment) ||
      (input.channelSource === 'app' && config.enableAppPayment));

  const orderNo = 'AK' + Date.now().toString().slice(-10) + Math.floor(10 + Math.random() * 89);
  const payableAmount =
    input.orderMode === 'custom_deposit'
      ? Math.round(input.totalAmount * config.defaultDepositRate)
      : input.totalAmount;

  const order: OrderRecord = {
    orderNo,
    customerName: input.customerName,
    userPhone: input.userPhone,
    shippingAddress: input.shippingAddress,
    channelSource: input.channelSource,
    orderMode: input.orderMode,
    totalAmount: input.totalAmount,
    payableAmount,
    payChannel: isAllowed ? input.payChannel : 'offline',
    items: input.items,
    status: 'pending_pay',
    productionNode: isAllowed ? '待支付定金/全款' : '展示模式·待顾问确认方案',
    createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19)
  };

  ordersStore.unshift(order);

  return {
    order,
    paymentEnabled: isAllowed,
    paymentParams: isAllowed
      ? {
          channel: input.payChannel,
          orderNo,
          amount: payableAmount,
          // 生产环境由微信V3 / 支付宝 / 第三方聚合网关返回真实 prepay_id 或 payUrl
          payUrl: `https://pay-gateway.placeholder/${input.payChannel}?orderNo=${orderNo}&amount=${payableAmount}`,
          tip: '已按后台收款配置生成支付参数（配置正式商户密钥后拉起真实收银台）'
        }
      : null
  };
}
