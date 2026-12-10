/**
 * Aikstar 极简家具 — 24 款全量预设极简家具真实图片库 & 高定/展览/合作伙伴/国标/法务协议
 * 图片说明：均采用精选高清免版权真实极简家具摄影实拍图（可通过 scripts/sync-preset-media.mjs 一键转存华为云 OBS）
 */

export interface PresetProduct {
  id: number;
  skuCode: string;
  slug: string;
  title: string;
  subtitle: string;
  spaceCode: 'living' | 'bedroom' | 'dining' | 'study' | 'whole_house' | 'entryway';
  spaceName: string;
  styleCode: 'italian_minimal' | 'modern_minimal' | 'cream_minimal' | 'wabi_wood' | 'light_luxury';
  styleName: string;
  categoryName: string;
  mode: 'standard' | 'customizable' | 'whole_house' | 'package';
  basePrice: number;
  priceUnit: string;
  depositRate: number;
  coverImage: string;
  galleryImages: string[];
  videos: { url: string; poster: string; title: string; duration: string }[];
  specs: Record<string, string>;
  standards: string[];
  bespokeDimensions: { label: string; delta: number }[];
  isFeatured: boolean;
  shareCount: number;
  viewCount: number;
}

// 精选真实高清极简家具摄影实拍图集合（Unsplash 免版权可商用原图，sync 脚本可一键转存华为云 OBS）
export const REAL_MINIMALIST_PHOTOS = {
  livingHero: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1600&q=85',
  sofaCloud1: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1200&q=85',
  sofaCloud2: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=85',
  sofaItalian1: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85',
  sofaItalian2: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85',
  sofaCurved: 'https://images.unsplash.com/photo-1631679706909-1844bbd07221?auto=format&fit=crop&w=1200&q=85',
  armchair: 'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?auto=format&fit=crop&w=1200&q=85',
  coffeeTable: 'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=1200&q=85',
  wardrobe1: 'https://images.unsplash.com/photo-1558997519-83ea9252edf8?auto=format&fit=crop&w=1200&q=85',
  wardrobe2: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=85',
  kitchenIsland: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
  bedroom1: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=85',
  bedroom2: 'https://images.unsplash.com/photo-1617325247661-675ab4b64ae2?auto=format&fit=crop&w=1200&q=85',
  bedroomWood: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=85',
  dining1: 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1200&q=85',
  dining2: 'https://images.unsplash.com/photo-1604578762246-41134e37f9cc?auto=format&fit=crop&w=1200&q=85',
  study1: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1200&q=85',
  study2: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=85',
  entryway: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
  exhibition1: 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1400&q=85',
  exhibition2: 'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1400&q=85'
};

const DEMO_VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

