-- ==============================================================================
-- Aikstar 极简家具 — 初始化预设种子数据（开箱即用）
-- 包含：动态域名(aikstar.cn)、可开关支付、华为云短信、6大空间、5大极简风格、
--      高定材质参数库、产品展览、全球供应链合作伙伴、全端分发与法务协议
-- 注：24款极简家具完整商品由 API 启动种子脚本自动幂等灌入，避免 JSON 重复维护
-- ==============================================================================

USE `aikstar_furniture`;

-- 1. 站点动态域名、品牌合规、支付总开关与短信通道默认配置
INSERT INTO `site_settings` (`setting_key`, `setting_value`) VALUES
('domain_config', JSON_OBJECT(
  'primaryDomain', 'aikstar.cn',
  'wwwDomain', 'www.aikstar.cn',
  'apiDomain', 'api.aikstar.cn',
  'adminDomain', 'admin.aikstar.cn',
  'mediaDomain', 'media.aikstar.cn',
  'protocol', 'https'
)),
('brand_info', JSON_OBJECT(
  'brandName', 'Aikstar 极简家具',
  'englishName', 'AIKSTAR MINIMALIST HOME',
  'slogan', '少即是多 · 极简整家高端定制',
  'companyName', '艾克星极简家居科技有限公司',
  'copyright', '© 2026 Aikstar 极简家具 版权所有',
  'icpNumber', '粤ICP备2026000001号',
  'policeRecord', '粤公网安备44060602000001号',
  'version', 'v1.0.0',
  'hotline', '400-888-2026',
  'serviceHours', '09:00 - 22:00（全年无休）',
  'email', 'contact@aikstar.cn',
  'address', '中国·佛山顺德乐从国际极简美学展厅 A座 1-3F'
)),
('payment_config', JSON_OBJECT(
  'enableOnlinePayment', false,
  'enableMiniappPayment', true,
  'enableH5Payment', true,
  'enableAppPayment', true,
  'defaultDepositRate', 0.3,
  'channels', JSON_ARRAY(
    JSON_OBJECT('code', 'wechat', 'name', '微信支付 (官方直连 V3)', 'enabled', true),
    JSON_OBJECT('code', 'alipay', 'name', '支付宝 (H5 / App 支付)', 'enabled', true),
    JSON_OBJECT('code', 'third_party', 'name', '第三方聚合收款 (拉卡拉/汇付/易宝)', 'enabled', false)
  )
)),
('sms_config', JSON_OBJECT(
  'activeProvider', 'huawei',
  'backupProvider', 'third_party',
  'signature', 'Aikstar极简家具',
  'cooldownSeconds', 60,
  'dailyLimitPerPhone', 10,
  'requireCaptcha', true
))
ON DUPLICATE KEY UPDATE `setting_value` = VALUES(`setting_value`);

-- 2. 6 大空间与 5 大极简美学风格
INSERT INTO `categories` (`code`, `name`, `type`, `description`, `sort_order`) VALUES
('living', '客厅空间', 'space', '意式极简模块沙发、岩板茶几、悬空电视墙', 1),
('bedroom', '卧室空间', 'space', '悬浮软包床、实木极简床、护脊床垫', 2),
('dining', '餐厅空间', 'space', '进口岩板/奢石餐桌、极简马鞍皮餐椅、餐边柜', 3),
('study', '书房空间', 'space', '极简电动升降书桌、满墙极简书柜、人体工学椅', 4),
('whole_house', '全屋定制', 'space', '一门到顶免拉手衣柜、金属玻璃衣帽间、岛台橱柜', 5),
('entryway', '玄关与阳台', 'space', '入户收纳玄关柜、极简换鞋凳、阳台家政柜', 6),
('italian_minimal', '意式极简', 'style', '建筑感线条、低饱和度高级灰与头层牛皮质感', 1),
('modern_minimal', '现代极简', 'style', '克制纯粹、功能与美学的黄金平衡', 2),
('cream_minimal', '奶油极简', 'style', '微暖石灰白、柔和弧线与治愈松弛感', 3),
('wabi_wood', '侘寂原木', 'style', '天然白蜡木/胡桃木肌理，自然静谧', 4),
('light_luxury', '轻奢极简', 'style', '天然奢石、拉丝金属与嵌入式氛围灯带', 5)
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

