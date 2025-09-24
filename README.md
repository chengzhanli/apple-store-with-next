# Apple Store 监控系统 - TypeScript 版本

这是一个用 TypeScript 重写的 Apple Store 产品库存监控工具，运行在 Node.js 环境下。

## 功能特性

- 🔍 **实时监控**: 定期检查 Apple Store 产品库存状态
- 📱 **多产品支持**: 可同时监控多个产品型号
- 🏪 **多店铺监控**: 自动获取指定区域的所有 Apple Store
- 📢 **多渠道通知**: 支持钉钉、Telegram、Bark 等通知方式
- ⚙️ **灵活配置**: 可自定义扫描间隔、排除店铺等
- 🛡️ **异常处理**: 完善的错误处理和异常告警机制

## 技术栈

- **语言**: TypeScript
- **运行时**: Node.js
- **HTTP 客户端**: Axios
- **命令行**: Commander.js
- **交互式配置**: Enquirer

## 项目结构

```
temp/
├── src/
│   ├── types/           # TypeScript 类型定义
│   │   └── index.ts
│   ├── utils/           # 工具类
│   │   ├── config.ts    # 配置管理
│   │   └── logger.ts    # 日志工具
│   ├── services/        # 服务层
│   │   ├── apple-api.ts # Apple API 服务
│   │   ├── monitor.ts   # 监控服务
│   │   └── notification.ts # 通知服务
│   ├── commands/        # 命令处理
│   │   └── config.ts    # 配置命令
│   └── index.ts         # 程序入口
├── package.json
├── tsconfig.json
└── README.md
```

## 安装依赖

```bash
npm install
```

## 使用方法

### 1. 配置监控参数

首次使用需要先配置监控参数：

```bash
npm run config
```

或者：

```bash
npx ts-node src/index.ts config
```

配置包括：

- 选择要监控的产品代码
- 设置取货地址
- 选择要排除的店铺
- 配置通知渠道（钉钉/Telegram/Bark）
- 设置扫描间隔时间
- 是否启用异常告警

### 2. 开始监控

完成配置后，启动监控：

```bash
npm run monitor
```

或者：

```bash
npx ts-node src/index.ts start
```

### 3. 编译运行

也可以先编译再运行：

```bash
npm run build
npm start start
```

## 配置文件

配置信息保存在 `apple_store_monitor_configs.json` 文件中，包含以下结构：

```json
{
  "selected_products": {
    "MG8W4CH/A": ["iPhone 15 Pro", "256GB 银色"]
  },
  "selected_area": "北京 北京 朝阳区",
  "exclude_stores": ["R637", "R579"],
  "notification_configs": {
    "dingtalk": {
      "access_token": "",
      "secret_key": ""
    },
    "telegram": {
      "bot_token": "",
      "chat_id": "",
      "http_proxy": ""
    },
    "bark": {
      "url": "",
      "query_parameters": {}
    }
  },
  "scan_interval": 30,
  "alert_exception": false
}
```

## 通知配置

### 钉钉机器人

1. 创建钉钉群机器人
2. 获取 Access Token 和 Secret Key
3. 在配置时输入相关信息

### Telegram 机器人

1. 创建 Telegram 机器人并获取 Bot Token
2. 获取 Chat ID
3. 如需使用代理，配置 HTTP 代理地址

### Bark (iOS)

1. 安装 Bark iOS 应用
2. 获取推送 URL
3. 在配置时输入 URL

## 监控逻辑

```mermaid
graph TD
    A[启动监控] --> B[加载配置]
    B --> C[发送启动通知]
    C --> D[开始扫描循环]
    D --> E[调用Apple API]
    E --> F{检查库存}
    F -->|有库存| G[发送库存通知]
    F -->|无库存| H[等待扫描间隔]
    G --> I[短暂休息]
    H --> J{检查整点通知}
    I --> J
    J -->|需要| K[发送状态通知]
    J -->|不需要| L[继续下次扫描]
    K --> L
    L --> D
```

## 开发说明

### 代码规范

- 使用 TypeScript 严格模式
- 遵循 JSDoc 注释规范
- 采用 async/await 处理异步操作
- 完善的错误处理机制

### 架构特点

- **模块化设计**: 按功能分离，职责清晰
- **类型安全**: 完整的 TypeScript 类型定义
- **配置驱动**: 所有参数均可配置
- **异步并发**: 通知发送采用并行处理
- **优雅退出**: 支持信号处理和资源清理

## 注意事项

1. **频率控制**: 建议扫描间隔不少于 30 秒，避免被限制访问
2. **网络环境**: 确保能正常访问 Apple 官网
3. **配置安全**: 妥善保管通知渠道的敏感信息
4. **异常处理**: 建议开启异常告警，及时发现程序问题

## 与 Python 版本的差异

1. **语言特性**: 使用 TypeScript 提供更好的类型安全
2. **项目结构**: 更清晰的模块划分和代码组织
3. **依赖管理**: 使用 npm 生态系统
4. **配置方式**: 采用交互式配置，用户体验更友好
5. **错误处理**: 更完善的异常处理和日志系统

## 许可证

MIT License
