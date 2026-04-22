export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "*",
          "Access-Control-Max-Age": "86400",
        }
      });
    }

    if (url.pathname === "/") {
      return new Response(htmlContent, {
        headers: { "Content-Type": "text/html;charset=UTF-8" }
      });
    }

    if (url.pathname === "/proxy" && (request.method === "POST" || request.method === "GET")) {
      const targetUrl = request.headers.get("X-Target-Url");
      if (!targetUrl) return new Response("Missing X-Target-Url header", { status: 400 });

      const newHeaders = new Headers(request.headers);
      newHeaders.delete("X-Target-Url");
      newHeaders.delete("X-Provider");
      newHeaders.delete("Host");
      newHeaders.delete("Origin");
      newHeaders.delete("Referer");
      if (request.method === "GET") newHeaders.delete("Content-Type");

      const proxyReq = new Request(targetUrl, {
        method: request.method,
        headers: newHeaders,
        body: request.method === "POST" ? request.body : null
      });

      try {
        const response = await fetch(proxyReq);
        const corsHeaders = new Headers(response.headers);
        corsHeaders.set("Access-Control-Allow-Origin", "*");
        
        return new Response(response.body, {
          status: response.status,
          headers: corsHeaders
        });
      } catch (err) {
        console.error("Proxy Error:", err.message);
        return new Response(JSON.stringify({ error: "Proxy Failed: " + err.message }), { 
          status: 500,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Content-Type": "application/json"
          }
        });
      }
    }

    return new Response("Not found", { status: 404 });
  }
};