export const PRESET_PRODUCTS: PresetProduct[] = [
  {
    id: 1,
    skuCode: 'AK-SF-001',
    slug: 'cloud-modular-sofa',
    title: '云朵模块极简高定沙发',
    subtitle: '意式低矮悬浮比例 · 支持直排/L型/异形岛台自由组合与坐深定制',
    spaceCode: 'living',
    spaceName: '客厅空间',
    styleCode: 'cream_minimal',
    styleName: '奶油极简',
    categoryName: '极简沙发',
    mode: 'customizable',
    basePrice: 8680,
    priceUnit: '套',
    depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.sofaItalian1,
    galleryImages: [REAL_MINIMALIST_PHOTOS.sofaItalian1, REAL_MINIMALIST_PHOTOS.livingHero, REAL_MINIMALIST_PHOTOS.sofaCloud2, REAL_MINIMALIST_PHOTOS.sofaCurved],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.sofaItalian1, title: '45s 实景坐感与防猫抓面料实测', duration: '00:45' }],
    specs: { '常规规格': '2.8m / 3.2m / 3.6m / 4.2m 非标定制', '主框架': '俄罗斯进口落叶松 + 蛇形碳素钢簧', '填充层': '高回弹东亚海绵 + 60% 白鹅绒', '质保标准': '框架 3 年质保 · 终身维护' },
    standards: ['QB/T 1952.1-2011 软体家具沙发国标', 'GB 18584-2024 有害物质限量达标', 'OEKO-TEX 婴幼儿级面料认证'],
    bespokeDimensions: [{ label: '2.8m 标准三人位', delta: 0 }, { label: '3.2m 热门横厅位', delta: 1200 }, { label: '3.6m 大平层直排', delta: 2400 }, { label: '4.2m L型高定岛台组合', delta: 4600 }],
    isFeatured: true,
    shareCount: 342,
    viewCount: 12840
  },
  {
    id: 2,
    skuCode: 'AK-WH-002',
    slug: 'floor-to-ceiling-wardrobe',
    title: '一门到顶免拉手极简高定衣柜',
    subtitle: '2.8m 一板通顶无拉直器显露 · 爱格/可丽芙/ENF多层实木 + 百隆五金',
    spaceCode: 'whole_house',
    spaceName: '全屋定制',
    styleCode: 'italian_minimal',
    styleName: '意式极简',
    categoryName: '全屋定制衣柜',
    mode: 'whole_house',
    basePrice: 1280,
    priceUnit: '㎡',
    depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.wardrobe1,
    galleryImages: [REAL_MINIMALIST_PHOTOS.wardrobe1, REAL_MINIMALIST_PHOTOS.wardrobe2, REAL_MINIMALIST_PHOTOS.entryway],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.wardrobe1, title: '激光封边工艺与 2700K 智能感应灯带演示', duration: '00:52' }],
    specs: { '计价方式': '按投影面积 / 展开面积透明核价', '门板工艺': 'PUR/激光封边 · 45°海棠角免拉手', '环保等级': 'GB/T 39600-2021 ENF级 (≤0.025mg/m³)', '五金选配': '奥地利百隆 Blum / 德国海蒂诗' },
    standards: ['GB/T 39600-2021 ENF 顶级环保标准', 'GB 18584-2024 家具中有害物质限量', '百隆 20 万次静音开合认证'],
    bespokeDimensions: [{ label: '6㎡ 卧室标准衣柜', delta: 6400 }, { label: '9㎡ 一门到顶主卧衣柜', delta: 10240 }, { label: '15㎡ 步入式玻璃衣帽间', delta: 19200 }],
    isFeatured: true,
    shareCount: 518,
    viewCount: 18920
  },
  {
    id: 3,
    skuCode: 'AK-DN-003',
    slug: 'italian-sintered-stone-dining-table',
    title: '意式奢石岩板极简餐桌椅组合',
    subtitle: '12mm 意大利进口德赛斯岩板 · 耐 1200°C 高温耐刮 · 悬浮碳素钢底座',
    spaceCode: 'dining',
    spaceName: '餐厅空间',
    styleCode: 'light_luxury',
    styleName: '轻奢极简',
    categoryName: '极简餐桌椅',
    mode: 'customizable',
    basePrice: 4590,
    priceUnit: '套',
    depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.dining1,
    galleryImages: [REAL_MINIMALIST_PHOTOS.dining1, REAL_MINIMALIST_PHOTOS.dining2, REAL_MINIMALIST_PHOTOS.kitchenIsland],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.dining1, title: '莫氏 6 级硬度防刮与防渗污实测', duration: '00:36' }],
    specs: { '桌面材质': '12mm 进口通体岩板 / 天然奢石可选', '常规尺寸': '1.4m / 1.6m / 1.8m / 2.2m 岛台一体', '餐椅配置': '意式马鞍皮极简餐椅 4/6/8 把' },
    standards: ['GB/T 3325 金属家具通用技术条件', '食品级直接接触岩板安全认证'],
    bespokeDimensions: [{ label: '1.6m 一桌四椅', delta: 0 }, { label: '1.8m 一桌六椅', delta: 1400 }, { label: '2.2m 奢石一桌八椅', delta: 3600 }],
    isFeatured: true,
    shareCount: 229,
    viewCount: 9410
  },
  {
    id: 4,
    skuCode: 'AK-BD-004',
    slug: 'floating-minimalist-bed',
    title: '悬浮极简软包双人床 + 护脊床垫',
    subtitle: '内缩隐形悬浮底座 · 2700K 底部感应夜灯带 · 头层纳帕皮可高定',
    spaceCode: 'bedroom',
    spaceName: '卧室空间',
    styleCode: 'modern_minimal',
    styleName: '现代极简',
    categoryName: '极简大床',
    mode: 'customizable',
    basePrice: 5280,
    priceUnit: '套',
    depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.bedroom2,
    galleryImages: [REAL_MINIMALIST_PHOTOS.bedroom2, REAL_MINIMALIST_PHOTOS.bedroom1, REAL_MINIMALIST_PHOTOS.bedroomWood],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.bedroom2, title: '静音排骨架与底部悬浮感应灯实拍', duration: '00:40' }],
    specs: { '尺寸规格': '1.5m / 1.8m / 2.0m 豪华宽幅', '床架结构': '加厚静音钢木排骨架，承重 500kg', '智能选配': '双侧感应悬浮夜灯 + 隐形储物箱' },
    standards: ['QB/T 1952.2 弹簧软床垫国标', 'GB 18584-2024 环保达标'],
    bespokeDimensions: [{ label: '1.5m × 2.0m 标准款', delta: 0 }, { label: '1.8m × 2.0m 热门款', delta: 600 }, { label: '2.0m × 2.2m 尊享大床', delta: 1500 }],
    isFeatured: true,
    shareCount: 287,
    viewCount: 11200
  },
  {
    id: 5,
    skuCode: 'AK-LV-005',
    slug: 'milano-curved-sofa',
    title: '米兰建筑感弧形极简异形沙发',
    subtitle: '大横厅视觉中心 · 360° 无死角美背设计 · 意大利头层牛皮/羊绒可选',
    spaceCode: 'living',
    spaceName: '客厅空间',
    styleCode: 'italian_minimal',
    styleName: '意式极简',
    categoryName: '极简沙发',
    mode: 'customizable',
    basePrice: 12800,
    priceUnit: '套',
    depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.sofaCurved,
    galleryImages: [REAL_MINIMALIST_PHOTOS.sofaCurved, REAL_MINIMALIST_PHOTOS.sofaItalian2],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.sofaCurved, title: '弧形大横厅 360° 环绕实拍', duration: '00:48' }],
    specs: { '尺寸': '3.4m / 3.8m / 4.5m 弧形定制', '坐深': '62cm 深度包裹感' },
    standards: ['QB/T 1952.1 软体家具国标', 'ENF 环保内架'],
    bespokeDimensions: [{ label: '3.4m 弧形款', delta: 0 }, { label: '3.8m 大横厅弧形', delta: 2600 }],
    isFeatured: false,
    shareCount: 196,
    viewCount: 8320
  },
  {
    id: 6,
    skuCode: 'AK-WH-006',
    slug: 'italian-island-kitchen',
    title: '意式极简岛台整体定制橱柜',
    subtitle: '隐形嵌入式电器仓 · 岩板一体台面 · 凯斯宝玛高定转角拉篮',
    spaceCode: 'whole_house',
    spaceName: '全屋定制',
    styleCode: 'italian_minimal',
    styleName: '意式极简',
    categoryName: '全屋定制橱柜',
    mode: 'whole_house',
    basePrice: 2680,
    priceUnit: '延米',
    depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.kitchenIsland,
    galleryImages: [REAL_MINIMALIST_PHOTOS.kitchenIsland, REAL_MINIMALIST_PHOTOS.dining1],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.kitchenIsland, title: '餐厨岛台一体化定制交付案例', duration: '01:02' }],
    specs: { '防潮柜体': 'ENF 级防潮多层实木 / 爱格板', '台面': '20mm 进口石英石 / 12mm 岩板' },
    standards: ['GB/T 39600-2021 ENF 级', '食品接触级台面检测'],
    bespokeDimensions: [{ label: '3m L型标准橱柜', delta: 5360 }, { label: '5m U型 + 1.8m 极简岛台', delta: 12800 }],
    isFeatured: true,
    shareCount: 184,
    viewCount: 7940
  },
  {
    id: 7,
    skuCode: 'AK-LV-007',
    slug: 'travertine-coffee-table',
    title: '意大利罗马洞石极简组合茶几',
    subtitle: '天然洞石肌理 · 大小高低错落叠放 · 哑光防污纳米封釉',
    spaceCode: 'living',
    spaceName: '客厅空间',
    styleCode: 'wabi_wood',
    styleName: '侘寂原木',
    categoryName: '极简茶几',
    mode: 'standard',
    basePrice: 2890,
    priceUnit: '套',
    depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.coffeeTable,
    galleryImages: [REAL_MINIMALIST_PHOTOS.coffeeTable, REAL_MINIMALIST_PHOTOS.livingHero],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.coffeeTable, title: '洞石天然孔隙与封釉防污实拍', duration: '00:28' }],
    specs: { '尺寸': '主几 Ø90cm + 副几 Ø60cm', '材质': '意大利进口天然洞石 / 微水泥可选' },
    standards: ['GB 18584-2024 环保标准'],
    bespokeDimensions: [{ label: '标准双拼组合', delta: 0 }, { label: '加大 1.1m 主几组合', delta: 800 }],
    isFeatured: false,
    shareCount: 145,
    viewCount: 6210
  },
  {
    id: 8,
    skuCode: 'AK-ST-008',
    slug: 'electric-walnut-desk',
    title: '北美黑胡桃实木电动升降极简书桌',
    subtitle: '双电机静音升降 · 桌面隐藏式理线槽 · 整板直拼 FAS 级黑胡桃',
    spaceCode: 'study',
    spaceName: '书房空间',
    styleCode: 'wabi_wood',
    styleName: '侘寂原木',
    categoryName: '极简书桌',
    mode: 'customizable',
    basePrice: 3680,
    priceUnit: '张',
    depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.study1,
    galleryImages: [REAL_MINIMALIST_PHOTOS.study1, REAL_MINIMALIST_PHOTOS.study2],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.study1, title: '双电机 45dB 静音升降与遇阻回弹测试', duration: '00:34' }],
    specs: { '桌面材质': '北美 FAS 级黑胡桃 / 白蜡木', '升降范围': '62cm - 125cm 四档记忆' },
    standards: ['GB/T 3324 木家具通用技术条件', '植物木蜡油零甲醛涂装'],
    bespokeDimensions: [{ label: '1.4m × 0.7m', delta: 0 }, { label: '1.6m × 0.75m', delta: 500 }, { label: '1.8m × 0.8m 老板高定款', delta: 1100 }],
    isFeatured: true,
    shareCount: 211,
    viewCount: 7450
  },
  {
    id: 9,
    skuCode: 'AK-LV-009',
    slug: 'saddle-leather-lounge-chair',
    title: '意式极简马鞍皮休闲单椅',
    subtitle: '手工植鞣马鞍皮 · 雕塑感碳素钢框架 · 客厅/书房点睛单品',
    spaceCode: 'living',
    spaceName: '客厅空间',
    styleCode: 'italian_minimal',
    styleName: '意式极简',
    categoryName: '极简单椅',
    mode: 'customizable',
    basePrice: 2380,
    priceUnit: '把',
    depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.armchair,
    galleryImages: [REAL_MINIMALIST_PHOTOS.armchair, REAL_MINIMALIST_PHOTOS.sofaItalian2],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.armchair, title: '手工双针车线细节实拍', duration: '00:25' }],
    specs: { '材质': '意大利马鞍皮 + 哑光黑钢架', '颜色': '焦糖棕 / 极简炭黑 / 象牙白' },
    standards: ['QB/T 1952.1 国标认证'],
    bespokeDimensions: [{ label: '标准单椅', delta: 0 }, { label: '单椅 + 同色脚踏套装', delta: 680 }],
    isFeatured: false,
    shareCount: 162,
    viewCount: 5830
  },
  {
    id: 10,
    skuCode: 'AK-BD-010',
    slug: 'wabi-ash-wood-bed',
    title: '侘寂北美白蜡木全实木极简大床',
    subtitle: '传统榫卯结构 · 零贴皮 100% 纯实木 · 圆润防磕碰边角',
    spaceCode: 'bedroom',
    spaceName: '卧室空间',
    styleCode: 'wabi_wood',
    styleName: '侘寂原木',
    categoryName: '极简大床',
    mode: 'customizable',
    basePrice: 4180,
    priceUnit: '张',
    depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.bedroomWood,
    galleryImages: [REAL_MINIMALIST_PHOTOS.bedroomWood, REAL_MINIMALIST_PHOTOS.bedroom1],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.bedroomWood, title: '全实木榫卯与清漆木纹实拍', duration: '00:32' }],
    specs: { '木材': '北美 FAS 级白蜡木 / 黑胡桃木可选', '尺寸': '1.5m / 1.8m / 2.0m' },
    standards: ['GB/T 3324 木家具国标', '欧标植物木蜡油认证'],
    bespokeDimensions: [{ label: '1.5m 白蜡木', delta: 0 }, { label: '1.8m 白蜡木', delta: 500 }, { label: '1.8m 北美黑胡桃升级', delta: 2400 }],
    isFeatured: false,
    shareCount: 138,
    viewCount: 5410
  },
  {
    id: 11,
    skuCode: 'AK-WH-011',
    slug: 'glass-walk-in-closet',
    title: '意式极窄铝框玻璃步入式衣帽间',
    subtitle: '16mm 极窄香槟金铝框 · 超白灰玻 · 中岛首饰抽屉柜一体化高定',
    spaceCode: 'whole_house',
    spaceName: '全屋定制',
    styleCode: 'light_luxury',
    styleName: '轻奢极简',
    categoryName: '高定衣帽间',
    mode: 'whole_house',
    basePrice: 1880,
    priceUnit: '㎡',
    depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.wardrobe2,
    galleryImages: [REAL_MINIMALIST_PHOTOS.wardrobe2, REAL_MINIMALIST_PHOTOS.wardrobe1],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.wardrobe2, title: '大平层 18㎡ 玻璃衣帽间灯光实拍', duration: '00:55' }],
    specs: { '门框': '航空级极窄阳极氧化铝框 + 3C钢化灰玻', '灯光': '内置 3000K 人体感应防眩灯带' },
    standards: ['GB/T 39600-2021 ENF 环保标准', '3C 钢化安全玻璃认证'],
    bespokeDimensions: [{ label: '10㎡ L型衣帽间', delta: 16920 }, { label: '18㎡ U型带中岛柜', delta: 31960 }],
    isFeatured: true,
    shareCount: 309,
    viewCount: 11850
  },
  {
    id: 12,
    skuCode: 'AK-EN-012',
    slug: 'entryway-minimal-cabinet',
    title: '入户悬空极简玄关柜 + 换鞋凳一体',
    subtitle: '底部 18cm 悬空放鞋区 + 感应踢脚灯 + 隐形次净衣区',
    spaceCode: 'entryway',
    spaceName: '玄关与阳台',
    styleCode: 'modern_minimal',
    styleName: '现代极简',
    categoryName: '定制玄关柜',
    mode: 'whole_house',
    basePrice: 1180,
    priceUnit: '㎡',
    depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.entryway,
    galleryImages: [REAL_MINIMALIST_PHOTOS.entryway, REAL_MINIMALIST_PHOTOS.wardrobe1],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.entryway, title: '入户玄关收纳分区实景演示', duration: '00:30' }],
    specs: { '功能分区': '换鞋凳 / 挂衣区 / 旋转鞋架 / 洞洞板', '板材': 'ENF 级实木多层板' },
    standards: ['GB/T 39600-2021 ENF 级'],
    bespokeDimensions: [{ label: '1.6m 标准入户玄关', delta: 3540 }, { label: '2.4m 大户型双面玄关', delta: 6480 }],
    isFeatured: false,
    shareCount: 112,
    viewCount: 4720
  },
  // 额外 12 款预设极简家具（凑齐 24 款完整商业商品库，覆盖全屋套餐与各空间细分单品）
  {
    id: 13, skuCode: 'AK-PK-013', slug: 'whole-house-minimal-package-19800',
    title: '「轻享极简」两室两厅 16 件套整家套餐',
    subtitle: '对标林氏整家高性价比爆款 · 客厅+餐厅+主卧+次卧成品全配齐',
    spaceCode: 'whole_house', spaceName: '全屋定制', styleCode: 'modern_minimal', styleName: '现代极简',
    categoryName: '整屋套餐', mode: 'package', basePrice: 19800, priceUnit: '全套', depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.livingHero,
    galleryImages: [REAL_MINIMALIST_PHOTOS.livingHero, REAL_MINIMALIST_PHOTOS.dining1, REAL_MINIMALIST_PHOTOS.bedroom2],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.livingHero, title: '98㎡ 两室两厅整屋交付实拍', duration: '01:15' }],
    specs: { '包含件数': '16 件核心极简家具（支持自由微调换款）', '配送服务': '全国核心城市送装一体' },
    standards: ['全套 GB 18584-2024 环保达标', '3 年质保'],
    bespokeDimensions: [{ label: '两室两厅 16件套', delta: 0 }, { label: '三室两厅 22件套升级', delta: 8000 }],
    isFeatured: true, shareCount: 468, viewCount: 16400
  },
  {
    id: 14, skuCode: 'AK-PK-014', slug: 'villa-italian-bespoke-package',
    title: '「意式静谧」160㎡ 大平层成品+高定整案',
    subtitle: '全屋一门到顶柜体 + 意式真皮沙发 + 奢石餐桌 · 首席设计师 1 对 1 落地',
    spaceCode: 'whole_house', spaceName: '全屋定制', styleCode: 'italian_minimal', styleName: '意式极简',
    categoryName: '整屋高定套餐', mode: 'package', basePrice: 48800, priceUnit: '全案', depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.exhibition1,
    galleryImages: [REAL_MINIMALIST_PHOTOS.exhibition1, REAL_MINIMALIST_PHOTOS.wardrobe2, REAL_MINIMALIST_PHOTOS.kitchenIsland],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.exhibition1, title: '160㎡ 大平层全案实景交付大片', duration: '01:28' }],
    specs: { '涵盖范围': '20㎡ 定制柜体 + 18 件高定成品家具', '服务礼遇': '白手套安装 + 免费寄送材质礼盒' },
    standards: ['全屋 ENF 级环保认证', '百隆/海蒂诗顶配五金'],
    bespokeDimensions: [{ label: '140-160㎡ 大平层全案', delta: 0 }, { label: '220㎡+ 复式/别墅高定全案', delta: 28000 }],
    isFeatured: true, shareCount: 389, viewCount: 14200
  },
  {
    id: 15, skuCode: 'AK-LV-015', slug: 'floating-tv-wall-system',
    title: '悬空极简电视背景墙与木饰面一体柜',
    subtitle: '隐藏式走线孔 · 岩板地台 + 格栅护墙板 + 线性氛围灯带',
    spaceCode: 'living', spaceName: '客厅空间', styleCode: 'italian_minimal', styleName: '意式极简',
    categoryName: '定制电视柜', mode: 'whole_house', basePrice: 1380, priceUnit: '㎡', depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.sofaItalian2,
    galleryImages: [REAL_MINIMALIST_PHOTOS.sofaItalian2, REAL_MINIMALIST_PHOTOS.livingHero],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.sofaItalian2, title: '悬空电视柜承重与暗藏灯槽解析', duration: '00:42' }],
    specs: { '承重结构': '加厚镀锌钢架预埋悬空承重 200kg', '饰面': '可丽芙木纹 + 哑光岩板台面' },
    standards: ['GB/T 39600-2021 ENF 级'],
    bespokeDimensions: [{ label: '3.2m 客厅背景墙', delta: 4416 }, { label: '4.5m 大横厅满墙定制', delta: 7800 }],
    isFeatured: false, shareCount: 154, viewCount: 6100
  },
  {
    id: 16, skuCode: 'AK-LV-016', slug: 'baxter-style-leather-sofa',
    title: '意式磨砂油蜡皮极简大象耳朵沙发',
    subtitle: '慵懒折耳扶手 · 意大利进口油蜡头层牛皮 · 越用越具岁月光泽',
    spaceCode: 'living', spaceName: '客厅空间', styleCode: 'light_luxury', styleName: '轻奢极简',
    categoryName: '极简沙发', mode: 'customizable', basePrice: 11600, priceUnit: '套', depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.sofaCloud1,
    galleryImages: [REAL_MINIMALIST_PHOTOS.sofaCloud1, REAL_MINIMALIST_PHOTOS.sofaItalian1],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.sofaCloud1, title: '油蜡皮质感微距与回弹演示', duration: '00:39' }],
    specs: { '皮料': '意大利进口全青磨砂油蜡皮', '尺寸': '2.6m / 3.0m / 3.4m' },
    standards: ['QB/T 1952.1 国标'],
    bespokeDimensions: [{ label: '2.8m 直排', delta: 0 }, { label: '3.4m 大三人位', delta: 2200 }],
    isFeatured: false, shareCount: 204, viewCount: 7820
  },
  {
    id: 17, skuCode: 'AK-DN-017', slug: 'walnut-solid-dining-table',
    title: '北美黑胡桃实木悬浮大板餐桌',
    subtitle: '4.5cm 厚实整板直拼 · 斜切刀锋极简桌边 · 透明玻璃/黑钢悬浮脚',
    spaceCode: 'dining', spaceName: '餐厅空间', styleCode: 'wabi_wood', styleName: '侘寂原木',
    categoryName: '极简餐桌椅', mode: 'customizable', basePrice: 5480, priceUnit: '张', depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.dining2,
    galleryImages: [REAL_MINIMALIST_PHOTOS.dining2, REAL_MINIMALIST_PHOTOS.dining1],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.dining2, title: '黑胡桃实木大板纹理与木蜡油实拍', duration: '00:31' }],
    specs: { '木材': '北美 FAS 级黑胡桃', '厚度': '4.5cm 实心厚板' },
    standards: ['GB/T 3324 木家具国标'],
    bespokeDimensions: [{ label: '1.8m × 0.9m', delta: 0 }, { label: '2.2m × 1.0m 大宅长桌', delta: 1800 }],
    isFeatured: false, shareCount: 127, viewCount: 5190
  },
  {
    id: 18, skuCode: 'AK-DN-018', slug: 'minimal-sideboard-wine-cabinet',
    title: '极简一体餐边柜 / 智能恒温酒柜',
    subtitle: '台面预留轨道插座 · 咖啡水吧区 + 铝框玻璃红酒展示格',
    spaceCode: 'dining', spaceName: '餐厅空间', styleCode: 'light_luxury', styleName: '轻奢极简',
    categoryName: '定制餐边柜', mode: 'whole_house', basePrice: 1320, priceUnit: '㎡', depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.exhibition2,
    galleryImages: [REAL_MINIMALIST_PHOTOS.exhibition2, REAL_MINIMALIST_PHOTOS.dining1],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.exhibition2, title: '餐边柜咖啡吧台功能布局演示', duration: '00:37' }],
    specs: { '功能': '中空水吧台 + 岩板背板 + 玻璃酒柜', '环保': 'ENF 级' },
    standards: ['GB/T 39600-2021 ENF 级'],
    bespokeDimensions: [{ label: '2.0m 极简餐边柜', delta: 4800 }, { label: '3.2m 餐边酒柜一体', delta: 8600 }],
    isFeatured: false, shareCount: 168, viewCount: 6450
  },
  {
    id: 19, skuCode: 'AK-BD-019', slug: 'cream-boucle-minimal-bed',
    title: '法式奶油极简羊羔绒弧形床',
    subtitle: '温柔微弧靠包 · 亲肤透气羊羔绒/科技布可拆洗 · 静音床箱',
    spaceCode: 'bedroom', spaceName: '卧室空间', styleCode: 'cream_minimal', styleName: '奶油极简',
    categoryName: '极简大床', mode: 'customizable', basePrice: 4680, priceUnit: '张', depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.bedroom1,
    galleryImages: [REAL_MINIMALIST_PHOTOS.bedroom1, REAL_MINIMALIST_PHOTOS.bedroom2],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.bedroom1, title: '奶油风主卧搭配实景视频', duration: '00:35' }],
    specs: { '面料': '防污羊羔绒 / 科技布可选', '尺寸': '1.5m / 1.8m' },
    standards: ['QB/T 1952.2 国标'],
    bespokeDimensions: [{ label: '1.5m 标准款', delta: 0 }, { label: '1.8m 主卧款', delta: 500 }],
    isFeatured: false, shareCount: 192, viewCount: 7130
  },
  {
    id: 20, skuCode: 'AK-BD-020', slug: 'spine-care-latex-mattress',
    title: 'Aikstar 零压深睡独立袋装弹簧床垫',
    subtitle: '泰国 93% 天然乳胶 + 7 区独立袋装静音弹簧 · 软硬双面睡感',
    spaceCode: 'bedroom', spaceName: '卧室空间', styleCode: 'modern_minimal', styleName: '现代极简',
    categoryName: '护脊床垫', mode: 'standard', basePrice: 2980, priceUnit: '张', depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.bedroom2,
    galleryImages: [REAL_MINIMALIST_PHOTOS.bedroom2, REAL_MINIMALIST_PHOTOS.bedroomWood],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.bedroom2, title: '独立弹簧抗干扰震动测试', duration: '00:29' }],
    specs: { '厚度': '24cm 黄金护脊厚', '面料': '比利时贝卡特抗菌针织棉' },
    standards: ['QB/T 1952.2 弹簧软床垫国标'],
    bespokeDimensions: [{ label: '1.5m × 2.0m', delta: 0 }, { label: '1.8m × 2.0m', delta: 400 }],
    isFeatured: false, shareCount: 141, viewCount: 5980
  },
  {
    id: 21, skuCode: 'AK-ST-021', slug: 'full-wall-minimal-bookcase',
    title: '满墙极简开放格与玻璃门书柜定制',
    subtitle: '25mm 加厚防变形层板 · 嵌入式书籍氛围灯 · 书房/客厅去客厅化首选',
    spaceCode: 'study', spaceName: '书房空间', styleCode: 'modern_minimal', styleName: '现代极简',
    categoryName: '定制书柜', mode: 'whole_house', basePrice: 1220, priceUnit: '㎡', depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.study2,
    galleryImages: [REAL_MINIMALIST_PHOTOS.study2, REAL_MINIMALIST_PHOTOS.study1],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.study2, title: '去客厅化满墙书柜定制案例', duration: '00:44' }],
    specs: { '层板厚度': '25mm 高承重防弯层板', '环保': 'ENF 级环保板材' },
    standards: ['GB/T 39600-2021 ENF 级'],
    bespokeDimensions: [{ label: '2.8m 书房满墙书柜', delta: 6800 }, { label: '4.2m 客厅满墙书墙', delta: 11200 }],
    isFeatured: false, shareCount: 175, viewCount: 6890
  },
  {
    id: 22, skuCode: 'AK-WH-022', slug: 'tatami-study-combo',
    title: '多功能极简榻榻米 + 书桌衣柜一体定制',
    subtitle: '小次卧空间利用率提升 200% · 气撑储物箱 + 悬空书桌一体化',
    spaceCode: 'whole_house', spaceName: '全屋定制', styleCode: 'wabi_wood', styleName: '侘寂原木',
    categoryName: '定制榻榻米', mode: 'whole_house', basePrice: 1180, priceUnit: '㎡', depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.study1,
    galleryImages: [REAL_MINIMALIST_PHOTOS.study1, REAL_MINIMALIST_PHOTOS.bedroomWood],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.study1, title: '7㎡ 小次卧改造成书房+客卧实拍', duration: '00:47' }],
    specs: { '板材': 'ENF 级实木多层板（防潮防霉）', '五金': '液压静音缓冲气撑' },
    standards: ['GB/T 39600-2021 ENF 级'],
    bespokeDimensions: [{ label: '7-9㎡ 标准次卧整套', delta: 9800 }, { label: '10-12㎡ 增强收纳整套', delta: 13600 }],
    isFeatured: false, shareCount: 233, viewCount: 8740
  },
  {
    id: 23, skuCode: 'AK-EN-023', slug: 'balcony-laundry-cabinet',
    title: '阳台极简洗烘一体家政定制柜',
    subtitle: '防晒防水铝合金/防潮多层板 · 嵌入式洗烘机位 + 隐形家政收纳',
    spaceCode: 'entryway', spaceName: '玄关与阳台', styleCode: 'modern_minimal', styleName: '现代极简',
    categoryName: '阳台家政柜', mode: 'whole_house', basePrice: 1260, priceUnit: '㎡', depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.entryway,
    galleryImages: [REAL_MINIMALIST_PHOTOS.entryway, REAL_MINIMALIST_PHOTOS.kitchenIsland],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.entryway, title: '阳台洗烘叠加与家政收纳实景', duration: '00:33' }],
    specs: { '防潮防水': '防晒抗老化铝合金 / 防水多层板', '台面': '一体陶瓷盆 / 岩板无缝盆' },
    standards: ['GB/T 39600-2021 ENF 级'],
    bespokeDimensions: [{ label: '1.2m 单侧阳台柜', delta: 3600 }, { label: '双侧阳台家政系统', delta: 7400 }],
    isFeatured: false, shareCount: 98, viewCount: 4320
  },
  {
    id: 24, skuCode: 'AK-LV-024', slug: 'electric-zero-gravity-chair',
    title: '意式极简电动零重力头层牛皮单人沙发',
    subtitle: '110°~160° 无级电动躺卧 · 隐藏式 USB-C 快充 · 270° 静音旋转',
    spaceCode: 'living', spaceName: '客厅空间', styleCode: 'modern_minimal', styleName: '现代极简',
    categoryName: '功能单椅', mode: 'customizable', basePrice: 3480, priceUnit: '把', depositRate: 0.3,
    coverImage: REAL_MINIMALIST_PHOTOS.sofaCloud2,
    galleryImages: [REAL_MINIMALIST_PHOTOS.sofaCloud2, REAL_MINIMALIST_PHOTOS.armchair],
    videos: [{ url: DEMO_VIDEO, poster: REAL_MINIMALIST_PHOTOS.sofaCloud2, title: '零重力电动躺卧一键舒展演示', duration: '00:30' }],
    specs: { '电机': '德国 OKIN 静音电机', '皮料': '接触面头层纳帕牛皮' },
    standards: ['QB/T 1952.1 国标', 'CCC 安全电源认证'],
    bespokeDimensions: [{ label: '单电机电动款', delta: 0 }, { label: '双电机 + 无线充高定款', delta: 800 }],
    isFeatured: false, shareCount: 186, viewCount: 7310
  }
];

