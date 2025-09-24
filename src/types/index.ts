/**
 * 苹果商店监控系统类型定义
 */

/** 钉钉通知配置 */
export interface DingTalkConfig {
  access_token: string;
  secret_key: string;
}

/** Telegram 通知配置 */
export interface TelegramConfig {
  bot_token: string;
  chat_id: string;
  http_proxy: string;
}

/** Bark 通知配置 */
export interface BarkConfig {
  url: string;
  query_parameters: {
    url?: string | null;
    isArchive?: string | null;
    group?: string | null;
    icon?: string | null;
    automaticallyCopy?: string | null;
    copy?: string | null;
  };
}

/** 通知配置 */
export interface NotificationConfigs {
  dingtalk: DingTalkConfig;
  telegram: TelegramConfig;
  bark: BarkConfig;
}

/** 产品信息：[分类, 产品名称] */
export type ProductInfo = [string, string];

/** 监控配置 */
export interface MonitorConfig {
  selected_products: Record<string, ProductInfo>;
  selected_area: string;
  exclude_stores: string[];
  notification_configs: NotificationConfigs;
  scan_interval: number;
  alert_exception: boolean;
}

/** 店铺可用性信息 */
export interface PartAvailability {
  pickupSearchQuote: string;
  pickupDisplay: string;
  messageTypes: {
    regular: {
      storePickupProductTitle: string;
    };
  };
}

/** 店铺信息 */
export interface StoreInfo {
  storeName: string;
  storeNumber: string;
  retailStore: {
    address: {
      street: string;
    };
  };
  partsAvailability: Record<string, PartAvailability>;
}

/** Apple API 响应 */
export interface AppleApiResponse {
  body: {
    content: {
      pickupMessage: {
        stores: StoreInfo[];
      };
    };
  };
}

/** 地址查询响应 */
export interface AddressLookupResponse {
  body: {
    state?: {
      data: Array<{ value: string }>;
    };
    city?: {
      data: Array<{ value: string }>;
    };
    district?: {
      data: Array<{ value: string }>;
    };
    provinceCityDistrict?: string;
  };
}

/** 可用商品信息 */
export interface AvailableItem {
  storeName: string;
  productCode: string;
  productTitle: string;
}
