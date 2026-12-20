#!/usr/bin/env node
/**
 * 知时 · 每日整链总控（一条命令跑完「采集 → 理解 → 派生 → 自检」）
 * ================================================================
 *
 * 为什么要有它
 * -----------
 * 一条完整数据更新要按**严格顺序**跑 20 多个脚本，顺序错一步就出脏数据：
 *   · collect 会重编 id → 记忆必须按 URL 重映射（否则张冠李戴）
 *   · fix_mp_titles_tags 会覆盖 audience → 必须再 RESAMPLE_AUDIENCE 重抽
 *   · 重跑采集会重建 notices.js → 必须先重建 LLM 基线，否则回流器误判"手工改动"
 *   · countdown 是相对天数、落盘即冻结 → 每天必须按当天重算
 *   · export_mp_data_to_web 必须在所有改数据脚本之后（网页版唯一数据源）
 * 以前全靠人记，7:30 无人值守时记漏一个就静默产出错数据。
 *
 * 本脚本把这套顺序写死成代码，并做到：
 *   ① 每轮先把上一轮产物备份到 `.cache/_daily_prev/`（remap 的「旧池」就是它）
 *   ② 逐步骤执行、**任何一步非零退出立即停**（不带着坏数据往下跑）
 *   ③ 大模型这一步诚实标注：有 Key 才真调，没有就写「规则/快照，未调模型」
 *   ④ 落一份机器可读的每日报告（`.cache/daily_reports/`）+ 控制台摘要
 *
 * 用法：
 *   node tools/run_daily_update.js                  # 跑完整链路
 *   node tools/run_daily_update.js --dry            # 只打印将执行的步骤
 *   node tools/run_daily_update.js --skip-collect   # 不联网，沿用本轮采集结果
 *   node tools/run_daily_update.js --llm-limit 20   # 本轮最多理解 20 条
 *   node tools/run_daily_update.js --no-checks      # 跳过末尾全量自检
 *   node tools/run_daily_update.js --no-build       # 跳过全部 build（只更新数据）
 *   node tools/run_daily_update.js --pack           # 顺带出提交包（需视频已就位）
 *
 * 退出码：0 = 全链通过且自检全绿；1 = 某步失败或自检有红
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const R = (...a) => path.join(ROOT, ...a);

const argv = process.argv.slice(2);
const flag = (n) => argv.includes('--' + n);
function opt(name, dflt) {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : dflt;
}

const DRY = flag('dry');
const SKIP_COLLECT = flag('skip-collect');
const NO_CHECKS = flag('no-checks');
const NO_BUILD = flag('no-build');
const PACK = flag('pack');
const LLM_LIMIT = parseInt(opt('llm-limit', '12'), 10) || 0;

/* ────────── 本地日期（不用 toISOString：GMT+8 早 8 点前 UTC 还是昨天） ────────── */
function localISO(d) {
  const x = d || new Date();
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0')
    + '-' + String(x.getDate()).padStart(2, '0');
}
const TODAY = localISO();

/* ────────── Python 解释器（与 run_all.js 同一套挑选逻辑） ────────── */
function pickPython() {
  const cands = [
    'C:\\hclaw\\python\\python.exe',
    process.platform === 'win32' ? 'python' : 'python3',
    'python3',
    'python',
  ];
  for (const c of cands) {
    try {
      const r = spawnSync(c, ['-c', 'import sys;print(sys.version_info[0])'],
        { encoding: 'utf8', timeout: 20000 });
      if (r.status === 0) return c;
    } catch (_) { /* 试下一个 */ }
  }
  return process.platform === 'win32' ? 'python' : 'python3';
}
const PYTHON = pickPython();

/* ────────── 备份：把上一轮产物挪到 .cache/_daily_prev/ ────────── */
const PREV_DIR = R('.cache', '_daily_prev');
const PREV_MAP = [
  ['miniprogram/data/notices.js', 'notices.prev.js'],
  ['miniprogram/data/notices.pre_llm.bak.js', 'notices.pre_llm.prev.bak.js'],
  ['push_out/agent_memory.json', 'agent_memory.prev.json'],
  ['web/zhishi-ai.js', 'zhishi-ai.prev.js'],
];