export const BESPOKE_MATERIALS = {
  boards: [
    { code: 'enf_particle', name: 'ENF 级实木颗粒板', brand: '万华生态', eco: 'ENF ≤ 0.025mg/m³', delta: 0 },
    { code: 'enf_multilayer', name: 'ENF 级多层实木板', brand: 'Aikstar 严选', eco: 'ENF ≤ 0.025mg/m³', delta: 200 },
    { code: 'egger_eu', name: '奥地利原装爱格板 EGGER', brand: 'EGGER', eco: '欧标 F4星 / ENF', delta: 450 },
    { code: 'cleaf_it', name: '意大利可丽芙 CLEAF 同步对纹', brand: 'CLEAF', eco: '米兰同步浮雕环保', delta: 780 },
    { code: 'walnut_veneer', name: '北美黑胡桃天然木皮烤漆', brand: 'Aikstar 高定工坊', eco: '水性环保漆 / ENF', delta: 1280 }
  ],
  fabrics: [
    { code: 'tech_catproof', name: '纳米防猫抓科技布', brand: 'Aikstar 实验室', eco: '10万转耐磨', delta: 0 },
    { code: 'belgium_chenille', name: '比利时进口雪尼尔混纺', brand: 'Bru Textiles', eco: 'OEKO-TEX 婴幼儿级', delta: 300 },
    { code: 'italy_nappa', name: '意大利进口头层纳帕牛皮', brand: 'Mastrotto', eco: '植鞣环保头层牛皮', delta: 2200 },
    { code: 'italy_saddle', name: '意式手工马鞍皮 / 油蜡皮', brand: '托斯卡纳工坊', eco: '全粒面奢品皮料', delta: 3800 }
  ],
  hardware: [
    { code: 'std_softclose', name: '标准静音阻尼五金', brand: 'Aikstar 标配', delta: 0 },
    { code: 'blum_austria', name: '奥地利百隆 Blum 全套阻尼五金', brand: 'Blum', delta: 680 },
    { code: 'hettich_de', name: '德国海蒂诗 Hettich 隐形滑轨套装', brand: 'Hettich', delta: 760 }
  ],
  lighting: [
    { code: 'no_light', name: '标准无灯带', delta: 0 },
    { code: 'smart_led', name: '2700K-4000K 智能感应灯带 (米家/HomeKit)', delta: 880 }
  ],
  colors: [
    { code: 'cream_white', name: '奶油白', hex: '#F3EFE8' },
    { code: 'limestone', name: '石灰暖白', hex: '#E9E5DC' },
    { code: 'elephant_grey', name: '大象灰', hex: '#CFCBC4' },
    { code: 'space_grey', name: '太空高级灰', hex: '#8F8D88' },
    { code: 'morandi_olive', name: '莫兰迪橄榄', hex: '#7E8477' },
    { code: 'caramel_brown', name: '焦糖棕', hex: '#C19A72' },
    { code: 'black_walnut', name: '北美黑胡桃', hex: '#5C4434' },
    { code: 'minimal_charcoal', name: '极简炭黑', hex: '#2B2B2B' }
  ]
};

