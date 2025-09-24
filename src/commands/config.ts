import { prompt } from "enquirer";
import { MonitorConfig, ProductInfo } from "../types";
import { ConfigManager } from "../utils/config";
import { AppleApiService } from "../services/apple-api";
import { Logger } from "../utils/logger";

/**
 * 配置命令处理类
 * 负责引导用户完成监控配置的设置
 */
export class ConfigCommand {
  /**
   * 执行配置命令
   */
  static async execute(): Promise<void> {
    try {
      Logger.log("开始配置苹果商店监控系统...");

      const config = ConfigManager.createDefaultConfig();

      // 配置产品
      await this.configureProducts(config);

      // 配置地址
      await this.configureArea(config);

      // 配置排除店铺
      await this.configureExcludeStores(config);

      // 配置通知
      await this.configureNotifications(config);

      // 配置扫描间隔
      await this.configureScanInterval(config);

      // 配置异常告警
      await this.configureAlertException(config);

      // 保存配置
      ConfigManager.saveConfig(config);

      Logger.log(
        "配置完成！使用 npm run monitor 或 node dist/index.js start 开始监控"
      );
    } catch (error) {
      Logger.error(`配置过程中出现错误：${error}`);
      process.exit(1);
    }
  }

  /**
   * 配置要监控的产品
   * @param config 配置对象
   */
  private static async configureProducts(config: MonitorConfig): Promise<void> {
    // 这里简化产品配置，实际项目中可以从 products.json 读取
    // 或者调用苹果API获取产品信息
    const sampleProducts = {
      "iPhone 15 Pro": {
        "256GB": {
          "MG8W4CH/A": "256GB 银色",
          "MG8X4CH/A": "256GB 深空黑色",
          "MG8Y4CH/A": "256GB 天然钛金色",
        },
        "512GB": {
          "MG064CH/A": "512GB 银色",
          "MG074CH/A": "512GB 深空黑色",
          "MG084CH/A": "512GB 天然钛金色",
        },
      },
    };

    Logger.log("配置监控产品...");

    // 简化版本：直接让用户输入产品代码
    const { productCodes } = await prompt<{ productCodes: string }>({
      type: "input",
      name: "productCodes",
      message:
        "请输入要监控的产品代码（多个用逗号分隔，如：MG8W4CH/A,MG064CH/A）:",
      validate: (input: string) => {
        if (!input.trim()) {
          return "请输入至少一个产品代码";
        }
        return true;
      },
    });

    const codes = productCodes
      .split(",")
      .map((code) => code.trim())
      .filter(Boolean);

    for (const code of codes) {
      const { productName } = await prompt<{ productName: string }>({
        type: "input",
        name: "productName",
        message: `请输入产品 ${code} 的名称:`,
        initial: `未知产品 ${code}`,
      });

      const { productCategory } = await prompt<{ productCategory: string }>({
        type: "input",
        name: "productCategory",
        message: `请输入产品 ${code} 的分类:`,
        initial: "iPhone",
      });

      config.selected_products[code] = [productCategory, productName];
    }

    Logger.log(`已配置 ${codes.length} 个产品`);
  }

  /**
   * 配置取货地址
   * @param config 配置对象
   */
  private static async configureArea(config: MonitorConfig): Promise<void> {
    Logger.log("配置取货地址...");

    try {
      // 获取省份列表
      const stateResponse = await AppleApiService.getAddressLookup();
      const states = stateResponse.body.state?.data || [];

      if (states.length === 0) {
        throw new Error("无法获取省份信息");
      }

      const { selectedState } = await prompt<{ selectedState: string }>({
        type: "select",
        name: "selectedState",
        message: "选择省份:",
        choices: states.map((state) => ({
          name: state.value,
          value: state.value,
        })),
      });

      // 获取城市列表
      const cityResponse = await AppleApiService.getAddressLookup({
        state: selectedState,
      });
      const cities = cityResponse.body.city?.data || [];

      const { selectedCity } = await prompt<{ selectedCity: string }>({
        type: "select",
        name: "selectedCity",
        message: "选择城市:",
        choices: cities.map((city) => ({
          name: city.value,
          value: city.value,
        })),
      });

      // 获取区域列表
      const districtResponse = await AppleApiService.getAddressLookup({
        state: selectedState,
        city: selectedCity,
      });
      const districts = districtResponse.body.district?.data || [];

      const { selectedDistrict } = await prompt<{ selectedDistrict: string }>({
        type: "select",
        name: "selectedDistrict",
        message: "选择区域:",
        choices: districts.map((district) => ({
          name: district.value,
          value: district.value,
        })),
      });

      // 获取完整地址
      const finalResponse = await AppleApiService.getAddressLookup({
        state: selectedState,
        city: selectedCity,
        district: selectedDistrict,
      });

      config.selected_area =
        finalResponse.body.provinceCityDistrict ||
        `${selectedState} ${selectedCity} ${selectedDistrict}`;

      Logger.log(`已选择取货地址：${config.selected_area}`);
    } catch (error) {
      Logger.error(`配置地址失败：${error}`);

      // 降级处理：手动输入地址
      const { manualArea } = await prompt<{ manualArea: string }>({
        type: "input",
        name: "manualArea",
        message:
          "自动获取地址失败，请手动输入取货地址（如：北京 北京 朝阳区）:",
        validate: (input: string) => (input.trim() ? true : "地址不能为空"),
      });

      config.selected_area = manualArea.trim();
    }
  }

