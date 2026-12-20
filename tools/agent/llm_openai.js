#!/usr/bin/env node
/**
 * 知时 · 通用 OpenAI 兼容大模型直连客户端（自备 API Key 通道）
 * ============================================================================
 *
 * 【为什么要有这一层】
 *   原来的理解 / 推荐只走 WorkBuddy 云 SDK，而 SDK 依赖 WorkBuddy 账号登录态。
 *   登录态会在换机器、长时间不用后过期（坐席上真踩到：返回「需要登录后使用」），
 *   这对"打开即用"的实用版是硬伤。
 *   本层提供第二条**不依赖 WorkBuddy 登录**的通道：任何 OpenAI 兼容接口
 *   （DeepSeek / 通义 / Kimi / 智谱 / OpenAI 官方 …）只要填 baseUrl + key + model
 *   即可真调。服务端代理调用，密钥只在服务端进程内，绝不下发到浏览器。
 *
 * 【通道优先级（由 recommend.js 决定）】
 *   ① 本层（自备 Key，OPENAI 兼容）  → ② WorkBuddy 云 SDK（需登录态）  → ③ 规则降级
 *
 * 【配置来源（优先级高→低）】
 *   1) 环境变量  ZHISHI_LLM_BASE_URL / ZHISHI_LLM_API_KEY / ZHISHI_LLM_MODEL
 *   2) config/llm.local.json       （gitignore + 打包器排除，绝不进提交包）
 *   也可以只给 provider，用内置预设补齐 baseUrl / model：
 *     deepseek | dashscope(通义) | moonshot(Kimi) | zhipu(智谱) | openai
 *
 * 【诚实性】
 *   没配 key / 请求失败 / 输出非 JSON → 如实返回，绝不伪造模型结果。
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const CFG_FILE = path.join(ROOT, 'config', 'llm.local.json');

/** 常见 OpenAI 兼容端点预设：用户只填 provider + key 也能跑 */
const PRESETS = Object.freeze({
  deepseek: { baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat', label: 'DeepSeek' },
  dashscope: { baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus', label: '通义千问' },
  qwen: { baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus', label: '通义千问' },
  moonshot: { baseUrl: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k', label: 'Kimi' },
  kimi: { baseUrl: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k', label: 'Kimi' },
  zhipu: { baseUrl: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash', label: '智谱' },
  openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', label: 'OpenAI' },
  /* 安农大模型公共服务平台（「Token鲨」）。
   * 依据学校《常用模型接入工具使用说明》：
   *   接口地址 https://llmv1.ahau.edu.cn/v1（必须保留结尾 /v1）
   *   模型 ID  = 密钥授权范围内的模型名（在「模型广场」看，各人不同 → 留空必填）
   *   密钥     = 「密钥管理」页申请、管理员审核通过后复制
   * 校外须先登录学校 VPN 客户端。
   * ★ model 故意留空：填错模型名会 404/403，不预设一个猜的名字冒充「已配置」。 */
  ahau: { baseUrl: 'https://llmv1.ahau.edu.cn/v1', model: '', label: '安农大模型平台' },
});

/** 读配置；返回 { available, provider, baseUrl, model, apiKey, source } */
function loadConfig() {
  let file = {};
  try {
    if (fs.existsSync(CFG_FILE)) file = JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')) || {};
  } catch (e) { file = {}; }

  const provider = String(
    process.env.ZHISHI_LLM_PROVIDER || file.provider || ''
  ).trim().toLowerCase();
  const preset = PRESETS[provider] || null;

  const baseUrl = String(
    process.env.ZHISHI_LLM_BASE_URL || file.baseUrl || (preset && preset.baseUrl) || ''
  ).trim().replace(/\/+$/, '');
  const model = String(
    process.env.ZHISHI_LLM_MODEL || file.model || (preset && preset.model) || ''
  ).trim();
  const apiKey = String(process.env.ZHISHI_LLM_API_KEY || file.apiKey || '').trim();

  const fromEnv = !!(process.env.ZHISHI_LLM_API_KEY || process.env.ZHISHI_LLM_BASE_URL);
  return {
    available: !!(apiKey && baseUrl && model),
    provider: provider || (preset ? provider : 'custom'),
    label: preset ? preset.label : (provider || '自定义'),
    baseUrl, model, apiKey,
    source: fromEnv ? 'env' : (file.apiKey ? 'file' : 'none'),
  };
}

/** 供前端展示的脱敏状态（绝不含 key / baseUrl 细节） */
function publicStatus() {
  const c = loadConfig();
  return {
    channel: 'openai-compatible',
    available: c.available,
    provider: c.provider,
    label: c.label,
    model: c.available ? c.model : null,
    configSource: c.source,
  };
}

/**
 * 把 SSE 流里的 content 拼成完整文本。
 * OpenAI 兼容流：每行 `data: {...}`，结束 `data: [DONE]`。
 * 同时兼容某些实现把整段 JSON 一次性返回（非流）。
 */
async function readStream(resp) {
  const ct = String(resp.headers && resp.headers.get ? (resp.headers.get('content-type') || '') : '');
  if (ct.indexOf('application/json') >= 0 && ct.indexOf('text/event-stream') < 0) {
    const j = await resp.json();
    const d = j.choices && j.choices[0];
    return (d && (d.message && d.message.content || d.text)) || '';
  }
  const reader = resp.body && resp.body.getReader
    ? resp.body.getReader()
    : null;
  if (!reader) {
    const txt = await resp.text();
    return extractFromSseText(txt);
  }
  const decoder = new TextDecoder('utf-8');
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
  }
  return extractFromSseText(buf);
}

function extractFromSseText(text) {
  let answer = '';
  String(text || '').split(/\r?\n/).forEach((line) => {
    const s = line.trim();
    if (!s || s.indexOf('data:') !== 0) return;
    const payload = s.slice(5).trim();
    if (!payload || payload === '[DONE]') return;
    try {
      const j = JSON.parse(payload);
      const d = j.choices && j.choices[0] && j.choices[0].delta;
      if (d && d.content) answer += d.content;
      // 兼容 delta 里没有、message 里有的实现
      if (!answer) {
        const m = j.choices && j.choices[0] && j.choices[0].message;
        if (m && m.content) answer += m.content;
      }
    } catch (e) { /* 忽略半行 / 心跳 */ }
  });
  return answer;
}

/**
 * 一次 HTTP 调用（不做任何降级判断，只负责发出去 + 拿回文本）。
 * @returns {Promise<{ok:boolean, text:string, httpStatus?:number, detail?:string, error?:string}>}
 */
async function callOnce(c, body, timeoutMs) {
  const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  const timer = setTimeout(() => { if (ctrl) ctrl.abort(); }, timeoutMs || 60000);
  try {
    const init = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + c.apiKey,
      },
      body: JSON.stringify(body),
    };
    if (ctrl) init.signal = ctrl.signal;
    const resp = await fetch(c.baseUrl.replace(/\/+$/, '') + '/chat/completions', init);
    clearTimeout(timer);
    if (!resp.ok) {
      let detail = '';
      try { detail = (await resp.text()).slice(0, 300); } catch (e) { /* ignore */ }
      return { ok: false, text: '', httpStatus: resp.status,
               detail,
               error: 'HTTP ' + resp.status + (detail ? '：' + detail : '') };
    }
    const text = await readStream(resp);
    return { ok: true, text };
  } catch (e) {
    clearTimeout(timer);
    const msg = (e && e.name === 'AbortError')
      ? '请求超时'
      : ((e && e.message) || String(e));
    return { ok: false, text: '', error: msg };
  }
}

/** 各平台常见错误码 → 一句人话提示（依据学校《常用模型接入工具使用说明》排查表） */
function httpHint(status) {
  if (status === 400) return '请求参数不兼容（部分模型不支持 temperature / response_format）';
  if (401) return 'API Key 无效或未审核通过（「密钥管理」页确认生效再重新复制）';
  if (403) return '密钥未获该模型的调用权限（「密钥管理」看已授权模型范围）';
  if (404) return '接口地址或模型名不对（地址要保留结尾 /v1；模型名去「模型广场」复制）';
  if (status === 429) return '请求过于频繁或额度不足（降低频率 / 看额度管理）';
  if (status >= 500) return '平台或上游模型服务异常（稍后重试或换模型）';
  return '';
}

/**
 * 真调一次（默认流式，遇到不支持流式/参数的模型自动降级重试）。
 *
 * 降级顺序（只在**报错明确指向**该参数缺失时才降级，绝不静默乱改）：
 *   ① 流式 + temperature + response_format（默认）
 *   ② 若报流式不支持        → 关 stream
 *   ③ 若报 temperature 不支持 → 去 temperature
 *   ④ 若报 response_format  → 去 response_format
 * 认证类错误（401/403/404）不重试，直接如实返回（重试也不会变好）。
 *
 * @param {Array}  messages  [{role:'system'|'user', content:'…'}]
 * @param {object} opts      { temperature, timeoutMs, responseFormat, stream }
 * @returns {Promise<{ok:boolean, text:string, model:string, provider:string,
 *                    error?:string, httpStatus?:number, hint?:string, downgraded?:string[]}>}
 */
async function chat(messages, opts) {
  const o = opts || {};
  const c = loadConfig();
  if (!c.available) {
    return { ok: false, text: '', model: null, provider: c.provider,
             error: '未配置自备 API Key（config/llm.local.json 或环境变量）' };
  }
  const tm = o.timeoutMs || 60000;
  const variant = {
    stream: o.stream !== false,
    temperature: true,
    rf: o.responseFormat !== false,
  };
  const downgraded = [];
  let last = null;

  for (let i = 0; i < 4; i += 1) {
    const body = { model: c.model, messages, stream: variant.stream };
    if (variant.temperature) body.temperature = o.temperature == null ? 0.2 : o.temperature;
    if (variant.rf) body.response_format = { type: 'json_object' };

    const r = await callOnce(c, body, tm);
    if (r.ok) {
      return {
        ok: true, text: r.text, model: c.model, provider: c.provider, label: c.label,
        downgraded: downgraded.length ? downgraded : undefined,
      };
    }
    last = r;
    const err = String((r.error || '') + ' ' + (r.detail || ''));
    const st = r.httpStatus;

    /* 认证 / 路径 / 限额类错误：重试无意义，直接返回（带上人话提示） */
    if (st === 401 || st === 403 || st === 404 || st === 429 || (st && st >= 500)) {
      return { ok: false, text: '', model: c.model, provider: c.provider,
               httpStatus: st, error: r.error, hint: httpHint(st) };
    }

    if (variant.stream && /stream/i.test(err) && /not support|unsupport|不支持/i.test(err)) {
      variant.stream = false; downgraded.push('stream=false'); continue;
    }
    if (variant.temperature && /(temperature|top[_\s]?p|UnsupportedParams|unsupported parameter)/i.test(err)) {
      variant.temperature = false; downgraded.push('no temperature'); continue;
    }
    if (variant.rf && /(response_format|json_object)/i.test(err)) {
      variant.rf = false; downgraded.push('no response_format'); continue;
    }
    break;
  }
  return { ok: false, text: '', model: c.model, provider: c.provider,
           httpStatus: last && last.httpStatus, error: (last && last.error) || '调用失败',
           hint: httpHint(last && last.httpStatus),
           downgraded: downgraded.length ? downgraded : undefined };
}

module.exports = {
  PRESETS, CFG_FILE,
  loadConfig, publicStatus, chat,
  available: () => loadConfig().available,
};