export const EXHIBITIONS = [
  {
    id: 1,
    title: '「静谧建筑感」2026 意式极简全屋美学数字展厅',
    type: 'digital',
    coverImage: REAL_MINIMALIST_PHOTOS.exhibition1,
    vrTourUrl: '/custom',
    location: '线上 720° 数字展厅 · 全天候开放',
    boothNo: 'DIGITAL-01',
    dateRange: '2026.01.01 - 2026.12.31',
    summary: '精选 12 套大平层与别墅极简整家实景，展厅内所有极简沙发、一门到顶衣柜与岩板餐桌均支持一键在线选配与免费预约量尺。',
    status: 'ongoing'
  },
  {
    id: 2,
    title: '第 57 届中国（广州）国际家具博览会 CIFF',
    type: 'offline',
    coverImage: REAL_MINIMALIST_PHOTOS.exhibition2,
    vrTourUrl: null,
    location: '广州 · 广交会展馆 A区',
    boothNo: '3.2馆 A08',
    dateRange: '2026.03.18 - 2026.03.21',
    summary: 'Aikstar 极简家具携 2026 意式高定玻璃衣帽间与云朵模块化沙发重磅参展，在线预约免费领取 VIP 观展邀请函与 6 块高定材质小样礼盒。',
    status: 'upcoming'
  }
];