const htmlContent = `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>LLM API Speed Test</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
        tailwind.config = { darkMode: 'class', theme: { extend: { colors: { dark: '#0f172a', card: '#1e293b', primary: '#3b82f6' } } } }
    </script>
    <style>
        body { background-color: #0f172a; color: #f8fafc; font-family: 'Inter', sans-serif; }
        .glass { background: rgba(30, 41, 59, 0.7); backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.1); }
        .input-css { width: 100%; background: #0f172a; border: 1px solid #334155; border-radius: 0.5rem; padding: 0.5rem 0.75rem; color: #f8fafc; outline: none; transition: border-color 0.2s; }
        .input-css:focus { border-color: #3b82f6; }
        .label-css { display: block; font-size: 0.875rem; font-weight: 500; color: #94a3b8; margin-bottom: 0.25rem; }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: #0f172a; }
        ::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: #475569; }
    </style>
</head>
<body class="min-h-screen p-4 md:p-8">

<div class="max-w-6xl mx-auto">
    <!-- Header -->
    <header class="mb-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
            <div class="flex items-center gap-3">
                <h1 class="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400" data-i18n="title">LLM API Speed Test</h1>
                <a href="http://github.com/poweredByPassion/LLM-API-SpeedTest" target="_blank" class="text-slate-400 hover:text-white transition">
                    <svg height="24" viewBox="0 0 16 16" width="24" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"></path></svg>
                </a>
            </div>
            <p class="text-slate-400 mt-1 text-sm" data-i18n="desc">Batch Testing Provider TTFT & Token Output Speed (tok/s).</p>
        </div>
        <div class="text-right flex items-center gap-3">
            <button id="langToggleBtn" class="px-3 py-1 bg-slate-800 border border-slate-600 text-xs font-semibold text-slate-300 rounded hover:bg-slate-700 transition">中文</button>
            <span class="inline-flex items-center rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-400 ring-1 ring-inset ring-emerald-400/20" data-i18n="privacy">Privacy First: LocalStorage Only</span>
        </div>
    </header>

    <!-- Beautiful SPA Tabs Navigation -->
    <div class="mb-8 flex justify-center">
        <div class="inline-flex glass rounded-full p-1 bg-dark/50 shadow-xl border border-slate-700">
            <button id="tabDashboardBtn" class="px-6 py-2 rounded-full text-sm transition-all duration-300 bg-blue-600/20 text-blue-400 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)] border border-blue-500/30 font-semibold cursor-default" data-i18n="tabDashboard">Testing Dashboard</button>
            <button id="tabAnalyticsBtn" class="px-6 py-2 rounded-full text-sm transition-all duration-300 border border-transparent text-slate-400 font-medium hover:text-slate-200 hover:bg-slate-800/50 cursor-pointer" data-i18n="tabAnalytics">History Analytics</button>
        </div>
    </div>

    <!-- =============== DASHBOARD VIEW =============== -->
    <div id="viewDashboard" class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <!-- Left Column: Config -->
        <div class="lg:col-span-4 space-y-6">
            <div class="glass rounded-xl p-6 shadow-xl">
                <h2 class="text-xl font-semibold mb-4 text-white flex items-center">
                    <svg class="w-5 h-5 mr-2 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                    <span data-i18n="config">Configuration</span>
                </h2>
                <div class="space-y-4">
                    <div>
                        <label class="label-css" data-i18n="preset">Preset Provider</label>
                        <select id="presetProvider" class="input-css cursor-pointer font-semibold text-blue-300"></select>
                    </div>
                    <div>
                        <label class="label-css" data-i18n="protocol">Protocol Format</label>
                        <select id="apiFormat" class="input-css cursor-pointer bg-slate-800 text-xs">
                            <option value="openai">OpenAI (v1/chat/completions)</option>
                            <option value="anthropic">Anthropic (v1/messages)</option>
                        </select>
                    </div>
                    <div>
                        <label class="label-css" data-i18n="apiUrl">API URL</label>
                        <input type="text" id="apiUrl" class="input-css text-xs" placeholder="https://api.openai.com/v1/chat/completions">
                    </div>
                    <div>
                        <div class="flex justify-between items-center mb-1">
                            <label class="label-css mb-0 text-emerald-400" data-i18n="models">Models</label>
                            <button id="fetchModelsBtn" class="text-xs font-semibold text-blue-400 hover:text-blue-300 transition px-2 py-0.5 bg-blue-500/10 border border-blue-500/30 rounded" data-i18n="fetchModels">Fetch Models</button>
                        </div>
                        <textarea id="modelNames" rows="3" class="input-css font-mono text-xs resize-none leading-relaxed" placeholder="gpt-4o\ngpt-3.5-turbo"></textarea>
                    </div>
                    <div>
                        <label class="label-css"><span data-i18n="apiKey">API Key</span> <span class="text-xs text-rose-400 font-normal ml-1">🔒 Local Only</span></label>
                        <input type="password" id="apiKey" class="input-css">
                    </div>
                </div>
            </div>

            <div class="glass rounded-xl p-6 shadow-xl space-y-4">
                <div>
                    <label class="label-css mb-2" data-i18n="testPrompt">Test Prompt</label>
                    <textarea id="promptText" rows="4" class="input-css resize-none font-mono text-sm" placeholder="Enter a prompt to test..."></textarea>
                </div>
                <div class="flex items-center gap-4">
                    <div class="flex-1">
                        <label class="label-css" data-i18n="rounds">Rounds</label>
                        <input type="number" id="testRounds" class="input-css" min="1" max="50" value="1">
                    </div>
                    <div class="flex-1 invisible"></div>
                </div>
                <div class="pt-2">
                    <button id="mainActionBtn" class="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 px-4 rounded-lg transition border border-transparent shadow-lg shadow-blue-500/30">
                        <span id="btnText" data-i18n="startTest">Start Batch Test</span>
                    </button>
                </div>
            </div>
        </div>

        <!-- Right Column: Results & Output -->
        <div class="lg:col-span-8 space-y-6">
            <div class="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div class="glass p-4 rounded-xl shadow-lg border-l-4 border-emerald-500 relative overflow-hidden">
                    <div class="text-xs text-slate-400 mb-1" data-i18n="status">Status</div>
                    <div id="metricStatus" class="text-sm font-bold text-white truncate" data-i18n="idle">Idle</div>
                    <div id="roundIndicator" class="absolute top-2 right-2 text-xs font-mono text-emerald-400"></div>
                </div>
                <div class="glass p-4 rounded-xl shadow-lg border-l-4 border-blue-500">
                    <div class="text-xs text-slate-400 mb-1" data-i18n="ttft">TTFT <span class="text-[10px] text-slate-500">(s)</span></div>
                    <div id="metricTTFT" class="text-2xl font-bold text-white">-</div>
                </div>
                <div class="glass p-4 rounded-xl shadow-lg border-l-4 border-purple-500">
                    <div class="text-xs text-slate-400 mb-1" data-i18n="thinking">Thinking <span class="text-[10px] text-slate-500">(s)</span></div>
                    <div id="metricThinking" class="text-2xl font-bold text-white">-</div>
                </div>
                <div class="glass p-4 rounded-xl shadow-lg border-l-4 border-cyan-500">
                    <div class="text-xs text-slate-400 mb-1" data-i18n="answer">Answer <span class="text-[10px] text-slate-500">(s)</span></div>
                    <div id="metricAnswer" class="text-2xl font-bold text-white">-</div>
                </div>
                <div class="glass p-4 rounded-xl shadow-lg border-l-4 border-orange-500">
                    <div class="text-xs text-slate-400 mb-1" data-i18n="total">Total Time <span class="text-[10px] text-slate-500">(s)</span></div>
                    <div id="metricTotal" class="text-2xl font-bold text-white">-</div>
                </div>
            </div>

            <div class="glass rounded-xl p-6 shadow-xl h-64 flex flex-col relative">
                <div class="flex justify-between items-center mb-3">
                    <h2 class="text-sm font-semibold text-slate-400 flex items-center uppercase tracking-wider" data-i18n="preview">Response Preview</h2>
                    <div class="flex items-center gap-3 text-xs font-mono text-slate-500">
                        <span><span data-i18n="speed">Speed</span>: <span id="metricSpeed" class="text-purple-400">-</span> <span id="speedUnit" class="text-[10px] text-slate-500">(tok/s)</span></span>
                        <span id="tokenCounter" class="text-xs font-mono text-slate-500">Tokens: 0</span>
                    </div>
                </div>
                <div id="outputText" class="flex-1 overflow-y-auto w-full rounded p-3 bg-dark/50 text-slate-300 text-sm whitespace-pre-wrap leading-relaxed border border-slate-700/50">Awaiting test...</div>
            </div>
            
            <!-- Quick History Table (Dashboard) -->
            <div class="glass rounded-xl p-6 shadow-xl">
                <h2 class="text-lg font-semibold text-white mb-4" data-i18n="recentLog">Recent Activity</h2>
                <div class="overflow-x-auto">
                    <table class="w-full text-left text-sm whitespace-nowrap">
                        <thead class="text-xs text-slate-400 uppercase bg-dark/50 rounded-t-lg">
                            <tr>
                                <th class="px-4 py-3 rounded-tl-lg">Time</th>
                                <th class="px-4 py-3">Round</th>
                                <th class="px-4 py-3">Provider / Model</th>
                                <th class="px-4 py-3">TTFT (s)</th>
                                <th class="px-4 py-3">Thinking (s)</th>
                                <th class="px-4 py-3">Answer (s)</th>
                                <th class="px-4 py-3">Speed (t/s)</th>
                                <th class="px-4 py-3 rounded-tr-lg">Total (s)</th>
                            </tr>
                        </thead>
                        <tbody id="quickHistoryTable" class="divide-y divide-slate-800"></tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>


    <!-- =============== ANALYTICS VIEW =============== -->
    <div id="viewAnalytics" class="hidden space-y-6">
        <!-- Analytics Top Filter Bar -->
        <div class="glass rounded-xl p-6 shadow-xl">
            <div class="grid grid-cols-2 md:grid-cols-5 gap-4 items-end">
                <div>
                    <label class="label-css" data-i18n="filterProvider">Provider</label>
                    <select id="filterProvider" class="input-css"><option value="all" data-i18n="all">All</option></select>
                </div>
                <div class="col-span-2">
                    <label class="label-css" data-i18n="filterModel">Model</label>
                    <select id="filterModel" class="input-css"><option value="all" data-i18n="all">All</option></select>
                </div>
                <div>
                    <label class="label-css" data-i18n="dateFrom">Start Date</label>
                    <input type="datetime-local" id="filterDateFrom" class="input-css text-sm">
                </div>
                <div>
                    <label class="label-css" data-i18n="dateTo">End Date</label>
                    <input type="datetime-local" id="filterDateTo" class="input-css text-sm">
                </div>
            </div>
        </div>

        <!-- Summary Stats -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="glass p-4 rounded-xl text-center border-t-2 border-blue-500 shadow-xl">
                <div class="text-xs text-slate-400 mb-1" data-i18n="avgTtft">Avg TTFT (s)</div>
                <div id="statAvgTtft" class="text-3xl font-bold text-white">-</div>
            </div>
            <div class="glass p-4 rounded-xl text-center border-t-2 border-purple-500 shadow-xl">
                <div class="text-xs text-slate-400 mb-1" data-i18n="avgSpeed">Avg Speed (tok/s)</div>
                <div id="statAvgSpeed" class="text-3xl font-bold text-white">-</div>
            </div>
            <div class="glass p-4 rounded-xl text-center border-t-2 border-emerald-500 shadow-xl">
                <div class="text-xs text-slate-400 mb-1" data-i18n="totalRuns">Total Runs</div>
                <div id="statTotalRuns" class="text-3xl font-bold text-white">-</div>
            </div>
        </div>

        <!-- Full Historic Data Table -->
        <div class="glass rounded-xl p-6 shadow-xl">
            <div class="flex justify-between items-center mb-4">
                <h2 class="text-lg font-semibold text-white" data-i18n="history">Analytics Data</h2>
                <div class="flex gap-2">
                    <button id="clearHistoryBtn" class="px-3 py-1.5 text-xs font-medium text-rose-400 bg-rose-400/10 rounded-md hover:bg-rose-400/20 transition border border-rose-400/20" data-i18n="clear">Clear All Data</button>
                    <button id="exportCsvBtn" class="px-3 py-1.5 text-xs font-medium text-blue-400 bg-blue-400/10 rounded-md hover:bg-blue-400/20 transition border border-blue-400/20" data-i18n="export">Export Filtered CSV</button>
                </div>
            </div>
            <div class="overflow-x-auto max-h-[600px] overflow-y-auto">
                <table class="w-full text-left text-sm whitespace-nowrap">
                    <thead class="text-xs text-slate-400 uppercase bg-dark/50 sticky top-0 z-10 shadow-sm">
                        <tr>
                            <th class="px-4 py-3 rounded-tl-lg">Time</th>
                            <th class="px-4 py-3">Round</th>
                            <th class="px-4 py-3">Provider / Model</th>
                            <th class="px-4 py-3">TTFT (s)</th>
                            <th class="px-4 py-3">Thinking (s)</th>
                            <th class="px-4 py-3">Answer (s)</th>
                            <th class="px-4 py-3">Speed (t/s)</th>
                            <th class="px-4 py-3 rounded-tr-lg">Total (s)</th>
                        </tr>
                    </thead>
                    <tbody id="analyticsTableBody" class="divide-y divide-slate-800"></tbody>
                </table>
            </div>
        </div>
    </div>
</div>

<script>
    const i18n = {
        en: {
            title: "LLM API Speed Test",
            desc: "Batch testing first event, thinking start, answer start, and token output speed.",
            privacy: "Privacy First: LocalStorage Only",
            config: "Configuration",
            preset: "Preset Provider",
            protocol: "Protocol Format",
            apiUrl: "API URL",
            models: "Models (Batch: comma, space, or newline)",
            apiKey: "API Key",
            testPrompt: "Test Prompt",
            rounds: "Rounds",
            fetchModels: "Fetch Models",
            startTest: "Start Batch Test",
            stopTest: "Stop Test",
            status: "Status",
            ttft: "TTFT",
            thinking: "Thinking",
            answer: "Answer",
            speed: "Speed",
            total: "Total Time",
            preview: "Response Preview",
            history: "Analytics Data",
            recentLog: "Recent Activity",
            clear: "Clear All Data",
            export: "Export Filtered CSV",
            idle: "Idle",
            canceling: "Canceling...",
            canceled: "Canceled",
            cooldown: "Cooldown (1s)...",
            tabDashboard: "1. Testing Dashboard",
            tabAnalytics: "2. History Analytics",
            filterProvider: "Provider",
            filterModel: "Model",
            dateFrom: "Start Date",
            dateTo: "End Date",
            all: "All",
            avgTtft: "Avg Answer (s)",
            avgSpeed: "Avg Speed (tok/s)",
            totalRuns: "Total Runs"
        },
        zh: {
            title: "大模型测速平台",
            desc: "一键批量测试首包时间、思考开始、答案开始与解析速度",
            privacy: "安全承诺：密钥与数据仅存放本地浏览器",
            config: "提供商配置",
            preset: "预设平台 (可快捷选定)",
            protocol: "协议格式",
            apiUrl: "API URL",
            models: "待测模型 (空格、换行或逗号隔开)",
            apiKey: "API Key",
            testPrompt: "测试提示词",
            rounds: "测试循环轮数",
            fetchModels: "拉取模型列表",
            startTest: "开始批量测速",
            stopTest: "中止测试",
            status: "运行状态",
            ttft: "首包耗时",
            thinking: "思考开始",
            answer: "答案开始",
            speed: "生成速率",
            total: "总耗时",
            preview: "实时流回显",
            history: "历史分析数据",
            recentLog: "近期活动 (面板)",
            clear: "清空所有数据",
            export: "导出已删选的 CSV",
            idle: "空闲等待",
            canceling: "正在停止...",
            canceled: "已取消",
            cooldown: "冷却中 (1s)...",
            tabDashboard: "一、 测试面板",
            tabAnalytics: "二、 进阶数据分析",
            filterProvider: "过滤：提供商",
            filterModel: "过滤：模型名字",
            dateFrom: "过滤：起始时间段",
            dateTo: "过滤：结束时间段",
            all: "全部 (All)",
            avgTtft: "平均的 答案开始时间",
            avgSpeed: "平均的 生成速率",
            totalRuns: "删选的总测试数"
        }
    };
    
    let currentLang = localStorage.getItem('llm_speed_lang') || 'zh';

    function applyI18n() {
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (i18n[currentLang][key]) {
                if (el.querySelector('span') && el.childNodes.length > 1) {
                    const spanTag = el.querySelector('span').outerHTML;
                    el.innerHTML = i18n[currentLang][key] + ' ' + spanTag;
                } else {
                    if(el.tagName === 'OPTION') el.textContent = i18n[currentLang][key];
                    else el.innerText = i18n[currentLang][key];
                }
            }
        });
        document.getElementById('langToggleBtn').innerText = currentLang === 'en' ? '中文' : 'EN';
    }

    const presetProviders = {
        custom_openai: { name: "自定义 - Custom", format: "openai", url: "", model: "" },
        openai: { name: "OpenAI Official", format: "openai", url: "https://api.openai.com/v1/chat/completions", model: "gpt-5.2\\ngpt-5-mini" },
        anthropic: { name: "Claude Official", format: "anthropic", url: "https://api.anthropic.com/v1/messages", model: "claude-sonnet-4-5\\nclaude-haiku-4-5" },
        alaya: { name: "Alaya Coding Plan", format: "openai", url: "https://codingplan.alayanew.com/v1/chat/completions", model: "minimax-m2.5\\nalaya-glm-5\\nglm-5\\nkimi-k2.5\\nminimax-m2.1" },
        deepseek: { name: "DeepSeek", format: "openai", url: "https://api.deepseek.com/chat/completions", model: "deepseek-chat\\ndeepseek-reasoner" },
        siliconflow: { name: "SiliconFlow (硅基流动)", format: "openai", url: "https://api.siliconflow.cn/v1/chat/completions", model: "deepseek-ai/DeepSeek-V3.2\\nQwen/Qwen3-32B" },
        zhipu: { name: "Zhipu GLM (智谱清言)", format: "openai", url: "https://open.bigmodel.cn/api/paas/v4/chat/completions", model: "glm-5\\nglm-4.7" },
        zhipu_coding_plan: { name: "Zhipu Coding Plan (智谱套餐)", format: "openai", url: "https://open.bigmodel.cn/api/coding/paas/v4/chat/completions", model: "GLM-5.1\\nGLM-5-Turbo\\nGLM-4.7" },
        moonshot: { name: "Kimi (Moonshot)", format: "openai", url: "https://api.moonshot.cn/v1/chat/completions", model: "kimi-k2.5\\nmoonshot-v1-128k" },
        bailian: { name: "Bailian (阿里云百炼)", format: "openai", url: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions", model: "qwen-plus\\nqwen-turbo" },
        bailian_coding_plan: { name: "Bailian Coding Plan (百炼套餐)", format: "openai", url: "https://coding.dashscope.aliyuncs.com/v1/chat/completions", model: "qwen3.6-plus\\nkimi-k2.5\\nglm-5\\nMiniMax-M2.5" },
        minimax: { name: "MiniMax", format: "openai", url: "https://api.minimaxi.com/v1/text/chatcompletion_v2", model: "MiniMax-M2.5\\nMiniMax-M2.1" },
        stepfun: { name: "StepFun (阶跃星辰)", format: "openai", url: "https://api.stepfun.com/v1/chat/completions", model: "step-3.5-flash\\nstep-1-8k" },
        tencent_coding_plan: { name: "Tencent Coding Plan (腾讯套餐)", format: "openai", url: "https://api.lkeap.cloud.tencent.com/coding/v3/chat/completions", model: "tc-code-latest\\nglm-5\\nkimi-k2.5\\nminimax-m2.5\\nhunyuan-2.0-instruct" },
                openrouter: { name: "OpenRouter", format: "openai", url: "https://openrouter.ai/api/v1/chat/completions", model: "openai/gpt-5.2\\nopenai/gpt-5-mini" },
        xiaomi_mimo: { name: "Xiaomi MiMo", format: "openai", url: "https://api.xiaomimimo.com/v1/chat/completions", model: "mimo-v2-pro\\nmimo-v2-omni\\nmimo-v2-flash" },
        github_models: { name: "GitHub Models", format: "openai", url: "https://models.github.ai/inference/chat/completions", model: "openai/gpt-4.1" }
    };

    const elements = {
        presetMenu: document.getElementById('presetProvider'),
        apiFormat: document.getElementById('apiFormat'),
        apiUrl: document.getElementById('apiUrl'),
        modelNames: document.getElementById('modelNames'),
        apiKey: document.getElementById('apiKey'),
        promptText: document.getElementById('promptText'),
        testRounds: document.getElementById('testRounds'),
        mainBtn: document.getElementById('mainActionBtn'),
        btnText: document.getElementById('btnText'),
        mStatus: document.getElementById('metricStatus'),
        mTTFT: document.getElementById('metricTTFT'),
        mThinking: document.getElementById('metricThinking'),
        mAnswer: document.getElementById('metricAnswer'),
        mSpeed: document.getElementById('metricSpeed'),
        mTotal: document.getElementById('metricTotal'),
        mUnit: document.getElementById('speedUnit'),
        mRound: document.getElementById('roundIndicator'),
        mTokens: document.getElementById('tokenCounter'),
        outText: document.getElementById('outputText'),
        quickBody: document.getElementById('quickHistoryTable'),
        anaBody: document.getElementById('analyticsTableBody'),
        // Routing Elements
        vDash: document.getElementById('viewDashboard'),
        vAna: document.getElementById('viewAnalytics'),
        tDashBtn: document.getElementById('tabDashboardBtn'),
        tAnaBtn: document.getElementById('tabAnalyticsBtn'),
        // Filter Elements
        fProv: document.getElementById('filterProvider'),
        fMod: document.getElementById('filterModel'),
        fFrom: document.getElementById('filterDateFrom'),
        fTo: document.getElementById('filterDateTo'),
        // Stats Elements
        sTtft: document.getElementById('statAvgTtft'),
        sSpd: document.getElementById('statAvgSpeed'),
        sRuns: document.getElementById('statTotalRuns'),
    };

    let isTesting = false;
    let cancelRequested = false;
    let history = JSON.parse(localStorage.getItem('llm_speed_history') || '[]');
    let filteredHistoryCache = []; // currently applied filters list for Export

    function initPresets() {
        for (const [key, val] of Object.entries(presetProviders)) {
            const opt = document.createElement('option');
            opt.value = key; opt.textContent = val.name;
            elements.presetMenu.appendChild(opt);
        }
    }

    function loadConfig() {
        initPresets();
        applyI18n();
        const conf = JSON.parse(localStorage.getItem('llm_speed_config') || '{}');
        const presetKey = conf.preset || 'custom_openai';
        const preset = presetProviders[presetKey] || presetProviders['custom_openai'];
        const providers = conf.providers || {};

        // Set preset dropdown
        elements.presetMenu.value = presetKey;

        // Apply preset defaults first
        elements.apiFormat.value = preset.format;
        elements.apiUrl.value = preset.url || '';
        elements.modelNames.value = preset.model ? preset.model.replace(/\\s*,\\s*/g, '\\n') : '';

        // Apply per-provider overrides if they exist (new behavior)
        const providerData = providers[presetKey] || {};
        if (providerData.apiKey) elements.apiKey.value = providerData.apiKey;
        else if (conf.apiKey) elements.apiKey.value = conf.apiKey; // backward compat with old configs
        else elements.apiKey.value = '';
        if (providerData.apiUrl) elements.apiUrl.value = providerData.apiUrl;
        else if (conf.apiUrl && presetKey === 'custom_openai') elements.apiUrl.value = conf.apiUrl; // backward compat for custom
        if (providerData.modelNames) elements.modelNames.value = providerData.modelNames;
        else if (conf.modelNames && presetKey === 'custom_openai') elements.modelNames.value = conf.modelNames; // backward compat for custom
        if (providerData.apiFormat) elements.apiFormat.value = providerData.apiFormat;

        elements.promptText.value = conf.prompt || 'Explain the concept of "quantum entanglement" to a high school student, including its potential applications.\\nDiscuss the primary ethical challenges posed by the rapid development of autonomous vehicles.\\nWrite a short story about a sentient AI that discovers a hidden message within the internet\\'s oldest data archives.';
        if(conf.rounds) elements.testRounds.value = conf.rounds;
    }

    function saveConfig() {
        const currentPreset = elements.presetMenu.value;
        const preset = presetProviders[currentPreset] || presetProviders['custom_openai'];

        // Get existing config to preserve providers map
        const existingConf = JSON.parse(localStorage.getItem('llm_speed_config') || '{}');
        const providers = existingConf.providers || {};

        // Save current provider's per-provider data
        providers[currentPreset] = {
            apiKey: elements.apiKey.value
        };
        // Save custom overrides if they differ from preset defaults
        if (elements.apiUrl.value !== (preset.url || '')) {
            providers[currentPreset].apiUrl = elements.apiUrl.value;
        }
        if (elements.modelNames.value !== (preset.model ? preset.model.replace(/\\s*,\\s*/g, '\\n') : '')) {
            providers[currentPreset].modelNames = elements.modelNames.value;
        }
        if (elements.apiFormat.value !== preset.format) {
            providers[currentPreset].apiFormat = elements.apiFormat.value;
        }

        localStorage.setItem('llm_speed_config', JSON.stringify({
            preset: currentPreset,
            apiFormat: elements.apiFormat.value,
            apiUrl: elements.apiUrl.value,
            modelNames: elements.modelNames.value,
            apiKey: elements.apiKey.value,
            prompt: elements.promptText.value,
            rounds: elements.testRounds.value,
            providers: providers
        }));
    }

    function formatMetric(value, digits = 3) {
        return value === null || value === undefined || Number.isNaN(value) ? '-' : Number(value).toFixed(digits);
    }

    function collectText(value) {
        if (!value) return "";
        if (typeof value === 'string') return value;
        if (Array.isArray(value)) return value.map(collectText).join('');
        if (typeof value === 'object') {
            if (typeof value.text === 'string') return value.text;
            if (typeof value.content === 'string') return value.content;
            if (typeof value.reasoning_text === 'string') return value.reasoning_text;
        }
        return "";
    }

    function updateMetricsTracker({
        ttft,
        thinking,
        answer,
        speed,
        unit,
        total,
        status,
        output,
        round,
        tokens
    } = {}) {
        if (ttft !== undefined) elements.mTTFT.textContent = formatMetric(ttft);
        if (thinking !== undefined) elements.mThinking.textContent = formatMetric(thinking);
        if (answer !== undefined) elements.mAnswer.textContent = formatMetric(answer);
        if (speed !== undefined) elements.mSpeed.textContent = speed === null || speed === undefined || Number.isNaN(speed) ? '-' : Math.round(speed);
        if (unit !== undefined) elements.mUnit.textContent = unit ? '(' + unit + ')' : '';
        if (total !== undefined) elements.mTotal.textContent = formatMetric(total, 2);
        if (status !== undefined) elements.mStatus.textContent = status;
        if (output !== undefined) {
            elements.outText.textContent = output || 'Awaiting test...';
            elements.outText.scrollTop = elements.outText.scrollHeight;
        }
        if (round !== undefined) elements.mRound.textContent = round || '';
        if (tokens !== undefined) elements.mTokens.textContent = 'Tokens: ' + (tokens ?? 0);
    }

    // --- TAB ROUTING ---
    const baseTabClass = "px-6 py-2 rounded-full text-sm transition-all duration-300 border ";
    const activeTabClass = baseTabClass + "bg-blue-600/20 text-blue-400 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)] border-blue-500/30 font-semibold cursor-default";
    const inactiveTabClass = baseTabClass + "border-transparent text-slate-400 font-medium hover:text-slate-200 hover:bg-slate-800/50 cursor-pointer";

    elements.tDashBtn.addEventListener('click', () => {
        elements.vDash.classList.remove('hidden');
        elements.vAna.classList.add('hidden');
        elements.tDashBtn.className = activeTabClass;
        elements.tAnaBtn.className = inactiveTabClass;
    });

    elements.tAnaBtn.addEventListener('click', () => {
        elements.vDash.classList.add('hidden');
        elements.vAna.classList.remove('hidden');
        elements.tAnaBtn.className = activeTabClass;
        elements.tDashBtn.className = inactiveTabClass;
        populateFilters();
        renderAnalytics();
    });

    document.getElementById('langToggleBtn').addEventListener('click', () => {
        currentLang = currentLang === 'en' ? 'zh' : 'en';
        localStorage.setItem('llm_speed_lang', currentLang);
        applyI18n();
    });

    elements.presetMenu.addEventListener('change', (e) => {
        const newPreset = e.target.value;
        const newPresetData = presetProviders[newPreset] || presetProviders['custom_openai'];

        // Get existing config to save current provider's data before switching
        const existingConf = JSON.parse(localStorage.getItem('llm_speed_config') || '{}');
        const oldPreset = existingConf.preset || 'custom_openai';
        const oldPresetData = presetProviders[oldPreset] || presetProviders['custom_openai'];
        const providers = existingConf.providers || {};

        // Save current provider's complete data before switching (apiKey + custom overrides)
        providers[oldPreset] = {
            apiKey: elements.apiKey.value
        };
        if (elements.apiUrl.value !== (oldPresetData.url || '')) {
            providers[oldPreset].apiUrl = elements.apiUrl.value;
        }
        if (elements.modelNames.value !== (oldPresetData.model ? oldPresetData.model.replace(/\\s*,\\s*/g, '\\n') : '')) {
            providers[oldPreset].modelNames = elements.modelNames.value;
        }
        if (elements.apiFormat.value !== oldPresetData.format) {
            providers[oldPreset].apiFormat = elements.apiFormat.value;
        }

        // Apply preset defaults for the new provider
        elements.apiFormat.value = newPresetData.format;
        if(newPresetData.url) elements.apiUrl.value = newPresetData.url;
        else elements.apiUrl.value = '';
        if(newPresetData.model) elements.modelNames.value = newPresetData.model.replace(/\\s*,\\s*/g, '\\n');
        else elements.modelNames.value = '';

        // Restore per-provider overrides from saved config
        const savedProviderData = providers[newPreset] || {};
        if(savedProviderData.apiKey) elements.apiKey.value = savedProviderData.apiKey;
        else elements.apiKey.value = '';
        if(savedProviderData.apiUrl) elements.apiUrl.value = savedProviderData.apiUrl;
        if(savedProviderData.modelNames) elements.modelNames.value = savedProviderData.modelNames;
        if(savedProviderData.apiFormat) elements.apiFormat.value = savedProviderData.apiFormat;

        // Save the updated config (including providers map)
        localStorage.setItem('llm_speed_config', JSON.stringify({
            preset: newPreset,
            apiFormat: elements.apiFormat.value,
            apiUrl: elements.apiUrl.value,
            modelNames: elements.modelNames.value,
            apiKey: elements.apiKey.value,
            prompt: existingConf.prompt || elements.promptText.value,
            rounds: existingConf.rounds || elements.testRounds.value,
            providers: providers
        }));
    });

    ['apiFormat', 'apiUrl', 'modelNames', 'apiKey', 'promptText', 'testRounds'].forEach(id => {
        document.getElementById(id).addEventListener('input', saveConfig);
    });

    // --- ANALYTICS ENGINE ---
    function populateFilters() {
        const cProv = elements.fProv.value;
        const cMod = elements.fMod.value;
        let pSet = new Set(), mSet = new Set();
        history.forEach(i => { pSet.add(i.provider.split(' ')[0]); mSet.add(i.model); });
        
        elements.fProv.innerHTML = \`<option value="all" data-i18n="all">\${i18n[currentLang]['all']}</option>\`;
        Array.from(pSet).sort().forEach(p => { elements.fProv.add(new Option(p, p)) });
        elements.fMod.innerHTML = \`<option value="all" data-i18n="all">\${i18n[currentLang]['all']}</option>\`;
        Array.from(mSet).sort().forEach(m => { elements.fMod.add(new Option(m, m)) });

        if(pSet.has(cProv)) elements.fProv.value = cProv;
        if(mSet.has(cMod)) elements.fMod.value = cMod;
    }

    function renderAnalytics() {
        const sP = elements.fProv.value, sM = elements.fMod.value;
        const dF = elements.fFrom.value ? new Date(elements.fFrom.value).getTime() : 0;
        const dT = elements.fTo.value ? new Date(elements.fTo.value).getTime() : Infinity;

        filteredHistoryCache = history.filter(item => {
            const tD = new Date(item.time).getTime();
            if(dF && tD < dF) return false;
            if(dT && tD > dT) return false;
            if(sP !== 'all' && !item.provider.includes(sP)) return false;
            if(sM !== 'all' && item.model !== sM) return false;
            return true;
        });

        if(filteredHistoryCache.length > 0) {
            let sums = filteredHistoryCache.reduce((a, b) => ({t: a.t + (b.answer ?? b.ttft), s: a.s+b.speed}), {t:0, s:0});
            elements.sTtft.textContent = (sums.t / filteredHistoryCache.length).toFixed(3);
            elements.sSpd.textContent = (sums.s / filteredHistoryCache.length).toFixed(1);
            elements.sRuns.textContent = filteredHistoryCache.length;
        } else {
            elements.sTtft.textContent = '-'; elements.sSpd.textContent = '-'; elements.sRuns.textContent = '0';
        }
        elements.anaBody.innerHTML = generateTableRows(filteredHistoryCache);
    }

    [elements.fProv, elements.fMod, elements.fFrom, elements.fTo].forEach(el => el.addEventListener('change', renderAnalytics));

    function generateTableRows(arr) {
        return arr.map(item => \`
            <tr class="hover:bg-dark/40 transition">
                <td class="px-4 py-3 text-slate-300">\${new Date(item.time).toLocaleString(currentLang==='zh'?'zh-CN':'en-US', {hour12:false})}</td>
                <td class="px-4 py-3 font-mono text-xs text-slate-500">\${item.round || 1}</td>
                <td class="px-4 py-3 text-xs leading-tight">
                    <span class="block text-slate-300">\${item.provider.split(' ')[0]}</span>
                    <span class="block text-blue-400 font-mono mt-0.5">\${item.model}</span>
                </td>
                <td class="px-4 py-3 font-semibold \${item.ttft < 1 ? 'text-emerald-400' : 'text-orange-400'}">\${item.ttft.toFixed(3)}</td>
                <td class="px-4 py-3 text-purple-400 font-semibold">\${item.thinking === null || item.thinking === undefined ? '-' : item.thinking.toFixed(3)}</td>
                <td class="px-4 py-3 text-cyan-400 font-semibold">\${(item.answer ?? item.ttft).toFixed(3)}</td>
                <td class="px-4 py-3 text-purple-400 font-semibold">\${Math.round(item.speed)} <span class="text-[10px] text-slate-500 font-normal">t/s</span></td>
                <td class="px-4 py-3 text-slate-400">\${item.total.toFixed(2)}</td>
            </tr>
        \`).join('');
    }

    function renderDashboardRecent() {
        elements.quickBody.innerHTML = generateTableRows(history.slice(0, 10)); // Show last 10 on dashboard
    }

    function saveHistory(record) {
        history.unshift(record);
        if (history.length > 1000) history.length = 1000; 
        localStorage.setItem('llm_speed_history', JSON.stringify(history));
        renderDashboardRecent();
        if(!elements.vAna.classList.contains('hidden')) {
            populateFilters();
            renderAnalytics();
        }
    }

    document.getElementById('clearHistoryBtn').addEventListener('click', () => {
        if(confirm(currentLang === 'zh' ? "将清空浏览器本地的所有 1000 条历史数据并且无法找回，确认？" : "Clear all local test history entirely?")) {
            history = []; filteredHistoryCache = [];
            localStorage.setItem('llm_speed_history', '[]');
            renderDashboardRecent(); renderAnalytics();
            alert("✅ Cleared!");
        }
    });

    document.getElementById('exportCsvBtn').addEventListener('click', () => {
        const toExport = filteredHistoryCache;
        if (toExport.length === 0) return alert(currentLang === 'zh' ? "没找到被筛选的数据" : "No filtered data to export.");
        const headers = ["Time", "Round", "Provider", "Model", "TTFT(s)", "Thinking(s)", "Answer(s)", "Speed(t/s)", "TotalTime(s)"];
        const rows = toExport.map(i => [i.time, i.round||1, \`"\${i.provider}"\`, i.model, i.ttft.toFixed(3), i.thinking === null || i.thinking === undefined ? '' : i.thinking.toFixed(3), (i.answer ?? i.ttft).toFixed(3), Math.round(i.speed), i.total.toFixed(2)]);
        const csvContent = "data:text/csv;charset=utf-8," + headers.join(",") + "\\n" + rows.map(e => e.join(",")).join("\\n");
        const link = document.createElement("a");
        link.setAttribute("href", encodeURI(csvContent));
        link.setAttribute("download", "llm_analytics_results.csv");
        document.body.appendChild(link); link.click(); document.body.removeChild(link);
    });

    // --- CORE TESTER logic ---
    elements.mainBtn.addEventListener('click', async () => {
        if(isTesting) {
            cancelRequested = true;
            elements.btnText.textContent = i18n[currentLang]['canceling'];
            elements.mainBtn.classList.replace('bg-rose-600', 'bg-slate-600');
            return;
        }
        saveConfig();
        const conf = JSON.parse(localStorage.getItem('llm_speed_config'));
        const models = conf.modelNames.split(/[\\s,]+/).map(s=>s.trim()).filter(Boolean);
        const rounds = Math.max(1, parseInt(conf.rounds) || 1);
        if(!conf.apiUrl || !conf.apiKey || models.length===0) return alert(currentLang === 'zh' ? '请填写 API URL, 模型名称及 API Key' : 'Fill API details.');

        isTesting = true; cancelRequested = false;
        elements.btnText.textContent = i18n[currentLang]['stopTest'];
        elements.mainBtn.classList.replace('bg-blue-600', 'bg-rose-600');
        elements.mainBtn.classList.replace('hover:bg-blue-500', 'hover:bg-rose-500');

        try {
            for (let r = 1; r <= rounds; r++) {
                if (cancelRequested) break;
                for (let i = 0; i < models.length; i++) {
                    if (cancelRequested) break;
                    updateMetricsTracker({ttft: 0, thinking: null, answer: null, speed: 0, unit: 'tok/s', total: 0, status: \`Testing [\${models[i]}]\`, output: '', round: rounds>1?\`R: \${r}/\${rounds}\`:'', tokens: 0});
                    await runSingleAPITest(conf, models[i], r, i);
                    if (!cancelRequested && (i < models.length - 1 || r < rounds)) {
                        updateMetricsTracker({status: 'Cooldown (1s)...'});
                        await new Promise(res => setTimeout(res, 1000));
                    }
                }
            }
        } finally {
            isTesting = false; cancelRequested = false;
            elements.btnText.textContent = i18n[currentLang]['startTest'];
            elements.mainBtn.classList.replace('bg-rose-600', 'bg-blue-600');
            elements.mainBtn.classList.replace('bg-slate-600', 'bg-blue-600');
            elements.mainBtn.classList.replace('hover:bg-rose-500', 'hover:bg-blue-500');
            if(!elements.mStatus.textContent.includes('Failed')) elements.mStatus.textContent = i18n[currentLang]['idle'];
            elements.mRound.textContent = '';
        }
    });

    document.getElementById('fetchModelsBtn').addEventListener('click', async () => {
        saveConfig();
        const { apiUrl, apiKey, apiFormat } = JSON.parse(localStorage.getItem('llm_speed_config'));
        if (!apiUrl || !apiKey) return alert(currentLang === 'zh' ? '请先填写 API URL 和 API Key' : 'API Key requried');
        let mUrl = apiUrl;
        if (mUrl.includes('/chat/completions')) mUrl = mUrl.replace('/chat/completions', '/models');
        else if (mUrl.includes('/v1/messages')) mUrl = mUrl.replace('/v1/messages', '/v1/models');
        else if (mUrl.endsWith('/v1')) mUrl += '/models';
        else if (apiFormat === 'anthropic') mUrl += '/v1/models';
        else mUrl += '/models';

        try {
            elements.mStatus.textContent = i18n[currentLang]['status'] + '...';
            let mHdrs = {};
            if (apiFormat === 'anthropic') { mHdrs["x-api-key"]=apiKey; mHdrs["anthropic-version"]="2023-06-01"; }
            else mHdrs["Authorization"] = \`Bearer \${apiKey}\`;
            mHdrs["X-Target-Url"] = mUrl;
            const res = await fetch('/proxy', {method:'GET', headers: mHdrs});
            if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
            const data = await res.json();
            let arr = (data.data && Array.isArray(data.data)) ? data.data.map(m=>m.id) : (Array.isArray(data)?data.map(m=>m.id||m):[]);
            if (arr.length > 0) {
                document.getElementById('modelNames').value = arr.join('\\n');
                saveConfig();
                alert(\`✅ Fetched \${arr.length} models.\`);
            } else throw new Error("Format rejected");
        } catch(e) { alert("Fail: " + e.message); }
        elements.mStatus.textContent = i18n[currentLang]['idle'];
    });

    async function runSingleAPITest(conf, modelName, r, idx) {
        const startT = performance.now(); let firstEventT = null, firstThinkingT = null, firstAnswerT = null, out = ""; let rawT = 0, exactT = false;
        let u = conf.apiUrl;
        // Auto-complete URL paths based on protocol format
        if (conf.apiFormat === 'openai' && !u.includes('/chat/completions') && !u.includes('/v1/chat/completions')) {
            if (u.endsWith('/v1')) u += '/chat/completions';
            else if (!u.endsWith('/')) u += '/v1/chat/completions';
        }
        else if (conf.apiFormat === 'anthropic' && !u.includes('/v1/messages')) {
            if (u.endsWith('/v1')) u += '/messages';
            else if (!u.endsWith('/')) u += '/v1/messages';
        }
        let hdrs = {"Content-Type": "application/json", "X-Target-Url": u};
        let bdy = {};
        if (conf.apiFormat === 'openai') {
            hdrs["Authorization"] = \`Bearer \${conf.apiKey}\`;
            if (u.includes('models.github.ai/')) {
                hdrs["Accept"] = "application/vnd.github+json";
                hdrs["X-GitHub-Api-Version"] = "2022-11-28";
            }
            bdy={model:modelName,messages:[{role:"user",content:conf.prompt}],stream:true,stream_options:{"include_usage":true}};
        }
        else if (conf.apiFormat === 'anthropic') { hdrs["x-api-key"]=conf.apiKey; hdrs["anthropic-version"]="2023-06-01"; bdy={model:modelName,messages:[{role:"user",content:conf.prompt}],max_tokens:1024,stream:true}; }

        try {
            const res = await fetch('/proxy', {method:"POST", headers:hdrs, body:JSON.stringify(bdy)});
            if (!res.ok) throw new Error(await res.text());
            const reader = res.body.getReader(); let dec = new TextDecoder("utf-8"); let buf = "";
            let anthropicAccum = 0;
            while (true) {
                if (cancelRequested) { reader.cancel(); throw new Error('Canceled by User'); }
                const { done, value } = await reader.read(); if (done) break;
                buf += dec.decode(value, { stream: true }); const lines = buf.split('\\n'); buf = lines.pop();
                let txt = "";
                let thinkingTxt = "";
                let sawEvent = false;
                for (let l of lines) {
                    l = l.trim(); if (!l || l.startsWith(':')) continue;
                    if (l.startsWith('data: ')) {
                        const d = l.slice(6); if (d === '[DONE]') continue;
                        try {
                            const j = JSON.parse(d);
                            sawEvent = true;
                            if (conf.apiFormat === 'openai') {
                                const delta = j.choices?.[0]?.delta || {};
                                thinkingTxt += collectText(delta.reasoning_content) || collectText(delta.reasoning) || collectText(delta.thinking);
                                txt += collectText(delta.content);
                                if (j.usage?.completion_tokens) { rawT = j.usage.completion_tokens; exactT=true; }
                            }
                            else if (conf.apiFormat === 'anthropic') {
                                if (j.type === 'content_block_delta') {
                                    if (j.delta?.type === 'thinking_delta') thinkingTxt += j.delta.thinking || '';
                                    else if (j.delta?.type === 'text_delta') txt += j.delta.text || '';
                                }
                                if(j.type === 'message_delta' && j.usage?.output_tokens){ anthropicAccum+=j.usage.output_tokens; rawT=anthropicAccum; exactT=true;}
                            }
                                                    } catch(e) {}
                    }
                }
                if (sawEvent && firstEventT === null) {
                    firstEventT = performance.now();
                    updateMetricsTracker({ttft: (firstEventT - startT)/1000, status: \`Streaming [\${modelName}]\`});
                }
                if (thinkingTxt && firstThinkingT === null) {
                    firstThinkingT = performance.now();
                    updateMetricsTracker({thinking: (firstThinkingT - startT)/1000});
                }
                if (txt && firstAnswerT === null) {
                    firstAnswerT = performance.now();
                    updateMetricsTracker({answer: (firstAnswerT - startT)/1000});
                }
                if (txt) {
                    out += txt;
                    const now = performance.now();
                    const elapsed = (now - startT)/1000;
                    const curAnswer = firstAnswerT ? (firstAnswerT - startT)/1000 : elapsed;
                    const curT = exactT && rawT>0 ? rawT : Math.max(1, Math.ceil((out.match(/[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/g)?.length||0)*1.5 + (out.replace(/[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/g,' ').match(/[a-zA-Z0-9_]+/g)?.length||0)*1.3));
                    const curSpd = curT / Math.max(0.01, elapsed - curAnswer);
                    updateMetricsTracker({output: out, speed: curSpd, unit: exactT?'tok/s':'~tok/s', tokens: curT, total: elapsed});
                }
            }
            const endT = performance.now();
            let ttft = firstEventT ? (firstEventT - startT)/1000 : (endT - startT)/1000;
            let thinking = firstThinkingT ? (firstThinkingT - startT)/1000 : null;
            let answer = firstAnswerT ? (firstAnswerT - startT)/1000 : ttft;
            let total = (endT - startT)/1000;
            let finalT = exactT && rawT>0 ? rawT : Math.max(1, Math.ceil((out.match(/[\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uF900-\\uFAFF]/g)?.length||0)*1.5 + (out.replace(/[\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uF900-\\uFAFF]/g,' ').match(/[a-zA-Z0-9_]+/g)?.length||0)*1.3));
            let spd = finalT / Math.max(0.01, total - answer);
            
            updateMetricsTracker({ttft, thinking, answer, speed: spd, unit: exactT?'tok/s':'~tok/s', total, status: \`Done: \${modelName}\`, output: out, tokens: finalT});
            saveHistory({ time: new Date().toISOString(), round: r, provider: elements.presetMenu.options[elements.presetMenu.selectedIndex].text, model: modelName, ttft, thinking, answer, speed: spd, total });
        } catch (e) {
            updateMetricsTracker({status: e.message==='Canceled by User'?i18n[currentLang]['canceled']:'Failed', output: 'Err: '+e.message});
        }
    }

    loadConfig();
    renderDashboardRecent();
</script>
</body>
</html>`;