  /**
   * 配置排除的店铺
   * @param config 配置对象
   */
  private static async configureExcludeStores(
    config: MonitorConfig
  ): Promise<void> {
    Logger.log("获取附近店铺信息...");

    try {
      const productCodes = Object.keys(config.selected_products);
      if (productCodes.length === 0) {
        return;
      }

      const stores = await AppleApiService.checkProductAvailability(
        config.selected_area,
        [productCodes[0]] // 只用第一个产品获取店铺列表
      );

      if (stores.length === 0) {
        Logger.log("该地区暂无可用店铺");
        return;
      }

      console.log("\n附近的 Apple Store:");
      stores.forEach((store, index) => {
        console.log(
          `[${index}] ${store.storeName}，地址：${store.retailStore.address.street}`
        );
      });

      const { excludeIndexes } = await prompt<{ excludeIndexes: string }>({
        type: "input",
        name: "excludeIndexes",
        message:
          "输入要排除的店铺序号（多个用逗号分隔，直接回车表示不排除任何店铺）:",
        initial: "",
      });

      if (excludeIndexes.trim()) {
        const indexes = excludeIndexes
          .split(",")
          .map((idx) => parseInt(idx.trim()))
          .filter((idx) => !isNaN(idx) && idx >= 0 && idx < stores.length);

        config.exclude_stores = indexes.map((idx) => stores[idx].storeNumber);

        const excludedNames = indexes.map((idx) => stores[idx].storeName);
        Logger.log(`已排除店铺：${excludedNames.join("、")}`);
      }
    } catch (error) {
      Logger.error(`获取店铺信息失败：${error}`);
    }
  }

  /**
   * 配置通知设置
   * @param config 配置对象
   */
  private static async configureNotifications(
    config: MonitorConfig
  ): Promise<void> {
    Logger.log("配置通知设置...");

    // 配置钉钉
    const { enableDingTalk } = await prompt<{ enableDingTalk: boolean }>({
      type: "confirm",
      name: "enableDingTalk",
      message: "是否配置钉钉通知?",
      initial: false,
    });

    if (enableDingTalk) {
      const dingTalkConfig = await prompt<{
        access_token: string;
        secret_key: string;
      }>([
        {
          type: "input",
          name: "access_token",
          message: "输入钉钉机器人 Access Token:",
        },
        {
          type: "input",
          name: "secret_key",
          message: "输入钉钉机器人 Secret Key:",
        },
      ]);

      config.notification_configs.dingtalk = dingTalkConfig;
    }

    // 配置 Telegram
    const { enableTelegram } = await prompt<{ enableTelegram: boolean }>({
      type: "confirm",
      name: "enableTelegram",
      message: "是否配置 Telegram 通知?",
      initial: false,
    });

    if (enableTelegram) {
      const telegramConfig = await prompt<{
        bot_token: string;
        chat_id: string;
        http_proxy?: string;
      }>([
        {
          type: "input",
          name: "bot_token",
          message: "输入 Telegram 机器人 Token:",
        },
        {
          type: "input",
          name: "chat_id",
          message: "输入 Telegram Chat ID:",
        },
        {
          type: "input",
          name: "http_proxy",
          message: "输入 HTTP 代理地址（可选）:",
          initial: "",
        },
      ]);

      config.notification_configs.telegram = {
        ...telegramConfig,
        http_proxy: telegramConfig.http_proxy || "",
      };
    }

    // 配置 Bark
    const { enableBark } = await prompt<{ enableBark: boolean }>({
      type: "confirm",
      name: "enableBark",
      message: "是否配置 Bark 通知?",
      initial: false,
    });

    if (enableBark) {
      const { url } = await prompt<{ url: string }>({
        type: "input",
        name: "url",
        message: "输入 Bark URL:",
      });

      config.notification_configs.bark.url = url;
    }
  }

  /**
   * 配置扫描间隔
   * @param config 配置对象
   */
  private static async configureScanInterval(
    config: MonitorConfig
  ): Promise<void> {
    const { scanInterval } = await prompt<{ scanInterval: number }>({
      type: "numeral",
      name: "scanInterval",
      message: "输入扫描间隔时间（秒）:",
      initial: 30,
      min: 5,
      max: 300,
    });

    config.scan_interval = scanInterval;
  }

  /**
   * 配置异常告警
   * @param config 配置对象
   */
  private static async configureAlertException(
    config: MonitorConfig
  ): Promise<void> {
    const { alertException } = await prompt<{ alertException: boolean }>({
      type: "confirm",
      name: "alertException",
      message: "是否在程序异常时发送通知?",
      initial: false,
    });

    config.alert_exception = alertException;
  }
}
