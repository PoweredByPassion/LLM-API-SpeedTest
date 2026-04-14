export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // 1. CORS Preflight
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

    // 2. Serve Frontend UI
    if (url.pathname === "/") {
      return new Response(htmlContent, {
        headers: { "Content-Type": "text/html;charset=UTF-8" }
      });
    }

    // 3. Proxy LLM API Requests
    if (url.pathname === "/proxy" && (request.method === "POST" || request.method === "GET")) {
      const targetUrl = request.headers.get("X-Target-Url");
      if (!targetUrl) {
        return new Response("Missing X-Target-Url header", { status: 400 });
      }

      // Clone headers and strictly remove proxy-specific ones.
      // We NEVER console.log the headers or request body here, ensuring APIs keys are safe.
      const newHeaders = new Headers(request.headers);
      newHeaders.delete("X-Target-Url");
      newHeaders.delete("X-Provider");
      newHeaders.delete("Host");
      newHeaders.delete("Origin");
      newHeaders.delete("Referer");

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
        tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    colors: {
                        dark: '#0f172a',
                        card: '#1e293b',
                        primary: '#3b82f6'
                    }
                }
            }
        }
    </script>
    <style>
        body { background-color: #0f172a; color: #f8fafc; font-family: 'Inter', sans-serif; }
        .glass { background: rgba(30, 41, 59, 0.7); backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.1); }
        .input-css { width: 100%; background: #0f172a; border: 1px solid #334155; border-radius: 0.5rem; padding: 0.5rem 0.75rem; color: #f8fafc; outline: none; transition: border-color 0.2s; }
        .input-css:focus { border-color: #3b82f6; }
        .label-css { display: block; font-size: 0.875rem; font-weight: 500; color: #94a3b8; margin-bottom: 0.25rem; }
        
        /* Custom Scrollbar */
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: #0f172a; }
        ::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: #475569; }
    </style>
</head>
<body class="min-h-screen p-4 md:p-8">

<div class="max-w-6xl mx-auto">
    <!-- Header -->
    <header class="mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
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

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        <!-- Left Column: Config -->
        <div class="lg:col-span-4 space-y-6">
            <div class="glass rounded-xl p-6 shadow-xl">
                <h2 class="text-xl font-semibold mb-4 text-white flex items-center">
                    <svg class="w-5 h-5 mr-2 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                    <span data-i18n="config">Configuration</span>
                </h2>
                
                <div class="space-y-4">
                    <!-- Preset Selection -->
                    <div>
                        <label class="label-css" data-i18n="preset">Preset Provider (预设供应商)</label>
                        <select id="presetProvider" class="input-css cursor-pointer font-semibold text-blue-300">
                            <!-- Populated by JS -->
                        </select>
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                        <div class="col-span-2">
                            <label class="label-css" data-i18n="protocol">Protocol Format (协议格式)</label>
                            <select id="apiFormat" class="input-css cursor-pointer bg-slate-800 text-xs">
                                <option value="openai">OpenAI (v1/chat/completions)</option>
                                <option value="anthropic">Anthropic (v1/messages)</option>
                                <option value="gemini">Google Gemini</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label class="label-css" data-i18n="apiUrl">API URL</label>
                        <input type="text" id="apiUrl" class="input-css text-xs" placeholder="https://api.openai.com/v1/chat/completions">
                    </div>

                    <div>
                        <div class="flex justify-between items-center mb-1">
                            <label class="label-css mb-0 text-emerald-400" data-i18n="models">Models (Batch: comma/space separated)</label>
                            <button id="fetchModelsBtn" class="text-xs font-semibold text-blue-400 hover:text-blue-300 transition px-2 py-0.5 bg-blue-500/10 border border-blue-500/30 rounded" data-i18n="fetchModels">Fetch Models</button>
                        </div>
                        <textarea id="modelNames" rows="3" class="input-css font-mono text-xs resize-none leading-relaxed" placeholder="gpt-4o\ngpt-3.5-turbo"></textarea>
                    </div>

                    <div>
                        <label class="label-css"><span data-i18n="apiKey">API Key</span> <span class="text-xs text-rose-400 font-normal ml-1">🔒 Local Only</span></label>
                        <input type="password" id="apiKey" class="input-css" placeholder="sk-...">
                    </div>
                </div>
            </div>

            <!-- Test Controls -->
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
                    <button id="mainActionBtn" class="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 flex justify-center items-center shadow-lg shadow-blue-500/30">
                        <span id="btnText" data-i18n="startTest">Start Batch Test</span>
                    </button>
                </div>
            </div>
        </div>

        <!-- Right Column: Results & History -->
        <div class="lg:col-span-8 space-y-6">
            
            <!-- Realtime Metrics -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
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
                    <div class="text-xs text-slate-400 mb-1" data-i18n="speed">Speed <span id="speedUnit" class="text-[10px] text-slate-500">(tok/s)</span></div>
                    <div id="metricSpeed" class="text-2xl font-bold text-white">-</div>
                </div>
                <div class="glass p-4 rounded-xl shadow-lg border-l-4 border-orange-500">
                    <div class="text-xs text-slate-400 mb-1" data-i18n="total">Total Time <span class="text-[10px] text-slate-500">(s)</span></div>
                    <div id="metricTotal" class="text-2xl font-bold text-white">-</div>
                </div>
            </div>

            <!-- Output Preview -->
            <div class="glass rounded-xl p-6 shadow-xl h-64 flex flex-col relative">
                <div class="flex justify-between items-center mb-3">
                    <h2 class="text-sm font-semibold text-slate-400 flex items-center uppercase tracking-wider" data-i18n="preview">Response Preview</h2>
                    <span id="tokenCounter" class="text-xs font-mono text-slate-500">Tokens: 0</span>
                </div>
                <div id="outputText" class="flex-1 overflow-y-auto w-full rounded p-3 bg-dark/50 text-slate-300 text-sm whitespace-pre-wrap leading-relaxed border border-slate-700/50">Awaiting test...</div>
            </div>

            <!-- History Table -->
            <div class="glass rounded-xl p-6 shadow-xl">
                <div class="flex flex-wrap justify-between items-center mb-4 gap-2">
                    <h2 class="text-lg font-semibold text-white" data-i18n="history">Test History</h2>
                    <div class="flex gap-2">
                        <button id="clearHistoryBtn" class="px-3 py-1.5 text-xs font-medium text-rose-400 bg-rose-400/10 rounded-md hover:bg-rose-400/20 transition border border-rose-400/20" data-i18n="clear">Clear</button>
                        <button id="exportCsvBtn" class="px-3 py-1.5 text-xs font-medium text-blue-400 bg-blue-400/10 rounded-md hover:bg-blue-400/20 transition border border-blue-400/20" data-i18n="export">Export CSV</button>
                    </div>
                </div>
                
                <div class="overflow-x-auto">
                    <table class="w-full text-left text-sm whitespace-nowrap">
                        <thead class="text-xs text-slate-400 uppercase bg-dark/50 rounded-t-lg">
                            <tr>
                                <th class="px-4 py-3 rounded-tl-lg">Time</th>
                                <th class="px-4 py-3">Round</th>
                                <th class="px-4 py-3">Provider / Model</th>
                                <th class="px-4 py-3">TTFT (s)</th>
                                <th class="px-4 py-3">Speed (t/s)</th>
                                <th class="px-4 py-3 rounded-tr-lg">Total (s)</th>
                            </tr>
                        </thead>
                        <tbody id="historyTableBody" class="divide-y divide-slate-800">
                            <!-- Rows injected via JS -->
                        </tbody>
                    </table>
                </div>
            </div>

        </div>
    </div>
</div>

<script>
    // i18n Data Dictionary
    const i18n = {
        en: {
            title: "LLM API Speed Test",
            desc: "Batch Testing Provider TTFT & Token Output Speed (tok/s).",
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
            speed: "Speed",
            total: "Total Time",
            preview: "Response Preview",
            history: "Test History",
            clear: "Clear",
            export: "Export CSV",
            idle: "Idle",
            canceling: "Canceling...",
            canceled: "Canceled",
            cooldown: "Cooldown (1s)..."
        },
        zh: {
            title: "大模型测速平台",
            desc: "一键批量测试主流厂商首字生成时间 (TTFT) 与解析速度 (tok/s)",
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
            ttft: "首字耗时",
            speed: "生成速率",
            total: "总耗时",
            preview: "实时流回显",
            history: "历史记录",
            clear: "清空",
            export: "导出 CSV",
            idle: "空闲等待",
            canceling: "正在停止...",
            canceled: "已取消",
            cooldown: "冷却中 (1s)..."
        }
    };
    
    let currentLang = localStorage.getItem('llm_speed_lang') || 'zh';

    function applyI18n() {
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (i18n[currentLang][key]) {
                // Keep span elements intact for labels if they exist
                if (el.querySelector('span')) {
                    const spanTag = el.querySelector('span').outerHTML;
                    el.innerHTML = i18n[currentLang][key] + ' ' + spanTag;
                } else {
                    el.innerText = i18n[currentLang][key];
                }
            }
        });
        document.getElementById('langToggleBtn').innerText = currentLang === 'en' ? '中文' : 'EN';
    }

    // Extensive Provider Presets
    const presetProviders = {
        custom_openai: { name: "自定义 (OpenAI兼容) - Custom", format: "openai", url: "", model: "" },
        openai: { name: "OpenAI Official", format: "openai", url: "https://api.openai.com/v1/chat/completions", model: "gpt-3.5-turbo\\ngpt-4o" },
        anthropic: { name: "Claude Official", format: "anthropic", url: "https://api.anthropic.com/v1/messages", model: "claude-3-haiku-20240307\\nclaude-3-5-sonnet-20240620" },
        alaya: { name: "Alaya Code", format: "openai", url: "https://api.alayanew.com/v1/chat/completions", model: "alaya-chat" },
        deepseek: { name: "DeepSeek", format: "openai", url: "https://api.deepseek.com/chat/completions", model: "deepseek-chat\\ndeepseek-coder" },
        siliconflow: { name: "SiliconFlow (硅基流动)", format: "openai", url: "https://api.siliconflow.cn/v1/chat/completions", model: "Qwen/Qwen2.5-7B-Instruct\\nTHUDM/glm-4-9b-chat" },
        zhipu: { name: "Zhipu GLM (智谱清言)", format: "openai", url: "https://open.bigmodel.cn/api/paas/v4/chat/completions", model: "glm-4-flash\\nglm-4-plus" },
        moonshot: { name: "Kimi (Moonshot)", format: "openai", url: "https://api.moonshot.cn/v1/chat/completions", model: "moonshot-v1-8k" },
        bailian: { name: "Bailian (阿里云百炼)", format: "openai", url: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions", model: "qwen-turbo\\nqwen-max" },
        minimax: { name: "MiniMax", format: "openai", url: "https://api.minimax.chat/v1/text/chatcompletion_v2", model: "abab6.5s-chat" },
        stepfun: { name: "StepFun (阶跃星辰)", format: "openai", url: "https://api.stepfun.com/v1/chat/completions", model: "step-1-8k" },
        gemini: { name: "Google Gemini", format: "gemini", url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:streamGenerateContent?alt=sse", model: "gemini-1.5-flash" },
        openrouter: { name: "OpenRouter", format: "openai", url: "https://openrouter.ai/api/v1/chat/completions", model: "openai/gpt-3.5-turbo" },
        github_models: { name: "GitHub Copilot Models", format: "openai", url: "https://models.inference.ai.azure.com/chat/completions", model: "gpt-4o" }
    };

    // DOM Elements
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
        fetchModelsBtn: document.getElementById('fetchModelsBtn'),
        langToggleBtn: document.getElementById('langToggleBtn'),
        outText: document.getElementById('outputText'),
        historyBody: document.getElementById('historyTableBody'),
        mStatus: document.getElementById('metricStatus'),
        mTTFT: document.getElementById('metricTTFT'),
        mSpeed: document.getElementById('metricSpeed'),
        mTotal: document.getElementById('metricTotal'),
        mUnit: document.getElementById('speedUnit'),
        mRound: document.getElementById('roundIndicator'),
        mTokens: document.getElementById('tokenCounter'),
        clearBtn: document.getElementById('clearHistoryBtn'),
        exportBtn: document.getElementById('exportCsvBtn')
    };

    // Global State
    let isTesting = false;
    let cancelRequested = false;
    let history = JSON.parse(localStorage.getItem('llm_speed_history') || '[]');

    // Initialize Presets Menu
    function initPresets() {
        for (const [key, val] of Object.entries(presetProviders)) {
            const opt = document.createElement('option');
            opt.value = key;
            opt.textContent = val.name;
            elements.presetMenu.appendChild(opt);
        }
    }

    // Init Config from LocalStorage
    function loadConfig() {
        initPresets();
        applyI18n();
        const conf = JSON.parse(localStorage.getItem('llm_speed_config') || '{}');
        
        elements.presetMenu.value = conf.preset || 'custom_openai';
        elements.apiFormat.value = conf.apiFormat || presetProviders['custom_openai'].format;
        elements.apiUrl.value = conf.apiUrl || presetProviders['custom_openai'].url;
        elements.modelNames.value = conf.modelNames || presetProviders['custom_openai'].model;
        elements.apiKey.value = conf.apiKey || '';
        
        // Ensure prompt matches default language if nothing stored
        if(conf.prompt) {
            elements.promptText.value = conf.prompt;
        } else {
            elements.promptText.value = 'Hello, please write a short poem about the stars. Reply in Chinese.';
        }
        
        if(conf.rounds) elements.testRounds.value = conf.rounds;
    }

    function saveConfig() {
        localStorage.setItem('llm_speed_config', JSON.stringify({
            preset: elements.presetMenu.value,
            apiFormat: elements.apiFormat.value,
            apiUrl: elements.apiUrl.value,
            modelNames: elements.modelNames.value,
            apiKey: elements.apiKey.value,
            prompt: elements.promptText.value,
            rounds: elements.testRounds.value
        }));
    }

    // Event Listeners
    elements.langToggleBtn.addEventListener('click', () => {
        currentLang = currentLang === 'en' ? 'zh' : 'en';
        localStorage.setItem('llm_speed_lang', currentLang);
        applyI18n();
    });

    elements.presetMenu.addEventListener('change', (e) => {
        const t = presetProviders[e.target.value];
        if (t) {
            elements.apiFormat.value = t.format;
            if(t.url) elements.apiUrl.value = t.url;
            if(t.model) elements.modelNames.value = t.model.replace(/\\s*,\\s*/g, '\\n');
        }
        saveConfig();
    });

    ['apiFormat', 'apiUrl', 'modelNames', 'apiKey', 'promptText', 'testRounds'].forEach(id => {
        document.getElementById(id).addEventListener('input', saveConfig);
    });

    elements.mainBtn.addEventListener('click', toggleTest);
    elements.clearBtn.addEventListener('click', clearHistory);
    elements.exportBtn.addEventListener('click', exportCSV);
    elements.fetchModelsBtn.addEventListener('click', fetchModelsList);

    // Fetch Models logic
    async function fetchModelsList() {
        saveConfig();
        const url = elements.apiUrl.value;
        const apiKey = elements.apiKey.value;

        if (!url || !apiKey) {
            alert(currentLang === 'zh' ? '请先填写 API URL 和 API Key 才能获取模型' : 'Please fill API URL and Key first');
            return;
        }
        
        let modelsUrl = url;
        if (modelsUrl.includes('/chat/completions')) {
            modelsUrl = modelsUrl.replace('/chat/completions', '/models');
        } else if (modelsUrl.endsWith('/v1')) {
            modelsUrl += '/models';
        } else {
            const match = modelsUrl.match(/^(.*\\/v\\d+(?:beta)?)/);
            if (match) modelsUrl = match[1] + '/models';
            else modelsUrl += '/models';
        }

        try {
            elements.mStatus.textContent = currentLang === 'zh' ? '正在拉取...' : 'Fetching...';
            const reqInit = {
                method: 'GET',
                headers: { "Authorization": \`Bearer \${apiKey}\`, "X-Target-Url": modelsUrl }
            };
            const response = await fetch('/proxy', reqInit);
            if (!response.ok) throw new Error(\`HTTP \${response.status}\`);
            const data = await response.json();
            
            let modelIds = [];
            if (data.data && Array.isArray(data.data)) {
                modelIds = data.data.map(m => m.id);
            } else if (Array.isArray(data)) {
                modelIds = data.map(m => m.id || m);
            }
            
            if (modelIds.length > 0) {
                elements.modelNames.value = modelIds.join('\\n');
                saveConfig();
                elements.mStatus.textContent = i18n[currentLang]['idle'];
                alert(currentLang === 'zh'? \`✅ 成功拉取 \${modelIds.length} 个模型！\` : \`✅ Successfully fetched \${modelIds.length} models!\`);
            } else {
                throw new Error("Data structure not supported or empty");
            }
        } catch(err) {
            console.error(err);
            alert((currentLang === 'zh' ? '获取失败: ' : 'Failed to fetch: ') + err.message);
            elements.mStatus.textContent = i18n[currentLang]['idle'];
        }
    }

    function updateMetricsTracker(ttft, speed, unit, ttime, status, text, roundStr, tokenCount) {
        if(ttft !== null && ttft !== undefined) elements.mTTFT.textContent = ttft.toFixed(3);
        if(status) {
             const lowerStatus = status.toLowerCase();
             if(i18n[currentLang][lowerStatus]) elements.mStatus.textContent = i18n[currentLang][lowerStatus];
             else elements.mStatus.textContent = status;
        }
        if(text !== null) elements.outText.textContent = text;
        if(roundStr !== undefined) elements.mRound.textContent = roundStr;
        if(tokenCount !== undefined) elements.mTokens.textContent = \`Tokens: \${tokenCount}\`;

        if(speed !== null && speed !== undefined) {
            elements.mSpeed.textContent = speed.toFixed(1);
            elements.mUnit.textContent = \`(\${unit})\`;
        }
        if(ttime !== null && ttime !== undefined) {
            elements.mTotal.textContent = ttime.toFixed(2);
        }
    }

    async function toggleTest() {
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
        
        if(!conf.apiUrl || !conf.apiKey || models.length === 0) {
            alert(currentLang === 'zh' ? '请填写 API URL, 模型名称及 API Key' : 'Please fill in API URL, Models, and API Key.');
            return;
        }

        isTesting = true;
        cancelRequested = false;
        
        // Update Button State to Cancel
        elements.btnText.textContent = i18n[currentLang]['stopTest'];
        elements.mainBtn.classList.replace('bg-blue-600', 'bg-rose-600');
        elements.mainBtn.classList.replace('hover:bg-blue-500', 'hover:bg-rose-500');
        elements.mainBtn.classList.replace('shadow-blue-500/30', 'shadow-rose-500/30');

        try {
            for (let r = 1; r <= rounds; r++) {
                if (cancelRequested) break;
                
                for (let i = 0; i < models.length; i++) {
                    if (cancelRequested) break;
                    
                    const m = models[i];
                    updateMetricsTracker(
                        0.00, 0.0, 'tok/s', 0.00, 
                        \`Testing [\${m}]\`, '', 
                        rounds > 1 ? \`R: \${r}/\${rounds}\` : '', 0
                    );
                    
                    await runSingleAPITest(conf, m, r, i);
                    
                    // Small delay between calls
                    if (!cancelRequested && (i < models.length - 1 || r < rounds)) {
                        updateMetricsTracker(null, null, null, null, 'Cooldown (1s)...');
                        await new Promise(resolve => setTimeout(resolve, 1000));
                    }
                }
            }
        } finally {
            isTesting = false;
            cancelRequested = false;
            // Restore Button State
            elements.btnText.textContent = i18n[currentLang]['startTest'];
            elements.mainBtn.classList.replace('bg-rose-600', 'bg-blue-600');
            elements.mainBtn.classList.replace('hover:bg-rose-500', 'hover:bg-blue-500');
            elements.mainBtn.classList.replace('bg-slate-600', 'bg-blue-600');
            elements.mainBtn.classList.replace('shadow-rose-500/30', 'shadow-blue-500/30');
            if(!elements.mStatus.textContent.includes('Failed')) {
                elements.mStatus.textContent = i18n[currentLang]['idle'];
            }
            elements.mRound.textContent = '';
        }
    }

    async function runSingleAPITest(conf, modelName, currentRound, idxInRound) {
        const startTime = performance.now();
        let firstTokenTime = null;
        let outputContent = "";
        
        let exactTokens = 0;
        let isExactToken = false;
        let totalChars = 0;

        const reqInit = buildRequest(conf, modelName);

        try {
            let actualTargetUrl = conf.apiUrl;
            if (conf.apiFormat === 'gemini') {
                actualTargetUrl = conf.apiUrl.replace('{model}', modelName);
            }
            reqInit.headers["X-Target-Url"] = actualTargetUrl;

            const response = await fetch('/proxy', reqInit);

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(\`HTTP \${response.status}: \${errorText}\`);
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder("utf-8");
            let buffer = "";

            while (true) {
                if (cancelRequested) {
                    reader.cancel();
                    throw new Error('Canceled by User');
                }

                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\\n');
                buffer = lines.pop();

                let newText = "";

                for (let line of lines) {
                    line = line.trim();
                    if (!line || line.startsWith(':')) continue;
                    
                    if (line.startsWith('data: ')) {
                        const dataStr = line.slice(6);
                        if (dataStr === '[DONE]') continue;

                        try {
                            const parsed = parseProviderChunk(conf.apiFormat, dataStr);
                            if (parsed.text) newText += parsed.text;
                            if (parsed.usageTokens > 0) {
                                exactTokens = parsed.usageTokens; 
                                isExactToken = true;
                            }
                        } catch(e) { } 
                    }
                }

                if (newText.length > 0 && firstTokenTime === null) {
                    firstTokenTime = performance.now();
                    const ttftSecs = (firstTokenTime - startTime) / 1000;
                    updateMetricsTracker(ttftSecs);
                }

                if (newText.length > 0) {
                    outputContent += newText;
                    totalChars += newText.length;
                    
                    elements.outText.textContent = outputContent;
                    elements.outText.scrollTop = elements.outText.scrollHeight;
                }
            }

            const endTime = performance.now();
            let finalTTFT = firstTokenTime ? (firstTokenTime - startTime) / 1000 : (endTime - startTime) / 1000;
            let finalTotal = (endTime - startTime) / 1000;
            
            let finalOutputTokens = exactTokens;
            let unitStr = 'tok/s';
            if (!isExactToken || finalOutputTokens === 0) {
                finalOutputTokens = estimateTokens(outputContent);
                unitStr = '~tok/s'; 
            }
            
            let genTime = finalTotal - finalTTFT;
            if (genTime < 0.01) genTime = finalTotal; 
            const speed = finalOutputTokens / genTime;
            
            updateMetricsTracker(finalTTFT, speed, unitStr, finalTotal, \`Done: \${modelName}\`, outputContent, undefined, finalOutputTokens);
            
            saveHistory({
                time: new Date().toISOString(),
                round: currentRound,
                provider: elements.presetMenu.options[elements.presetMenu.selectedIndex].text,
                model: modelName,
                ttft: finalTTFT,
                speed: speed,
                total: finalTotal
            });

        } catch (error) {
            console.error("Test Error:", error);
            if (error.message === 'Canceled by User') {
                updateMetricsTracker(null, null, null, null, i18n[currentLang]['canceled'], 'Flow forcefully stopped.');
            } else {
                updateMetricsTracker(null, null, null, null, \`Failed\`, 'Error: ' + error.message);
            }
        }
    }

    function buildRequest(conf, targetModel) {
        let headers = {
            "Content-Type": "application/json"
        };
        let body = {};

        if (conf.apiFormat === 'openai') {
            headers["Authorization"] = \`Bearer \${conf.apiKey}\`;
            body = {
                model: targetModel,
                messages: [{role: "user", content: conf.prompt}],
                stream: true,
                stream_options: {"include_usage": true} 
            };
        } else if (conf.apiFormat === 'anthropic') {
            headers["x-api-key"] = conf.apiKey;
            headers["anthropic-version"] = "2023-06-01";
            body = {
                model: targetModel,
                messages: [{role: "user", content: conf.prompt}],
                max_tokens: 1024,
                stream: true
            };
        } else if (conf.apiFormat === 'gemini') {
            headers["x-goog-api-key"] = conf.apiKey;
            body = {
                contents: [{parts:[{text: conf.prompt}]}]
            };
        }

        return {
            method: "POST",
            headers: headers,
            body: JSON.stringify(body)
        };
    }

    let accumAnthropicTokens = 0; 

    function estimateTokens(text) {
        if (!text) return 0;
        const cjkRegex = /[\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uF900-\\uFAFF]/g;
        const cjkMatch = text.match(cjkRegex);
        const cjkCount = cjkMatch ? cjkMatch.length : 0;
        
        const textWithoutCjk = text.replace(cjkRegex, ' ');
        const wordRegex = /[a-zA-Z0-9_]+/g;
        const wordMatch = textWithoutCjk.match(wordRegex);
        const wordCount = wordMatch ? wordMatch.length : 0;
        
        const punctRegex = /[^\\w\\s\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uF900-\\uFAFF]/g;
        const punctMatch = textWithoutCjk.match(punctRegex);
        const punctCount = punctMatch ? punctMatch.length : 0;
        
        const est = (cjkCount * 1.5) + (wordCount * 1.3) + (punctCount * 1.0);
        return Math.max(1, Math.ceil(est));
    }

    function parseProviderChunk(format, dataStr) {
        let res = { text: "", usageTokens: 0 };
        const json = JSON.parse(dataStr);
        
        if (format === 'openai') {
            res.text = json.choices?.[0]?.delta?.content || "";
            if (json.usage && json.usage.completion_tokens) {
                res.usageTokens = json.usage.completion_tokens; 
            }
        } else if (format === 'anthropic') {
            if (json.type === 'content_block_delta' && json.delta?.text) {
                res.text = json.delta.text;
            }
            if (json.type === 'message_delta' && json.usage?.output_tokens) {
                accumAnthropicTokens += json.usage.output_tokens;
                res.usageTokens = accumAnthropicTokens;
            }
        } else if (format === 'gemini') {
            res.text = json.candidates?.[0]?.content?.parts?.[0]?.text || "";
            if (json.usageMetadata?.candidatesTokenCount) {
                res.usageTokens = json.usageMetadata.candidatesTokenCount;
            }
        }
        return res;
    }

    function saveHistory(record) {
        history.unshift(record);
        if (history.length > 200) history.length = 200; 
        localStorage.setItem('llm_speed_history', JSON.stringify(history));
        renderHistory();
    }

    function renderHistory() {
        elements.historyBody.innerHTML = history.map(item => \`
            <tr class="hover:bg-dark/40 transition">
                <td class="px-4 py-3 text-slate-300">\${new Date(item.time).toLocaleTimeString()}</td>
                <td class="px-4 py-3 font-mono text-xs text-slate-500">\${item.round || 1}</td>
                <td class="px-4 py-3 text-xs leading-tight">
                    <span class="block text-slate-300">\${item.provider.split(' ')[0]}</span>
                    <span class="block text-blue-400 font-mono mt-0.5">\${item.model}</span>
                </td>
                <td class="px-4 py-3 font-semibold \${item.ttft < 1 ? 'text-emerald-400' : 'text-orange-400'}">\${item.ttft.toFixed(3)}</td>
                <td class="px-4 py-3 text-purple-400 font-semibold">\${Math.round(item.speed)} <span class="text-[10px] text-slate-500 font-normal">t/s</span></td>
                <td class="px-4 py-3 text-slate-400">\${item.total.toFixed(2)}</td>
            </tr>
        \`).join('');
    }

    function clearHistory() {
        if(confirm(currentLang === 'zh' ? "清空所有测试记录？" : "Clear all test history?")) {
            history = [];
            localStorage.setItem('llm_speed_history', '[]');
            renderHistory();
        }
    }

    function exportCSV() {
        if (history.length === 0) return alert(currentLang === 'zh' ? "没有可导出的数据" : "No history to export.");
        
        const headers = ["Time", "Round", "Provider", "Model", "TTFT(s)", "Speed(t/s)", "TotalTime(s)"];
        const rows = history.map(item => [
            item.time,
            item.round || 1,
            \`"\${item.provider}"\`, 
            item.model, 
            item.ttft.toFixed(3), 
            Math.round(item.speed), 
            item.total.toFixed(2)
        ]);
        
        let csvContent = "data:text/csv;charset=utf-8," 
            + headers.join(",") + "\\n"
            + rows.map(e => e.join(",")).join("\\n");
            
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "llm_speed_batch_results.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // Startup
    loadConfig();
    renderHistory();
</script>
</body>
</html>`;
