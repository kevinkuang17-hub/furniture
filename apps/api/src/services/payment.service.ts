/**
 * 可开关交易、多通道收款（微信/支付宝/第三方聚合/企业对公）与订单物流/自配送司机追踪服务
 */

export type PayChannelCode = 'wechat' | 'alipay' | 'third_party' | 'corporate_bank' | 'offline';
export type TradeMode = 'showcase_only' | 'online_all' | 'corporate_transfer' | 'hybrid';

export interface PaymentConfig {
  tradeMode: TradeMode;
  enableOnlinePayment: boolean;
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
  thirdPartyConfig: {
    providerName: string;
    merchantId: string;
    appId: string;
    apiSecret: string;
    notifyUrl: string;
  };
  corporateBank: {
    enabled: boolean;
    accountName: string;
    bankName: string;
    branchName: string;
    accountNumber: string;
    cnapsCode: string;
    financePhone: string;
    transferNote: string;
  };
}

export interface DriverVehicle {
  id: number;
  driverName: string;
  driverPhone: string;
  plateNumber: string;
  vehicleType: string;
  status: 'idle' | 'delivering' | 'maintenance';
  currentLocation: string;
  lat: number;
  lng: number;
  speedKmh: number;
  updatedAt: string;
}

export interface OrderLogistics {
  deliveryType: 'third_party_express' | 'self_delivery';
  shippingStatus: 'pending' | 'packed' | 'in_transit' | 'arrived_installing' | 'signed';
  carrierName?: string;
  trackingNo?: string;
  vehicleId?: number;
  estimatedArrival?: string;
  tracks: { time: string; desc: string }[];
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
  logistics: OrderLogistics;
  createdAt: string;
  paidAt?: string;
}

export const driverVehiclesStore: DriverVehicle[] = [
  {
    id: 1,
    driverName: '张师傅',
    driverPhone: '13825551108',
    plateNumber: '粤X·88A26',
    vehicleType: '4.2米防震厢式货车（配白手套安装2人）',
    status: 'delivering',
    currentLocation: '广州市天河区广园快速路东行（距客户 4.2 公里）',
    lat: 23.1489,
    lng: 113.3468,
    speedKmh: 48,
    updatedAt: '2026-12-10 19:20:00'
  },
  {
    id: 2,
    driverName: '李师傅',
    driverPhone: '13928882209',
    plateNumber: '粤X·66K91',
    vehicleType: '6.8米全屋定制专车（配吊装与安装队）',
    status: 'idle',
    currentLocation: '佛山顺德乐从 Aikstar 中心仓 2 号装车台',
    lat: 22.9765,
    lng: 113.0952,
    speedKmh: 0,
    updatedAt: '2026-12-10 19:15:00'
  }
];

export const ordersStore: OrderRecord[] = [
  {
    orderNo: 'AK202612100001',
    customerName: '陈先生',
    userPhone: '13800138001',
    shippingAddress: '广州市天河区珠江新城华明路 18 号 2 栋 1602',
    channelSource: 'miniapp',
    orderMode: 'custom_deposit',
    totalAmount: 19800,
    payableAmount: 5940,
    payChannel: 'wechat',
    items: [{ productTitle: '「轻享极简」两室两厅 16 件套整家套餐', specSummary: '奶油白 · ENF多层实木 · 百隆五金', unitPrice: 19800, qty: 1 }],
    status: 'shipping',
    productionNode: '专车防震配送中',
    logistics: {
      deliveryType: 'self_delivery',
      shippingStatus: 'in_transit',
      vehicleId: 1,
      estimatedArrival: '今日 20:30 前送达并上门安装',
      tracks: [
        { time: '2026-12-10 18:10:00', desc: '专车（粤X·88A26 张师傅）已从佛山顺德乐从中心仓装车发车' },
        { time: '2026-12-10 19:05:00', desc: '车辆已进入广州市天河区，预计 40 分钟后抵达楼下' }
      ]
    },
    createdAt: '2026-12-09 14:20:00',
    paidAt: '2026-12-09 14:22:18'
  },
  {
    orderNo: 'AK202612100002',
    customerName: '林女士',
    userPhone: '13928886612',
    shippingAddress: '深圳市南山区华润城润府三期 5 栋 2101',
    channelSource: 'web',
    orderMode: 'full_payment',
    totalAmount: 12800,
    payableAmount: 12800,
    payChannel: 'corporate_bank',
    items: [{ productTitle: '米兰建筑感弧形极简异形沙发', specSummary: '3.8m 大横厅 · 意大利头层纳帕牛皮 · 大象灰', unitPrice: 12800, qty: 1 }],
    status: 'in_production',
    productionNode: '工厂试装质检完成',
    logistics: {
      deliveryType: 'third_party_express',
      shippingStatus: 'packed',
      carrierName: '德邦大件物流',
      trackingNo: 'DPK2026121099881',
      estimatedArrival: '预计 2 日内送货入户',
      tracks: [
        { time: '2026-12-10 16:00:00', desc: '已完成防震木架打包，交付德邦大件物流揽收' }
      ]
    },
    createdAt: '2026-12-08 11:05:00',
    paidAt: '2026-12-08 15:30:00'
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
  const isAllowed = config.tradeMode !== 'showcase_only' || config.enableOnlinePayment;
  const orderNo = 'AK' + Date.now().toString().slice(-10) + Math.floor(10 + Math.random() * 89);
  const payableAmount =
    input.orderMode === 'custom_deposit'
      ? Math.round(input.totalAmount * config.defaultDepositRate)
      : input.totalAmount;

  const now = new Date(Date.now() + 8 * 3600 * 1000).toISOString().replace('T', ' ').slice(0, 19);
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
    logistics: {
      deliveryType: 'self_delivery',
      shippingStatus: 'pending',
      tracks: [{ time: now, desc: '订单已创建，等待排产与发货安排' }]
    },
    createdAt: now
  };

  ordersStore.unshift(order);

  return {
    order,
    paymentEnabled: isAllowed,
    corporateBank: input.payChannel === 'corporate_bank' ? config.corporateBank : null,
    paymentParams: isAllowed
      ? {
          channel: input.payChannel,
          orderNo,
          amount: payableAmount,
          payUrl: `https://pay-gateway.placeholder/${input.payChannel}?orderNo=${orderNo}&amount=${payableAmount}`,
          tip: input.payChannel === 'corporate_bank'
            ? '请按下方企业对公账户信息完成汇款并备注订单号'
            : '已按后台收款配置生成支付参数'
        }
      : null
  };
}