-- 3. 高定材质/板材/皮料/五金/灯带/12色卡全局参数库
INSERT INTO `bespoke_materials` (`group_type`, `code`, `name`, `origin_brand`, `eco_grade`, `price_delta`, `price_unit`, `swatch_hex`, `sort_order`) VALUES
('board', 'enf_particle', 'ENF 级实木颗粒板', '万华生态', 'GB/T 39600 ENF (≤0.025mg/m³)', 0, '㎡', '#E5DEC9', 1),
('board', 'enf_multilayer', 'ENF 级多层实木板', 'Aikstar 严选', 'GB/T 39600 ENF (≤0.025mg/m³)', 200, '㎡', '#D8CCB8', 2),
('board', 'egger_eu', '奥地利原装爱格板 EGGER', 'EGGER 奥地利', '欧标 F4星 / ENF 级', 450, '㎡', '#CFC7BC', 3),
('board', 'cleaf_it', '意大利可丽芙 CLEAF 同步对纹板', 'CLEAF 意大利', '欧标环保同步浮雕', 780, '㎡', '#B5A898', 4),
('board', 'walnut_veneer', '北美黑胡桃天然木皮烤漆', 'Aikstar 高定工坊', '水性环保漆 / ENF 级', 1280, '㎡', '#5E4636', 5),
('fabric', 'tech_catproof', '纳米防猫抓科技布', 'Aikstar 实验室', '耐磨 100,000+ 转', 0, '件', '#F3EFE8', 1),
('fabric', 'belgium_chenille', '比利时进口雪尼尔混纺', 'Bru Textiles', 'OEKO-TEX 婴幼儿级', 300, '件', '#E8E2D7', 2),
('fabric', 'italy_nappa', '意大利进口头层纳帕牛皮', 'Mastrotto 意大利', '植鞣环保头层牛皮', 2200, '件', '#C19A72', 3),
('fabric', 'italy_saddle', '意式手工马鞍皮 / 油蜡皮', '意大利托斯卡纳工坊', '全粒面奢品皮料', 3800, '件', '#7A5438', 4),
('hardware', 'std_softclose', '标准静音阻尼五金', 'Aikstar 标配', '5万次开合测试', 0, '套', '#999999', 1),
('hardware', 'blum_austria', '奥地利百隆 Blum 全套阻尼五金', 'Blum 奥地利', '20万次终身顺滑质保', 680, '套', '#555555', 2),
('hardware', 'hettich_de', '德国海蒂诗 Hettich 隐形滑轨套装', 'Hettich 德国', '德系精工静音承重', 760, '套', '#333333', 3),
('lighting', 'no_light', '无嵌入式灯带', '-', '-', 0, '米', '#EEEEEE', 1),
('lighting', 'smart_led', '2700K-4000K 智能感应线性灯带 (米家/HomeKit)', 'Aikstar 智能光影', 'Ra≥95 高显色无频闪', 260, '米', '#E8C58E', 2),
('color', 'cream_white', '奶油白', 'Aikstar 色卡', '哑光抗指纹', 0, '项', '#F3EFE8', 1),
('color', 'limestone', '石灰暖白', 'Aikstar 色卡', '微水泥质感', 0, '项', '#E9E5DC', 2),
('color', 'elephant_grey', '大象灰', 'Aikstar 色卡', '意式经典', 0, '项', '#CFCBC4', 3),
('color', 'space_grey', '太空高级灰', 'Aikstar 色卡', 'PET 肤感', 0, '项', '#8F8D88', 4),
('color', 'morandi_olive', '莫兰迪橄榄', 'Aikstar 色卡', '低饱和美学', 0, '项', '#7E8477', 5),
('color', 'caramel_brown', '焦糖棕', 'Aikstar 色卡', '头层牛皮色', 0, '项', '#C19A72', 6),
('color', 'black_walnut', '北美黑胡桃', 'Aikstar 色卡', '天然直纹', 0, '项', '#5C4434', 7),
('color', 'minimal_charcoal', '极简炭黑', 'Aikstar 色卡', '建筑感深色', 0, '项', '#2B2B2B', 8)
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