function backupPrev() {
  fs.mkdirSync(PREV_DIR, { recursive: true });
  const arch = path.join(PREV_DIR, 'archive');
  fs.mkdirSync(arch, { recursive: true });
  const copied = [];
  for (const [from, to] of PREV_MAP) {
    const src = R(from);
    if (!fs.existsSync(src)) { copied.push({ from, to, ok: false, note: '不存在，跳过' }); continue; }
    /* 先给上一轮的 prev 留一份按日期归档，方便回滚（同名则覆盖） */
    const prevAbs = path.join(PREV_DIR, to);
    if (fs.existsSync(prevAbs)) {
      fs.copyFileSync(prevAbs, path.join(arch, TODAY + '__' + to));
    }
    fs.copyFileSync(src, prevAbs);
    copied.push({ from, to, ok: true, bytes: fs.statSync(prevAbs).size });
  }
  return copied;
}

/* ────────── 步骤定义 ────────── */
/* kind: 'py' | 'node'；optional=true 的步骤失败只记录、不中断 */
const STEPS = [];

if (!SKIP_COLLECT) {
  STEPS.push(
    { id: 'collect', name: '① 采集公开通知', kind: 'py', args: ['tools/collect_notices.py'] },
    { id: 'reclean', name: '①½ 重清洗标题/标签', kind: 'py', args: ['tools/reclean_titles.py'] },
  );
}
STEPS.push(
  { id: 'inject_real', name: '② 注入真实通知（裸原文）', kind: 'py', args: ['tools/inject_real_into_mp.py'] },
  { id: 'inject_digest', name: '③ 理解层抽要素（规则）', kind: 'py', args: ['tools/inject_digest_into_mp.py'] },
  { id: 'fix_titles', name: '④ 清洗标题/标签', kind: 'py', args: ['tools/fix_mp_titles_tags.py'] },
  {
    id: 'resample_audience', name: '④½ 重抽受众（fix 会覆盖 audience，必须补）',
    kind: 'py', args: ['tools/inject_digest_into_mp.py'], env: { RESAMPLE_AUDIENCE: '1' },
  },
  { id: 'countdown', name: '⑤ 重算 countdown（冻结值 → 当天）', kind: 'node', args: ['tools/refresh_countdowns.js'] },
  {
    id: 'remap_memory', name: '⑥ 记忆与 AI 快照按 URL 重映射',
    kind: 'node', args: ['tools/remap_memory_by_url.js', '--prev', '.cache/_daily_prev/notices.prev.js'],
  },
  { id: 'reset_baseline', name: '⑦ 重建 LLM 回流基线', kind: 'node', args: ['tools/agent/reset_llm_baseline.js'] },
);

/* 大模型这一步是**条件**的：没有自备 Key 就如实跳过，绝不假装调过 */
STEPS.push({
  id: 'llm',
  name: '⑧ 大模型理解（有 Key 才真调）',
  kind: 'node',
  args: ['tools/agent.js', '--llm', '--quiet', '--limit', String(LLM_LIMIT)],
  env: { AGENT_SOURCE: 'local' },
  conditional: 'llm',
});
STEPS.push(
  { id: 'export_llm', name: '⑨ 大模型产物回流', kind: 'node', args: ['tools/agent/export_llm_fields.js'] },
  { id: 'export_web', name: '⑩ 小程序数据 → 网页数据源', kind: 'py', args: ['tools/export_mp_data_to_web.py'] },
  { id: 'demo_pool', name: '⑪ 重建 Demo 合并池', kind: 'py', args: ['tools/refresh_demo_pool.py'] },
  { id: 'src_health', name: '⑪½ 重建来源健康度', kind: 'py', args: ['tools/rebuild_source_health.py'] },
  { id: 'src_web', name: '⑪¾ 来源健康度写入网页', kind: 'py', args: ['tools/export_sources_to_web.py'] },
);

