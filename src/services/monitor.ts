import { MonitorConfig, AvailableItem, StoreInfo } from "../types";
import { AppleApiService } from "./apple-api";
import { NotificationService } from "./notification";
import { Logger } from "../utils/logger";

/**
 * 苹果商店监控服务类
 * 核心监控逻辑，负责定期检查产品可用性并发送通知
 */
export class MonitorService {
  private config: MonitorConfig;
  private scanCount: number = 0;
  private lastExactlyHour: number = -1;
  private isRunning: boolean = false;

  constructor(config: MonitorConfig) {
    this.config = config;
  }

  /**
   * 开始监控
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      Logger.warn("监控已在运行中");
      return;
    }

    this.isRunning = true;
    await this.initialize();
    await this.runMonitorLoop();
  }

  /**
   * 停止监控
   */
  stop(): void {
    this.isRunning = false;
    Logger.log("监控已停止");
  }

  /**
   * 初始化监控
   */
  private async initialize(): Promise<void> {
    const productsInfo: string[] = [];
    Object.entries(this.config.selected_products).forEach(
      ([code, [category, name]], index) => {
        productsInfo.push(`【${index}】${category} ${name}`);
      }
    );

    const message = [
      "准备开始监测，商品信息如下：",
      ...productsInfo,
      `取货区域：${this.config.selected_area}`,
      `扫描频次：${this.config.scan_interval}秒/次`,
    ].join("\n");

    Logger.log(message);
    await NotificationService.sendMessage(
      this.config.notification_configs,
      message
    );
  }

  /**
   * 监控主循环
   */
  private async runMonitorLoop(): Promise<void> {
    while (this.isRunning) {
      try {
        this.scanCount++;
        const availableItems = await this.scanStores();

        if (availableItems.length > 0) {
          await this.handleAvailableItems(availableItems);
          // 有货时短暂休息后继续扫描
          await this.sleep(5000);
        } else {
          await this.handleNoStock();
        }

        // 检查是否需要发送状态通知
        await this.checkStatusNotification();
      } catch (error) {
        await this.handleScanError(error as Error);
      }
    }
  }

  /**
   * 扫描所有店铺
   * @returns 可用商品列表
   */
  private async scanStores(): Promise<AvailableItem[]> {
    Logger.log(
      `-------------------- 第${this.scanCount}次扫描 --------------------`
    );

    const productCodes = Object.keys(this.config.selected_products);
    const stores = await AppleApiService.checkProductAvailability(
      this.config.selected_area,
      productCodes
    );

    const availableItems: AvailableItem[] = [];

    for (const store of stores) {
      this.logStoreInfo(store, productCodes, availableItems);
    }

    return availableItems;
  }

  /**
   * 记录店铺信息并检查可用性
   * @param store 店铺信息
   * @param productCodes 产品代码列表
   * @param availableItems 可用商品列表（用于收集结果）
   */
  private logStoreInfo(
    store: StoreInfo,
    productCodes: string[],
    availableItems: AvailableItem[]
  ): void {
    const { storeName, storeNumber } = store;

    // 检查是否在排除列表中
    if (this.config.exclude_stores.includes(storeNumber)) {
      console.log(`【${storeName}：已排除】`);
      return;
    }

    console.log(
      "-".repeat(100).slice(0, 100 - storeName.length - 4) + `【${storeName}】`
    );

    // 检查每个产品的可用性
    for (const productCode of productCodes) {
      const availability = store.partsAvailability[productCode];
      if (!availability) continue;

      const { pickupSearchQuote, pickupDisplay } = availability;
      const productTitle =
        availability.messageTypes.regular.storePickupProductTitle;

      console.log(`\t【${pickupSearchQuote}】${productTitle}`);

      // 检查是否可用（今天可取货 或 显示状态不是 unavailable）
      if (
        pickupSearchQuote === "今天可取货" ||
        pickupDisplay !== "unavailable"
      ) {
        availableItems.push({
          storeName,
          productCode,
          productTitle,
        });
      }
    }
  }

  /**
   * 处理有可用商品的情况
   * @param availableItems 可用商品列表
   */
  private async handleAvailableItems(
    availableItems: AvailableItem[]
  ): Promise<void> {
    const separator = ">";
    console.log(`命中货源，请注意 ${separator.repeat(80)}`);
    Logger.log("以下直营店预约可用：");

    const messages: string[] = [];
    for (const item of availableItems) {
      const message = `【${item.storeName}】 ${item.productTitle}`;
      messages.push(message);
      console.log(`【${item.storeName}】${item.productTitle}`);
    }

    console.log(`命中货源，请注意 ${separator.repeat(80)}`);

    const notificationMessage = Logger.timeTitle(
      `第${this.scanCount}次扫描到直营店有货，信息如下：\n${messages.join(
        "\n"
      )}`
    );

    await NotificationService.sendMessage(
      this.config.notification_configs,
      notificationMessage
    );
  }

  /**
   * 处理无库存的情况
   */
  private async handleNoStock(): Promise<void> {
    // 随机间隔时间，避免被封IP
    const minInterval = Math.floor(this.config.scan_interval / 2);
    const maxInterval = this.config.scan_interval * 2;
    const interval = Math.max(
      Math.floor(Math.random() * (maxInterval - minInterval + 1)) + minInterval,
      5
    );

    Logger.log(`${interval}秒后进行第${this.scanCount + 1}次尝试...`);
    await this.sleep(interval * 1000);
  }

  /**
   * 处理扫描错误
   * @param error 错误对象
   */
  private async handleScanError(error: Error): Promise<void> {
    Logger.error(error);

    const currentHour = new Date().getHours();
    // 6:00 ~ 23:00 才发送异常消息
    if (this.config.alert_exception && currentHour >= 6 && currentHour <= 23) {
      const errorMessage = Logger.timeTitle(
        `第${this.scanCount}次扫描出现异常：${error.message}`
      );
      await NotificationService.sendMessage(
        this.config.notification_configs,
        errorMessage
      );
    }
  }

  /**
   * 检查是否需要发送状态通知（整点通知）
   */
  private async checkStatusNotification(): Promise<void> {
    const currentHour = new Date().getHours();

    // 整点通知，用于阶段性检测应用是否正常
    if (
      this.lastExactlyHour !== currentHour &&
      currentHour >= 6 &&
      currentHour <= 23
    ) {
      const statusMessage = Logger.timeTitle(
        `已扫描${this.scanCount}次，扫描程序运行正常`
      );
      await NotificationService.sendMessage(
        this.config.notification_configs,
        statusMessage
      );
      this.lastExactlyHour = currentHour;
    }
  }

  /**
   * 异步睡眠
   * @param ms 毫秒数
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