-- 4. 全球供应链与战略合作伙伴预设
INSERT INTO `partners` (`name`, `english_name`, `category`, `country`, `highlight`, `sort_order`) VALUES
('奥地利百隆', 'BLUM', 'supply_chain', '奥地利', '全球顶配家具五金系统，20万次阻尼静音开合认证', 1),
('爱格板', 'EGGER', 'supply_chain', '奥地利', '欧洲原装进口环保饰面板，严守欧标与 ENF 环保标准', 2),
('德国海蒂诗', 'HETTICH', 'supply_chain', '德国', '百年德系精密隐形滑轨与高定收纳五金合作伙伴', 3),
('万华禾香板', 'WANHUA', 'supply_chain', '中国', 'MDI 生态胶零甲醛添加，国家 GB/T 39600 ENF 级认证', 4),
('意大利可丽芙', 'CLEAF', 'supply_chain', '意大利', '米兰同步浮雕饰面板，打造意式高定立体木纹肌理', 5),
('华为云', 'HUAWEI CLOUD', 'cloud_tech', '中国', '全渠道数字中台、OBS 高清媒资、VOD 视频点播与安全底座', 6);

-- 5. 产品展览馆预设
INSERT INTO `exhibitions` (`title`, `type`, `cover_image`, `vr_tour_url`, `location`, `booth_no`, `start_date`, `end_date`, `summary`, `status`) VALUES
('「静谧建筑感」2026 意式极简全屋美学数字展厅', 'digital', '/presets/exhibition-digital.jpg', 'https://www.aikstar.cn/exhibition/vr-2026', '线上 720° 全景展厅 · 全天候开放', 'DIGITAL-01', '2026-01-01', '2026-12-31', '精选 12 套大平层与别墅极简整家实景，展厅内所有沙发、一门到顶衣柜与岩板餐桌均支持点击一键定制选配。', 'ongoing'),
('第 57 届中国（广州）国际家具博览会 CIFF', 'offline', '/presets/exhibition-ciff.jpg', NULL, '广州·广交会展馆 A区', '3.2馆 A08', '2026-03-18', '2026-03-21', 'Aikstar 极简家具携 2026 意式高定衣帽间与云朵模块化沙发重磅参展，预约可免费领取 VIP 观展邀请函与实物材质小样礼盒。', 'upcoming');

-- 6. 全端分发下载中心预设（支持后台直接下载与动态域名联动）
INSERT INTO `app_distributions` (`platform`, `version`, `build_number`, `package_path`, `qrcode_path`, `release_notes`) VALUES
('android', '1.0.0', 100, '/downloads/aikstar-minimal-v1.0.0.apk', '/downloads/qr-android.png', '支持 4K 实景视频流畅预播、高定工作台、线下导购离线画册与一键分享产品海报。'),
('ios', '1.0.0', 100, '/downloads/aikstar-minimal-v1.0.0.ipa', '/downloads/qr-ios.png', '适配 iOS 16+，支持原生一键分享与高定方案追踪。'),
('miniapp', '1.0.0', 100, '/downloads/aikstar-miniapp-dist.zip', '/downloads/qr-miniapp.png', '对标林氏木业小程序体验：视频逛逛挂载商品、高定选配、可开关微信支付下单与一键生成太阳码海报。'),
('h5', '1.0.0', 100, '/downloads/aikstar-h5-static.zip', '/downloads/qr-h5.png', '自适应移动端网站，默认域名 aikstar.cn，支持微信/支付宝/第三方聚合收款开关。'),
('wechat_mp', '1.0.0', 100, '/downloads/wechat-mp-menu.json', '/downloads/qr-wechat-mp.png', '微信公众号服务号：含自定义菜单 JSON 配置、量尺/交付模板消息及门店专属带参渠道码。')
ON DUPLICATE KEY UPDATE `version` = VALUES(`version`);