if (!NO_BUILD) {
  STEPS.push(
    { id: 'build_app', name: '⑫ 构建 知时.html', kind: 'node', args: ['tools/build_app.js'] },
    { id: 'build_usable', name: '⑫ 构建 知时_可用版.html', kind: 'node', args: ['tools/build_usable.js'] },
    { id: 'build_pres', name: '⑫ 构建 知时_演示版.html', kind: 'node', args: ['tools/build_presentation.js'] },
    { id: 'build_portal', name: '⑫ 构建 知时门户.html', kind: 'node', args: ['tools/build_portal.js'] },
    { id: 'build_demo', name: '⑫ 构建 交互Demo.html', kind: 'py', args: ['tools/build_demo.py'] },
    { id: 'build_online', name: '⑫ 构建 知时_在线版.html', kind: 'node', args: ['tools/build_online.js'] },
    { id: 'build_rawdata', name: '⑫ 构建 原始数据页', kind: 'py', args: ['tools/build_rawdata_page.py'] },
    { id: 'kpi_sync', name: '⑬ 宣传物料 KPI 现算同步', kind: 'node', args: ['tools/sync_promo_kpi.js'] },
    { id: 'two_versions', name: '⑬½ 两版交付 zip', kind: 'node', args: ['tools/build_two_versions.js'] },
  );
}
if (PACK) {
  STEPS.push(
    { id: 'export_docx', name: '⑭ 导出说明文档 docx', kind: 'py', args: ['tools/export_docx.py', '--sid', '26114015', '--team', '知时队'] },
    {
      id: 'pack', name: '⑭½ 生成提交包',
      kind: 'py',
      args: ['tools/pack_submission.py', '--sid', '26114015', '--team', '知时队',
        '--video', 'dist/26114015+知时队+知时·安农校园信息雷达+演示视频.mp4'],
    },
  );
}
if (!NO_CHECKS) {
  STEPS.push({ id: 'checks', name: '⑮ 全量自检（run_all 27 项）', kind: 'node', args: ['tools/checks/run_all.js'] });
}

/* ────────── 执行 ────────── */
function baseEnv(extra) {
  return Object.assign({}, process.env, {
    PYTHONIOENCODING: 'utf-8',
    PYTHONUTF8: '1',
    FORCE_COLOR: '0',
  }, extra || {});
}

function runStep(step) {
  const cmd = step.kind === 'py' ? PYTHON : process.execPath;
  const t0 = Date.now();
  const r = spawnSync(cmd, step.args, {
    cwd: ROOT, encoding: 'utf8', env: baseEnv(step.env), timeout: 45 * 60 * 1000,
  });
  const ms = Date.now() - t0;
  const stdout = r.stdout || '';
  const stderr = r.stderr || '';
  return {
    id: step.id, name: step.name,
    cmd: (step.kind === 'py' ? 'python ' : 'node ') + step.args.join(' '),
    status: r.status === null ? 'error' : (r.status === 0 ? 'ok' : 'fail'),
    exit: r.status, ms,
    stdout, stderr: (stderr || (r.error ? String(r.error.message || r.error) : '')).slice(0, 4000),
  };
}

/* ────────── 指标现算（读产物，不信任任何打印数字） ────────── */
function loadNotices(file) {
  try {
    delete require.cache[require.resolve(file)];
    return require(file).NOTICES || [];
  } catch (e) { return null; }
}

