import axios from "axios";
import { createHmac } from "crypto";
import {
  NotificationConfigs,
  DingTalkConfig,
  TelegramConfig,
  BarkConfig,
} from "../types";
import { Logger } from "../utils/logger";

/**
 * 通知服务类
 * 支持钉钉、Telegram、Bark 等多种通知方式
 */
export class NotificationService {
  /**
   * 发送通知消息到所有配置的渠道
   * @param configs 通知配置
   * @param message 消息内容
   * @param options 额外选项
   */
  static async sendMessage(
    configs: NotificationConfigs,
    message: string,
    options: { messageType?: string } = {}
  ): Promise<void> {
    if (!message.trim()) {
      return;
    }

    // 并行发送到所有通知渠道
    const promises = [
      this.sendDingTalkMessage(configs.dingtalk, message, options),
      this.sendTelegramMessage(configs.telegram, message, options),
      this.sendBarkMessage(configs.bark, message, options),
    ];

    // 等待所有通知发送完成，但不阻塞程序
    await Promise.allSettled(promises);
  }

  /**
   * 发送钉钉消息
   * @param config 钉钉配置
   * @param message 消息内容
   * @param options 额外选项
   */
  private static async sendDingTalkMessage(
    config: DingTalkConfig,
    message: string,
    options: { messageType?: string } = {}
  ): Promise<void> {
    try {
      if (!config.access_token || !config.secret_key) {
        return;
      }

      const timestamp = Date.now().toString();
      const stringToSign = `${timestamp}\n${config.secret_key}`;
      const hmac = createHmac("sha256", config.secret_key);
      hmac.update(stringToSign);
      const sign = encodeURIComponent(hmac.digest("base64"));

      const url = "https://oapi.dingtalk.com/robot/send";
      const params = {
        access_token: config.access_token,
        timestamp,
        sign,
      };

      const data = {
        msgtype: options.messageType || "text",
        text: {
          content: message,
        },
      };

      const response = await axios.post(url, data, {
        params,
        headers: { "Content-Type": "application/json" },
        timeout: 10000,
      });

      Logger.log(`钉钉发送消息状态码：${response.status}`);
    } catch (error) {
      Logger.error(`钉钉消息发送失败：${error}`);
    }
  }

  /**
   * 发送 Telegram 消息
   * @param config Telegram 配置
   * @param message 消息内容
   * @param options 额外选项
   */
  private static async sendTelegramMessage(
    config: TelegramConfig,
    message: string,
    options: { messageType?: string } = {}
  ): Promise<void> {
    try {
      if (!config.bot_token || !config.chat_id) {
        return;
      }

      const url = `https://api.telegram.org/bot${config.bot_token}/sendMessage`;
      const data = {
        chat_id: config.chat_id,
        text: message,
      };

      const axiosConfig: any = {
        headers: { "Content-Type": "application/json" },
        timeout: 10000,
      };

      // 如果配置了代理
      if (config.http_proxy) {
        // 注意：这里简化处理，实际项目中可能需要更复杂的代理配置
        axiosConfig.proxy = {
          protocol: "http",
          host: config.http_proxy.split(":")[1]?.replace("//", ""),
          port: parseInt(config.http_proxy.split(":")[2] || "8080"),
        };
      }

      const response = await axios.post(url, data, axiosConfig);
      Logger.log(`Telegram发送消息状态码：${response.status}`);
    } catch (error) {
      Logger.error(`Telegram消息发送失败：${error}`);
    }
  }

  /**
   * 发送 Bark 消息
   * @param config Bark 配置
   * @param message 消息内容
   * @param options 额外选项
   */
  private static async sendBarkMessage(
    config: BarkConfig,
    message: string,
    options: { messageType?: string } = {}
  ): Promise<void> {
    try {
      if (!config.url) {
        return;
      }

      const encodedMessage = encodeURIComponent(message);
      const url = `${config.url.replace(/\/$/, "")}/${encodedMessage}`;

      // 过滤掉 null 值的查询参数
      const queryParams: Record<string, string> = {};
      Object.entries(config.query_parameters).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          queryParams[key] = value;
        }
      });

      const response = await axios.post(url, null, {
        params: queryParams,
        timeout: 10000,
      });

      Logger.log(`Bark发送消息状态码：${response.status}`);
    } catch (error) {
      Logger.error(`Bark消息发送失败：${error}`);
    }
  }
}
