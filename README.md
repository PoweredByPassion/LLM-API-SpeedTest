# LLM API Speed Test

[English](./README.md) | [简体中文](./README.zh-CN.md)

A privacy-first, serverless Cloudflare Worker tool for batch testing and comparing large language model (LLM) APIs.

## Features
- **Privacy First**: All configurations and histories are stored entirely in your browser (`localStorage`). No APIs are ever captured by backend logs.
- **Batch Testing**: Input multiple models continuously.
- **Accurate Benchmarking**: Tests both `Time To First Token (TTFT)` and accurate Output Speed (`tok/s`) using an advanced heuristic.
- **Provider Ready**: 10+ built-in presets (OpenAI, Anthropic, Gemini, DeepSeek, Alaya, Kimi, etc).
- **Exporting**: Save your LLM API rankings directly as a CSV.

## Deployment
This project is built to run effortlessly on Cloudflare Workers.

1. Ensure you have the [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/) installed.
2. Clone this repository.
3. Run `npm install` (this will install the wrangler dependencies).
4. Deploy using `npm run deploy`.

Alternatively, directly string copy `worker.js` to the Cloudflare Dashboard in Edit Code mode.

### API Models Auto-Fetch
Enter your base URL and API secret, click **Fetch Models**, and instantly have your entire model list dumped into your test suite.