function metrics() {
  const out = { at: new Date().toISOString(), date: TODAY };
  const mp = loadNotices(R('miniprogram/data/notices.js')) || [];
  const real = mp.filter((n) => n.real);
  out.pool = mp.length;
  out.real = real.length;
  out.demo = mp.length - real.length;
  out.units = new Set(real.map((n) => n.source || '').filter(Boolean)).size;
  out.llm = mp.filter((n) => n.llm).length;
  out.linked = real.filter((n) => n.url && /^https?:/.test(n.url)).length;
  const T = new Date(TODAY + 'T00:00:00');
  let withDdl = 0, valid = 0, expired = 0, badDate = [];
  mp.forEach((n) => {
    if (!n.deadline) return;
    withDdl++;
    const d = new Date(n.deadline + 'T00:00:00');
    if (isNaN(d)) { badDate.push(n.id + ':' + n.deadline); return; }
    d >= T ? valid++ : expired++;
  });
  out.withDeadline = withDdl;
  out.valid = valid;
  out.expired = expired;
  if (badDate.length) out.badDeadline = badDate;

  /* 与上一轮对比：新增/淘汰的 id（按 URL 更稳，但 id 比较足以看规模） */
  const prev = loadNotices(path.join(PREV_DIR, 'notices.prev.js')) || [];
  if (prev.length) {
    const pUrls = new Set(prev.map((n) => String(n.url || '').replace(/^http:/, 'https:').replace(/\/+$/, '')));
    const nUrls = new Set(mp.map((n) => String(n.url || '').replace(/^http:/, 'https:').replace(/\/+$/, '')));
    out.added = [...nUrls].filter((u) => u && !pUrls.has(u)).length;
    out.removed = [...pUrls].filter((u) => u && !nUrls.has(u)).length;
    out.prevPool = prev.length;
  }

  /* 记忆规模：常驻键数（映射后应无丢号爆炸） */
  try {
    const mem = JSON.parse(fs.readFileSync(R('push_out/agent_memory.json'), 'utf8'));
    out.memoryKeys = Object.keys(mem).length;
  } catch (e) { out.memoryKeys = null; }
  return out;
}

/* ────────── 大模型这一步要不要真跑 ────────── */
function llmStatus() {
  let st;
  try {
    // eslint-disable-next-line global-require
    st = require('./agent/llm_openai.js').publicStatus();
  } catch (e) {
    return { available: false, reason: '读不到 llm 模块：' + e.message };
  }
  if (!st.available) {
    return {
      available: false,
      reason: '未配置自备 API Key（config/llm.local.json 或 ZHISHI_LLM_* 环境变量）；'
        + '本轮只走规则理解 + 已有模型快照，不假装调过模型',
    };
  }
  return { available: true, provider: st.provider, label: st.label, model: st.model, source: st.configSource };
}

