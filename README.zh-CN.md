# LLM API Speed Test (大模型测速平台)

[English](./README.md) | [简体中文](./README.zh-CN.md)

这是一个主打隐私安全、完全基于 Serverless (Cloudflare Worker) 的轻量级大语言模型 (LLM) 性能测速套件。

## 核心特性
- **隐私至上**：API Key 等敏感配置和本地历史完全存储于您的浏览器本地 (`localStorage`) 中。代理侧进行极严格的防漏剥离，不收集任何用户请求参数。
- **并发批量测试**：一键输入多个模型并发起自动轮询循环测速。
- **精准的基准评估**：不仅评测 `首字时间TTFT`，还能在无响应 usage 字段时采取高效仿生双语混合分词预估，计算高度准确的真实响应速率 `tok/s`。
- **海量内置厂商**：原生装载10余种常见第三方聚合站或者官方预设（包含官方 OpenAI, Anthropic, 智谱, 深次, 硅基流动, Alaya Code 等），即选即用。
- **快速导出**：随时可以将测试沉淀数据导出为标准的 CSV 大宽表。

## 部署指南
本项目可完美无缝运行在所有的 Cloudflare Workers 节点之上。

1. 确保您的环境安装了 [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/)
2. \`git clone\` 这个主仓库
3. 执行 \`npm install\` (加载 Wrangler 环境)
4. 一键起飞： \`npm run deploy\`

或者直接将 \`worker.js\` 复制并粘贴到 Cloudflare Dashboard 上的快速编辑代码版块内即可。

### 自动化模型列表拉取
填好供应商的 API 根路径和对应凭证之后，直接点击页面上的 **“Fetch Models” (拉取模型)** 按钮就能利用 \`/v1/models\` 通信标准快速检索获取出目标提供商的全系模型，并回填到您的待测池中。
