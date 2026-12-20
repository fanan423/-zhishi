#!/usr/bin/env node
/**
 * 知时 · 大模型接入体检（一条命令看清「能不能真调」）
 * ================================================================
 *
 * 为什么要有它
 * -----------
 * 接入学校大模型平台（https://llmv1.ahau.edu.cn/v1）时，出错点集中在四处：
 * 地址漏了 /v1、密钥没审核通过、模型名不在授权范围、校外没连 VPN。
 * 这四个错误在程序里都只表现成「调用失败」，靠猜很费时。
 * 本脚本按「网络 → 地址 → 密钥 → 模型」逐层探一遍，每一层都**当场给结论**，
 * 让"到底卡在哪一环"一眼看清，绝不笼统说"连不上"。
 *
 * 用法：
 *   node tools/llm_check.js                 # 体检（读 config/llm.local.json 或环境变量）
 *   node tools/llm_check.js --list          # 额外列出平台可见的模型（有些网关不支持 /models）
 *   node tools/llm_check.js --no-chat       # 只探到「密钥 + 模型可见」就停，不做真实调用（零额度）
 *   node tools/llm_check.js --model <名字>  # 临时指定模型（不改配置）
 *
 * 关于额度：
 *   默认第 ④ 步会**真发一条**「只回四个字」的最小请求——因为「能不能真调」
 *   只有真调过才算数，仅凭 /models 200 不能证明模型可用（模型名写错、授权范围不含
 *   该模型都只有调用时才暴露）。这条请求的 token 数极小，但确实会消耗一点点额度，
 *   所以如实写在这里，不写「不消耗额度」这种假话。不想花这一点额度就加 --no-chat，
 *   此时只做前三层（配置 / 地址 / 密钥），并明确告诉你「未做真实调用」。
 *
 * 退出码：0 = 全通（--no-chat 时为前三层通）；1 = 卡在某层（并打印卡在哪）。
 */
'use strict';

const path = require('path');
const dns = require('dns');
const http = require('http');
const https = require('https');

const ROOT = path.resolve(__dirname, '..');
const openai = require('./agent/llm_openai.js');

const argv = process.argv.slice(2);
const flag = (n) => argv.includes('--' + n);
function opt(name, dflt) {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : dflt;
}

function line(s) { console.log(s); }
function hr() { line('────────────────────────────────────────────────────────────'); }

function pingHost(host) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    let done = false;
    const finish = (ok, note) => { if (!done) { done = true; resolve({ ok, ms: Date.now() - t0, note }); } };
    try {
      const req = http.request({ host, port: 80, path: '/', method: 'HEAD', timeout: 4000 }, () => {});
      req.on('response', () => finish(true, 'TCP 80 有响应'));
      req.on('timeout', () => { req.destroy(); finish(false, '超时（校园网 / VPN 没连上？）'); });
      req.on('error', (e) => finish(false, e.code || e.message));
      req.end();
      setTimeout(() => finish(false, '超时'), 4200);
    } catch (e) { finish(false, e.message); }
  });
}

async function probeModels(cfg) {
  const url = cfg.baseUrl.replace(/\/+$/, '') + '/models';
  try {
    const resp = await fetch(url, {
      headers: { Authorization: 'Bearer ' + cfg.apiKey },
      signal: AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined,
    });
    const text = await resp.text();
    let ids = [];
    try {
      const j = JSON.parse(text);
      ids = (j.data || j.models || []).map((m) => m.id || m.name || m.model).filter(Boolean);
    } catch (e) { /* 非 JSON */ }
    return { ok: resp.ok, status: resp.status, ids, body: text.slice(0, 400) };
  } catch (e) {
    return { ok: false, status: 0, ids: [], body: '', error: e.message };
  }
}