/* ────────── 主流程 ────────── */
function main() {
  const startedAt = new Date();
  const report = {
    script: 'tools/run_daily_update.js',
    date: TODAY, startedAt: startedAt.toISOString(),
    options: { skipCollect: SKIP_COLLECT, noBuild: NO_BUILD, noChecks: NO_CHECKS, pack: PACK, llmLimit: LLM_LIMIT },
    python: PYTHON,
    steps: [],
    warnings: [],
  };

  const llm = llmStatus();
  report.llm = llm;

  console.log('════════════════════════════════════════════════════════════');
  console.log('  知时 · 每日整链更新    ' + TODAY + '   共 ' + STEPS.length + ' 步');
  console.log('════════════════════════════════════════════════════════════');
  console.log('  大模型通道：' + (llm.available
    ? '✓ ' + llm.label + ' / ' + llm.model + '（来源 ' + llm.source + '）'
    : '— 未配置（' + llm.reason + '）'));

  if (DRY) {
    console.log('\n[dry] 只打印，不执行：');
    STEPS.forEach((s, i) => console.log('  ' + String(i + 1).padStart(2) + '. ' + s.name
      + '\n      ' + (s.kind === 'py' ? 'python ' : 'node ') + s.args.join(' ')
      + (s.env ? '   env=' + JSON.stringify(s.env) : '')));
    console.log('\n[dry] 未执行任何步骤，未备份、未写文件。');
    return 0;
  }

  /* ① 备份上一轮（remap 依赖它，必须先做） */
  const bk = backupPrev();
  report.backup = bk;
  const okBk = bk.filter((x) => x.ok).length;
  console.log('\n▸ 已备份上一轮产物 ' + okBk + ' 项 → .cache/_daily_prev/');
  bk.forEach((x) => console.log('   · ' + x.to + (x.ok ? '（' + x.bytes + ' B）' : ' — ' + x.note)));
  if (!okBk) {
    report.warnings.push('没有任何上一轮产物被备份（首次运行？），id 重映射将无可对照的旧池');
    console.log('   ⚠ 没有旧池可对照，第 ⑥ 步会按「无旧键」处理（首次运行属于正常）');
  }

  /* ② 逐步执行 */
  let failed = null;
  for (let i = 0; i < STEPS.length; i += 1) {
    const step = STEPS[i];

    /* 条件步骤：大模型没 Key 就如实跳过 */
    if (step.conditional === 'llm' && !llm.available) {
      console.log('\n[' + String(i + 1).padStart(2) + '/' + STEPS.length + '] ' + step.name);
      console.log('   — 跳过：' + llm.reason);
      report.steps.push({
        id: step.id, name: step.name, status: 'skipped',
        note: llm.reason, ms: 0,
      });
      continue;
    }

    console.log('\n[' + String(i + 1).padStart(2) + '/' + STEPS.length + '] ' + step.name);
    const t0 = Date.now();
    const r = runStep(step);
    r.stdoutTail = r.stdout.trim().split('\n').slice(-8).join('\n    ');
    delete r.stdout;
    report.steps.push(r);
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    console.log('   ' + (r.status === 'ok' ? '✓ 通过' : '✗ 失败 exit=' + r.exit) + '（' + secs + 's）');
    if (r.stdoutTail) console.log('    ' + r.stdoutTail);
    if (r.status !== 'ok') {
      if (r.stderr) console.log('   stderr: ' + r.stderr.trim().split('\n').slice(-6).join('\n   '));
      failed = r;
      break;   /* 任一步失败立即停：不带着坏数据往下跑 */
    }
  }

  /* ③ 指标 + 收尾 */
  report.metrics = metrics();
  report.finishedAt = new Date().toISOString();
  report.durationMs = Date.now() - startedAt.getTime();

  const checkStep = report.steps.find((s) => s.id === 'checks');
  if (checkStep) {
    const m = (checkStep.stdoutTail || '').match(/——\s*(\d+)\s*通过\s*\/\s*(\d+)\s*失败/);
    if (m) report.checks = { pass: Number(m[1]), fail: Number(m[2]) };
  }

  const dir = R('.cache', 'daily_reports');
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const repFile = path.join(dir, 'daily_' + TODAY + '__' + stamp + '.json');
  fs.writeFileSync(repFile, JSON.stringify(report, null, 2), 'utf8');

  const M = report.metrics;
  console.log('\n════════════════════════════════════════════════════════════');
  console.log('  本轮结果' + (failed ? '（中断于：' + failed.name + '）' : '（全链跑完）'));
  console.log('════════════════════════════════════════════════════════════');
  console.log('  通知池 ' + M.pool + ' 条 · 真实 ' + M.real + ' · 演示 ' + M.demo
    + ' · 来源单位 ' + M.units + ' · 带链接 ' + M.linked);
  console.log('  带截止 ' + M.withDeadline + ' 条 → 未过期 ' + M.valid + ' / 已过期 ' + M.expired
    + '（基准 ' + TODAY + '）');
  if (M.prevPool != null) {
    console.log('  与上一轮比：+' + M.added + ' 新增 / -' + M.removed + ' 离去（上轮池 ' + M.prevPool + ' 条）');
  }
  console.log('  大模型产物 ' + M.llm + ' 条 · 记忆键 ' + M.memoryKeys
    + ' 条 · 通道 ' + (llm.available ? '✓ 真调模型' : '— 规则 + 快照'));
  if (M.badDeadline) console.log('  ⚠ 非法 deadline：' + M.badDeadline.join('、'));
  if (report.checks) {
    console.log('  全量自检：' + report.checks.pass + ' 通过 / ' + report.checks.fail + ' 失败');
  }
  console.log('  耗时 ' + (report.durationMs / 1000).toFixed(1) + ' s · 报告 ' + path.relative(ROOT, repFile));

  const bad = failed || (report.checks && report.checks.fail > 0);
  if (bad) {
    console.log('\n  ✗ 本轮有问题，请先看上面失败的那一步；数据已落盘但未经全链验证。');
    return 1;
  }
  console.log('\n  ✓ 全部完成。');
  return 0;
}

process.exitCode = main();
