-- ==============================================================================
-- Aikstar 极简家具全渠道数字化平台 — MySQL 8.0 生产级数据库结构
-- 参考标准：林氏木业全渠道新零售 + 一线大厂合规与安全规范
-- 设计原则：媒体字段严禁硬编码域名，全部存相对路径，由网关结合动态域名拼接
-- ==============================================================================

CREATE DATABASE IF NOT EXISTS `aikstar_furniture`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `aikstar_furniture`;

-- 1. 系统动态站点、域名、合规与交易总开关配置表
CREATE TABLE IF NOT EXISTS `site_settings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `setting_key` VARCHAR(64) NOT NULL COMMENT '配置键（如 domain_config, payment_switch, brand_info, sms_config）',
  `setting_value` JSON NOT NULL COMMENT 'JSON 配置内容',
  `is_encrypted` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否含 AES-256 加密密钥',
  `updated_by` VARCHAR(64) DEFAULT 'system',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_setting_key` (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='站点动态配置中心（含动态域名/收款开关/短信通道/品牌备案）';

-- 2. 空间、极简风格与品类表
CREATE TABLE IF NOT EXISTS `categories` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(64) NOT NULL,
  `name` VARCHAR(64) NOT NULL,
  `type` ENUM('space','style','category') NOT NULL COMMENT 'space空间 / style风格 / category品类',
  `cover_path` VARCHAR(255) DEFAULT NULL COMMENT '相对路径',
  `description` VARCHAR(255) DEFAULT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_cat_code` (`code`),
  KEY `idx_cat_type` (`type`,`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='空间/风格/品类分类体系';

-- 3. 家具商品主表（成品 + 高端定制双模式，含家具国标认证）
CREATE TABLE IF NOT EXISTS `products` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sku_code` VARCHAR(64) NOT NULL,
  `slug` VARCHAR(128) NOT NULL,
  `title` VARCHAR(160) NOT NULL,
  `subtitle` VARCHAR(255) DEFAULT NULL,
  `space_code` VARCHAR(64) NOT NULL COMMENT '所属空间',
  `style_code` VARCHAR(64) NOT NULL COMMENT '极简风格',
  `category_code` VARCHAR(64) NOT NULL COMMENT '家具品类',
  `mode` ENUM('standard','customizable','whole_house','package') NOT NULL DEFAULT 'customizable',
  `base_price` DECIMAL(12,2) NOT NULL COMMENT '基准价或起始价',
  `price_unit` VARCHAR(32) NOT NULL DEFAULT '套' COMMENT '单位：件/套/㎡',
  `deposit_rate` DECIMAL(4,2) NOT NULL DEFAULT 0.30 COMMENT '定制预付定金比例',
  `cover_image` VARCHAR(255) NOT NULL COMMENT '主图相对路径',
  `gallery_images` JSON NOT NULL COMMENT '高清多图数组（相对路径）',
  `videos` JSON NOT NULL COMMENT '多视频数组 [{url, poster, title, duration}]',
  `specs` JSON NOT NULL COMMENT '详细尺寸/工艺参数',
  `standards` JSON NOT NULL COMMENT '关联家具国标与环保标准（ENF/GB18584/QBT1952等）',
  `bespoke_options` JSON DEFAULT NULL COMMENT '高端定制多维选配配置（尺寸/板材/皮料/五金/灯带/铭牌）',
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `share_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `view_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `status` ENUM('published','draft','archived') NOT NULL DEFAULT 'published',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_sku_code` (`sku_code`),
  UNIQUE KEY `uk_slug` (`slug`),
  KEY `idx_space_style` (`space_code`,`style_code`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='极简家具商品与高定主表';

-- 4. 高定材质/板材/面料/五金/色卡全局库
CREATE TABLE IF NOT EXISTS `bespoke_materials` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `group_type` ENUM('board','fabric','stone','hardware','lighting','color') NOT NULL,
  `code` VARCHAR(64) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `origin_brand` VARCHAR(100) DEFAULT NULL COMMENT '供应链品牌（如 EGGER/CLEAF/Blum）',
  `eco_grade` VARCHAR(64) DEFAULT NULL COMMENT '环保等级（如 ENF ≤ 0.025mg/m³）',
  `price_delta` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `price_unit` VARCHAR(32) DEFAULT '项',
  `swatch_hex` VARCHAR(16) DEFAULT NULL,
  `texture_image` VARCHAR(255) DEFAULT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_mat_code` (`code`),
  KEY `idx_group_type` (`group_type`,`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='高定材质/板材/五金/色卡全局参数库';

-- 5. 视频逛逛种草流表
CREATE TABLE IF NOT EXISTS `short_videos` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(160) NOT NULL,
  `tags` JSON NOT NULL,
  `video_path` VARCHAR(255) NOT NULL,
  `poster_path` VARCHAR(255) NOT NULL,
  `duration_sec` INT NOT NULL DEFAULT 30,
  `product_id` BIGINT UNSIGNED DEFAULT NULL COMMENT '左下角挂载商品ID',
  `likes_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `shares_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_product_id` (`product_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='全端沉浸式短视频种草流';

-- 6. 产品展览馆表（线上数字展厅 + 线下展会）
CREATE TABLE IF NOT EXISTS `exhibitions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(160) NOT NULL,
  `type` ENUM('digital','offline') NOT NULL COMMENT 'digital线上数字展厅 / offline线下展会',
  `cover_image` VARCHAR(255) NOT NULL,
  `vr_tour_url` VARCHAR(255) DEFAULT NULL COMMENT '720°全景展厅链接',
  `video_path` VARCHAR(255) DEFAULT NULL,
  `location` VARCHAR(160) DEFAULT NULL,
  `booth_no` VARCHAR(64) DEFAULT NULL,
  `start_date` DATE DEFAULT NULL,
  `end_date` DATE DEFAULT NULL,
  `summary` TEXT,
  `status` ENUM('upcoming','ongoing','ended') NOT NULL DEFAULT 'ongoing',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='官网产品展览馆与国内外展会';

-- 7. 全球供应链与战略合作伙伴表
CREATE TABLE IF NOT EXISTS `partners` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `english_name` VARCHAR(120) DEFAULT NULL,
  `category` ENUM('supply_chain','real_estate','design_studio','cloud_tech') NOT NULL,
  `country` VARCHAR(64) DEFAULT NULL,
  `logo_path` VARCHAR(255) DEFAULT NULL,
  `highlight` VARCHAR(255) NOT NULL COMMENT '合作亮点与品质背书',
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='全球供应链与战略合作伙伴';

-- 8. 定制预约量尺 / 材质小样礼盒 / 招商 / 观展线索 CRM 表
CREATE TABLE IF NOT EXISTS `crm_leads` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `lead_no` VARCHAR(32) NOT NULL,
  `lead_type` ENUM('measure','bespoke_plan','sample_box','exhibition_vip','franchise','contact') NOT NULL,
  `customer_name` VARCHAR(64) NOT NULL,
  `phone` VARCHAR(32) NOT NULL COMMENT '后端展示自动脱敏，明文访问写审计日志',
  `city` VARCHAR(64) DEFAULT NULL,
  `area_sqm` VARCHAR(32) DEFAULT NULL,
  `style_preference` VARCHAR(64) DEFAULT NULL,
  `bespoke_snapshot` JSON DEFAULT NULL COMMENT '关联高定选配参数与预估价快照',
  `source_channel` VARCHAR(64) DEFAULT 'web' COMMENT '来源终端：web/h5/miniapp/app/mp',
  `referrer_id` VARCHAR(64) DEFAULT NULL COMMENT '一键分享裂变追踪人ID',
  `assigned_designer` VARCHAR(64) DEFAULT NULL,
  `status` ENUM('new','contacted','measured','designing','quoted','won','lost') NOT NULL DEFAULT 'new',
  `remark` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_lead_no` (`lead_no`),
  KEY `idx_status_created` (`status`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='全渠道预约量尺与商务线索 CRM';

-- 9. 可开关在线订单与多通道支付表（小程序/H5/App 支持全款与定金）
CREATE TABLE IF NOT EXISTS `orders` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_no` VARCHAR(40) NOT NULL,
  `user_phone` VARCHAR(32) NOT NULL,
  `customer_name` VARCHAR(64) NOT NULL,
  `shipping_address` VARCHAR(255) DEFAULT NULL,
  `order_mode` ENUM('full_payment','custom_deposit') NOT NULL DEFAULT 'custom_deposit',
  `total_amount` DECIMAL(12,2) NOT NULL,
  `payable_amount` DECIMAL(12,2) NOT NULL COMMENT '本次应付金额（全款或定金）',
  `pay_channel` ENUM('wechat','alipay','third_party','offline') DEFAULT NULL,
  `third_party_trade_no` VARCHAR(128) DEFAULT NULL,
  `items_snapshot` JSON NOT NULL,
  `status` ENUM('pending_pay','paid_deposit','in_production','shipping','completed','cancelled','refunded') NOT NULL DEFAULT 'pending_pay',
  `production_node` VARCHAR(64) DEFAULT '待确认图纸' COMMENT '工厂生产透明化追踪节点',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `paid_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_order_no` (`order_no`),
  KEY `idx_phone_status` (`user_phone`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='小程序/H5 在线订单与定金收款表';

-- 10. 全端应用与分发下载中心表（App APK/IPA、小程序、H5、公众号）
CREATE TABLE IF NOT EXISTS `app_distributions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `platform` ENUM('android','ios','miniapp','h5','wechat_mp') NOT NULL,
  `version` VARCHAR(32) NOT NULL DEFAULT '1.0.0',
  `build_number` INT NOT NULL DEFAULT 100,
  `package_path` VARCHAR(255) DEFAULT NULL COMMENT 'APK/IPA/H5静态包/小程序构建包相对路径',
  `qrcode_path` VARCHAR(255) DEFAULT NULL COMMENT '太阳码/关注码/下载二维码相对路径',
  `external_store_url` VARCHAR(255) DEFAULT NULL,
  `force_update` TINYINT(1) NOT NULL DEFAULT 0,
  `release_notes` TEXT,
  `download_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_platform` (`platform`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='全端应用安装包与二维码分发下载中心';

-- 11. 短信验证码与企业/第三方通道发送日志表
CREATE TABLE IF NOT EXISTS `sms_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `phone` VARCHAR(32) NOT NULL,
  `scene` ENUM('login','measure','order','security','notify') NOT NULL,
  `provider` VARCHAR(32) NOT NULL COMMENT 'huawei/aliyun/tencent/third_party/mock',
  `code_hash` VARCHAR(128) DEFAULT NULL,
  `client_ip` VARCHAR(64) DEFAULT NULL,
  `status` ENUM('sent','failed','verified') NOT NULL DEFAULT 'sent',
  `provider_msg_id` VARCHAR(128) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_phone_scene` (`phone`,`scene`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='企业及第三方短信验证与风控日志';

-- 12. 大厂法务合规协议表（版本留痕）
CREATE TABLE IF NOT EXISTS `legal_documents` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `doc_type` ENUM('user_agreement','privacy_policy','custom_service_terms','quality_standards') NOT NULL,
  `title` VARCHAR(120) NOT NULL,
  `version` VARCHAR(32) NOT NULL DEFAULT 'v1.0',
  `content_md` LONGTEXT NOT NULL,
  `effective_date` DATE NOT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_doc_type` (`doc_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户协议/隐私政策/定制退换货协议/行业国标声明';

-- 13. RBAC 管理员与操作审计日志表（脱敏访问追踪）
CREATE TABLE IF NOT EXISTS `admin_audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `operator_name` VARCHAR(64) NOT NULL,
  `operator_role` ENUM('super_admin','operator','store_manager','designer','finance') NOT NULL,
  `action` VARCHAR(100) NOT NULL,
  `target_resource` VARCHAR(128) DEFAULT NULL,
  `client_ip` VARCHAR(64) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='大厂级后台安全与敏感数据访问审计日志';