async function main() {
  hr();
  line('  知时 · 大模型接入体检');
  hr();

  /* ⓪ 配置：能不能读出「地址 + 密钥 + 模型」三件套 */
  const cfg = openai.loadConfig();
  const modelOverride = opt('model', '');
  if (modelOverride) { cfg.model = modelOverride; cfg.available = !!(cfg.apiKey && cfg.baseUrl && cfg.model); }

  line('  配置来源：' + (cfg.source === 'env' ? '环境变量 ZHISHI_LLM_*' : cfg.source === 'file' ? 'config/llm.local.json' : '未找到'));
  line('  供应商  ：' + cfg.provider + (cfg.label ? '（' + cfg.label + '）' : ''));
  line('  接口地址：' + (cfg.baseUrl || '（未填）'));
  line('  模型名  ：' + (cfg.model || '（未填）'));
  line('  密钥    ：' + (cfg.apiKey ? '已填（长度 ' + cfg.apiKey.length + '，只显示前后 4 位：'
    + cfg.apiKey.slice(0, 4) + '…' + cfg.apiKey.slice(-4) + '）' : '（未填）'));

  const miss = [];
  if (!cfg.baseUrl) miss.push('接口地址 baseUrl');
  if (!cfg.apiKey) miss.push('密钥 apiKey');
  if (!cfg.model) miss.push('模型名 model');
  if (miss.length) {
    hr();
    line('  ✗ 缺配置：' + miss.join(' / '));
    line('  做法：复制 config/llm.ahau.example.json → config/llm.local.json，把 apiKey 与 model 填上。');
    line('        也可用环境变量 ZHISHI_LLM_API_KEY / ZHISHI_LLM_MODEL 临时给。');
    hr();
    return 1;
  }

  /* ① 地址形态 */
  hr();
  let addrOk = true;
  if (!/\/v1$/.test(cfg.baseUrl.replace(/\/+$/, ''))) {
    line('  ① 地址  ⚠ 结尾不是 /v1 —— 学校文档明确要求保留 /v1，否则会 404 或返回网页');
    addrOk = false;
  } else {
    line('  ① 地址  ✓ 形如 .../v1');
  }

  /* ② 网络：DNS + 连通性 */
  let host = '';
  try { host = new URL(cfg.baseUrl).hostname; } catch (e) { /* ignore */ }
  if (/ahau\.edu\.cn$/i.test(host)) {
    const r = await new Promise((res) => {
      dns.resolve4(host, (err, addrs) => res({ err, addrs }));
    });
    if (r.err) {
      line('  ② 网络  ✗ DNS 解析失败：' + r.err.code + '（是不是没连校园网 / VPN？）');
      return 1;
    }
    line('  ② 网络  ✓ DNS 解析到 ' + r.addrs.join(', '));
    const t = await pingHost(host);
    line('          ' + (t.ok ? '✓' : '✗') + ' 连通性 ' + (t.ok ? '通' : '不通') + '（' + t.ms + 'ms，' + t.note + '）');
    if (!t.ok && /ahau\.edu\.cn$/i.test(host)) {
      line('          ⚠ 校内接口在校外需先登录学校 VPN 客户端（数智安农 / 虚拟专用网络 VPN 服务）');
    }
  } else {
    line('  ② 网络  — 非校内地址，跳过连通性探测');
  }

  /* ③ 密钥 + 模型列表 */
  line('  ③ 密钥  → 请求 ' + cfg.baseUrl.replace(/\/+$/, '') + '/models …');
  const m = await probeModels(cfg);
  let listOk = false;
  if (m.status === 401) {
    line('          ✗ 401 密钥无效（' + (m.body.slice(0, 120) || '') + '）');
    line('          → 回平台「密钥管理」确认：① 密钥状态是生效 ② 审核已通过 ③ 整串重新复制（别带空格/换行）');
    hr();
    return 1;
  }
  if (m.ok && m.ids.length) {
    listOk = true;
    line('          ✓ 可通过（' + m.ids.length + ' 个可见模型）');
    if (flag('list')) {
      m.ids.slice(0, 40).forEach((id) => line('              · ' + id));
      if (m.ids.length > 40) line('              … 还有 ' + (m.ids.length - 40) + ' 个');
    }
    if (cfg.model && !m.ids.some((x) => x === cfg.model)) {
      line('          ⚠ 你填的模型名「' + cfg.model + '」不在可见列表里 —— 用 --list 看可用名，或去「模型广场」复制');
    }
  } else if (m.ok) {
    line('          ✓ 接口通（但网关没给模型列表 —— 学校说明里提到过这种情况，属正常）');
    line('          → 模型名请到「模型广场」里复制授权范围内的那个');
  } else {
    line('          ⚠ /models 返回 ' + (m.status || '无响应') + '：' + (m.error || m.body.slice(0, 120) || '（空）'));
    line('          （有的网关不支持列模型，这不代表密钥有问题；下面直接试一次对话来判断）');
  }

  /* ④ 真实调用（默认做；--no-chat 时如实跳过） */
  if (flag('no-chat')) {
    line('  ④ 调用  — 已跳过（--no-chat）：未做真实调用，因此「模型能不能真用」这一层未验证');
    line('          → 想验证就重跑一次不带 --no-chat 的（会消耗极少额度，一条四字请求）');
    hr();
    line('  ⚠ 三层通过（配置 / 地址 / 密钥），第 ④ 层未验证 —— 不等于「能真调」');
    hr();
    return listOk ? 0 : 1;
  }
  line('  ④ 调用  → 用模型「' + cfg.model + '」发一条最小请求（会消耗极少额度）…');
  const t0 = Date.now();
  const r = await openai.chat(
    [{ role: 'user', content: '只回四个字：配置成功' }],
    { timeoutMs: 45000, temperature: 0, responseFormat: false }
  );
  const ms = Date.now() - t0;
  if (!r.ok) {
    line('          ✗ 调用失败（' + ms + 'ms）');
    line('          错误：' + String(r.error || '').slice(0, 300));
    if (r.hint) line('          提示：' + r.hint);
    if (r.httpStatus === 404) line('          → 常见两种：地址漏 /v1；或模型名与「模型广场」不完全一致（大小写/后缀都要对）');
    if (r.httpStatus === 403) line('          → 密钥没获这个模型的权限：「密钥管理」看授权范围');
    if (r.httpStatus === 429) line('          → 请求太频繁或额度不足：「额度管理」看剩余额度');
    hr();
    return 1;
  }
  line('          ✓ 调用成功（' + ms + 'ms）');
  line('          模型回：' + JSON.stringify(String(r.text || '').slice(0, 120)));
  if (r.downgraded && r.downgraded.length) {
    line('          ⚠ 平台不支持其中某些参数，已自动降级重试：' + r.downgraded.join('、'));
  }

  /* ⑤ 结论 */
  hr();
  line('  ✅ 四层全通：地址 / 网络 / 密钥 / 模型 都没问题，知时可以直接真调。');
  line('  下一步（可跑真的大模型理解层产物回流）：');
  line('     node tools/agent.js --llm --limit 8        # 先小批量试 8 条');
  line('     node tools/agent/export_llm_fields.js      # 把结果回流进 notices.js');
  line('     或直接跑每日整链：node tools/run_daily_update.js');
  hr();
  void addrOk; void listOk;
  return 0;
}

main().then((code) => { process.exitCode = code; }).catch((e) => {
  console.error('体检脚本自身出错：' + (e && e.stack || e));
  process.exitCode = 1;
});
