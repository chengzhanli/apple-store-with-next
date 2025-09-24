/**
 * 日志工具类
 */
export class Logger {
  /**
   * 获取当前时间标题
   * @param message 消息内容
   * @returns 带时间戳的消息
   */
  static timeTitle(message: string): string {
    const now = new Date();
    const timeStr = now.toLocaleTimeString("zh-CN", { hour12: false });
    return `[${timeStr}] ${message}`;
  }

  /**
   * 输出日志
   * @param message 消息内容
   */
  static log(message: string): void {
    console.log(this.timeTitle(message));
  }

  /**
   * 输出错误日志
   * @param error 错误对象或消息
   */
  static error(error: Error | string): void {
    const message = error instanceof Error ? error.message : error;
    console.error(this.timeTitle(`错误：${message}`));
  }

  /**
   * 输出警告日志
   * @param message 警告消息
   */
  static warn(message: string): void {
    console.warn(this.timeTitle(`警告：${message}`));
  }
}