export const PARTNERS = [
  { id: 1, name: '奥地利百隆', englishName: 'BLUM', country: '奥地利', category: '顶级五金', highlight: '20万次阻尼静音开合终身顺滑认证' },
  { id: 2, name: '爱格板', englishName: 'EGGER', country: '奥地利', category: '环保板材', highlight: '欧洲原装进口，严守欧标 F4星 / ENF 标准' },
  { id: 3, name: '德国海蒂诗', englishName: 'HETTICH', country: '德国', category: '精密滑轨', highlight: '百年德系高定隐形导轨与收纳系统' },
  { id: 4, name: '万华禾香板', englishName: 'WANHUA', country: '中国', category: '无醛板材', highlight: 'MDI 生态胶零醛添加，GB/T 39600 ENF 级' },
  { id: 5, name: '意大利可丽芙', englishName: 'CLEAF', country: '意大利', category: '高定饰面', highlight: '米兰同步浮雕饰面，打造立体建筑木纹' },
  { id: 6, name: '华为云生态', englishName: 'HUAWEI CLOUD', country: '中国', category: '云端底座', highlight: 'ECS + OBS + VOD + CDN + 企业短信全链路护航' }
];

export const DESIGNERS = [
  { id: 1, name: '陈砚舟', title: '首席意式高定主案设计师', years: 12, projects: 380, specialty: '大平层极简全案 / 一门到顶收纳', avatar: REAL_MINIMALIST_PHOTOS.livingHero },
  { id: 2, name: '林疏影', title: '资深空间美学搭配师', years: 9, projects: 295, specialty: '奶油极简 / 侘寂原木整屋软装', avatar: REAL_MINIMALIST_PHOTOS.bedroom1 },
  { id: 3, name: '周明远', title: '全屋柜体与智能灯光总工', years: 11, projects: 420, specialty: '玻璃衣帽间 / 岛台橱柜 / 智能光影', avatar: REAL_MINIMALIST_PHOTOS.wardrobe2 }
];

