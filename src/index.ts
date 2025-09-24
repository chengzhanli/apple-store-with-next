#!/usr/bin/env node

import { Command } from "commander";
import { ConfigCommand } from "./commands/config";
import { ConfigManager } from "./utils/config";
import { MonitorService } from "./services/monitor";
import { Logger } from "./utils/logger";

/**
 * Apple Store 监控系统主程序
 *
 * 支持的命令：
 * - config: 配置监控参数
 * - start: 开始监控
 */

const program = new Command();

// 程序信息
program
  .name("apple-store-monitor")
  .description("Apple Store 产品库存监控工具")
  .version("1.0.0");

// config 命令 - 配置监控参数
program
  .command("config")
  .description("配置监控参数（产品、地址、通知等）")
  .action(async () => {
    try {
      await ConfigCommand.execute();
    } catch (error) {
      Logger.error(`配置失败：${error}`);
      process.exit(1);
    }
  });

// start 命令 - 开始监控
program
  .command("start")
  .description("开始监控Apple Store产品库存")
  .action(async () => {
    try {
      // 加载配置
      const config = ConfigManager.loadConfig();

      // 验证配置
      if (Object.keys(config.selected_products).length === 0) {
        Logger.error("未配置监控产品，请先运行 config 命令");
        process.exit(1);
      }

      if (!config.selected_area) {
        Logger.error("未配置取货地址，请先运行 config 命令");
        process.exit(1);
      }

      // 创建监控服务并启动
      const monitor = new MonitorService(config);

      // 处理程序退出信号
      process.on("SIGINT", () => {
        Logger.log("收到退出信号，正在停止监控...");
        monitor.stop();
        process.exit(0);
      });

      process.on("SIGTERM", () => {
        Logger.log("收到终止信号，正在停止监控...");
        monitor.stop();
        process.exit(0);
      });

      // 捕获未处理的异常
      process.on("uncaughtException", (error) => {
        Logger.error(`未捕获的异常：${error.message}`);
        Logger.error(error.stack || "");
        monitor.stop();
        process.exit(1);
      });

      process.on("unhandledRejection", (reason, promise) => {
        Logger.error(`未处理的 Promise 拒绝：${reason}`);
        console.error("Promise:", promise);
        monitor.stop();
        process.exit(1);
      });

      // 启动监控
      Logger.log("正在启动Apple Store监控系统...");
      await monitor.start();
    } catch (error) {
      Logger.error(`启动监控失败：${error}`);
      process.exit(1);
    }
  });

// 默认显示帮助信息
if (process.argv.length <= 2) {
  program.help();
}

// 解析命令行参数
program.parse();
