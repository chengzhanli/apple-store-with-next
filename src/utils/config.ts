import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";
import { MonitorConfig } from "../types";

/**
 * 配置管理工具类
 */
export class ConfigManager {
  private static readonly CONFIG_FILE = "apple_store_monitor_configs.json";

  /**
   * 加载监控配置
   * @returns 监控配置对象
   */
  static loadConfig(): MonitorConfig {
    const configPath = join(process.cwd(), this.CONFIG_FILE);

    if (!existsSync(configPath)) {
      throw new Error(
        `配置文件不存在：${configPath}，请先运行 config 命令生成配置`
      );
    }

    try {
      const configData = readFileSync(configPath, "utf-8");
      return JSON.parse(configData) as MonitorConfig;
    } catch (error) {
      throw new Error(`读取配置文件失败：${error}`);
    }
  }

  /**
   * 保存监控配置
   * @param config 监控配置对象
   */
  static saveConfig(config: MonitorConfig): void {
    const configPath = join(process.cwd(), this.CONFIG_FILE);

    try {
      writeFileSync(configPath, JSON.stringify(config, null, 2), "utf-8");
      console.log(`配置已保存到：${configPath}`);
    } catch (error) {
      throw new Error(`保存配置文件失败：${error}`);
    }
  }

  /**
   * 创建默认配置模板
   * @returns 默认配置对象
   */
  static createDefaultConfig(): MonitorConfig {
    return {
      selected_products: {},
      selected_area: "",
      exclude_stores: [],
      notification_configs: {
        dingtalk: {
          access_token: "",
          secret_key: "",
        },
        telegram: {
          bot_token: "",
          chat_id: "",
          http_proxy: "",
        },
        bark: {
          url: "",
          query_parameters: {
            url: null,
            isArchive: null,
            group: null,
            icon: null,
            automaticallyCopy: null,
            copy: null,
          },
        },
      },
      scan_interval: 30,
      alert_exception: false,
    };
  }
}