export const LEGAL_DOCUMENTS: Record<string, { title: string; version: string; effectiveDate: string; content: string }> = {
  user_agreement: {
    title: 'Aikstar 极简家具用户服务协议',
    version: 'v1.0',
    effectiveDate: '2026-01-01',
    content: '本协议由您与艾克星极简家居科技有限公司（品牌：Aikstar 极简家具）共同缔结。您在使用本官网、H5、微信小程序、微信公众号及移动端 App 浏览极简家具、使用在线高定选配器、预约免费量尺或下单购买服务前，请审慎阅读并充分理解各条款。平台支持后台配置纯展示模式或在线下单模式，涉及商品定制价格、环保指标及配送范围均以最终确认的定制确认单为准。'
  },
  privacy_policy: {
    title: 'Aikstar 极简家具隐私保护政策',
    version: 'v1.0',
    effectiveDate: '2026-01-01',
    content: '我们严格遵循《中华人民共和国个人信息保护法》。1. 信息收集清单：仅在您预约免费量尺、申领材质小样礼盒、使用短信验证登录或在线下单时，收集必要的称呼、手机号、城市/地址与户型需求。2. 数据脱敏与安全：后台默认对客户手机号执行脱敏展示，敏感密钥采用 AES-256 加密。3. 第三方 SDK 清单：华为云短信/OBS、微信开放平台 SDK（如开启支付/登录）、支付宝 SDK（如开启支付）。4. 账号注销与撤回授权：您可随时在「我的-设置-注销账号」或致电 400-888-2026 申请删除全部个人数据。'
  },
  custom_service_terms: {
    title: '家具定制服务协议、行业国标与退换货规则',
    version: 'v1.0',
    effectiveDate: '2026-01-01',
    content: '1. 国家与行业执行标准：人造板甲醛释放量严格执行 GB/T 39600-2021（主推 ENF 级 ≤ 0.025mg/m³）；家具中有害物质限量符合 GB 18584-2024；沙发与床垫符合 QB/T 1952.1/.2；木质及金属家具符合 GB/T 3324 / GB/T 3325。2. 质保承诺：主体框架 3 年质保，五金配件 1 年质保（百隆/海蒂诗按品牌质保标准执行）。3. 公差与退换说明：标准成品支持 7 天无理由退换（未影响二次销售）；非标定制家具经客户确认图纸并进入工厂开料生产后，非质量问题不支持无理由退换；天然实木/奢石纹理存在自然差异，软体家具手工测量允许 ±2~3cm 行业合理公差。'
  }
};
