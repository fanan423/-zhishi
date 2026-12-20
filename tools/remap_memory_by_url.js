#!/usr/bin/env node
/**
 * 知时 · 记忆 / AI 快照的 URL 重映射（id 重编号的解毒剂）
 * ================================================================
 *
 * 为什么必须有这一步
 * ------------------
 * `collect_notices.py` 每轮按抓取顺序把条目重新编号 real-001..real-N。
 * 旧池 real-001 是 A 通知，新池 real-001 可能变成 B 通知。
 * 而 `push_out/agent_memory.json` 是**按 id** 存的模型理解结果：
 *   · 不重映射 → 新 id 会继承别人的理解（张冠李戴，假数据）
 *   · 直接用 id 硬对 → 实测 37 条里 32 条会挂错（本轮真实踩到）
 *
 * 做法：**只认 URL**。
 *   旧池 = 上一轮 notices.js（`--prev`，默认读 .cache/_daily_prev/notices.prev.js）
 *   新池 = 本轮 notices.js
 *   ① 旧 id → 旧 URL → 新 URL → 新 id（归一化 http→https、去尾斜杠、小写）
 *   ② 映射上还要**标题逐字相等**才接受（防 URL 复用 / 模板页）
 *   ③ 映射不上、或标题不符的旧键：如实丢弃（不挪位、不猜、不补造）
 *   ④ 手录条目（t20*）与其它非 real-* 键：按 id 原样保留，只刷新 hash
 *
 * 同时刷新 `web/zhishi-ai.js`（AI 推荐快照）里的 items 的 id：
 * 同样按 URL→标题校验，**保留得下才保留**，保留不下的如实丢弃并记
 * `remappedNote`（快照里原本的条目数是历史事实，不补造）。
 *
 * 用法：
 *   node tools/remap_memory_by_url.js --dry
 *   node tools/remap_memory_by_url.js                      # 写 agent_memory.json（先备份）
 *   node tools/remap_memory_by_url.js --prev <旧 notices.js>
 */
'use strict';

const fs = require('fs');
const path = require('path');
const Module = require('module');

const ROOT = path.resolve(__dirname, '..');
const P = (...a) => path.join(ROOT, ...a);

/* 本地日期（不写 UTC）：toISOString() 在 GMT+8 的 00:00–08:00 会得到昨天，
 * 而每日链路正是 7:30 跑 —— 时间戳写错一天会让留痕与数据口径对不上。 */
function localISO(d) {
  const x = d || new Date();
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0')
    + '-' + String(x.getDate()).padStart(2, '0');
}

function arg(name, dflt) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt;
}
const DRY = process.argv.includes('--dry');

const NEW_JS = P('miniprogram', 'data', 'notices.js');
const OLD_JS = path.resolve(arg('prev', P('.cache', '_daily_prev', 'notices.prev.js')));
const MEM = P('push_out', 'agent_memory.json');
const AIJS = P('web', 'zhishi-ai.js');

function loadNotices(file) {
  const src = fs.readFileSync(file, 'utf8');
  const m = new Module(file, null);
  m.filename = file;
  m.paths = Module._nodeModulePaths(path.dirname(file));
  m._compile(src, file);
  return m.exports.NOTICES || [];
}

function bodyHash(n) {
  const s = String(n.title || '') + '\u0000' + String(n.raw || n.digest || '');
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 0x01000193) >>> 0; }
  return h.toString(16);
}

/** URL 归一化：只用于「同一条通知」的比对，不用于展示 */
function normUrl(u) {
  return String(u || '').trim().toLowerCase()
    .replace(/^http:/, 'https:')
    .replace(/\/+$/, '');
}

function main() {
  if (!fs.existsSync(OLD_JS)) {
    console.error('[FAIL] 找不到上一轮池：' + OLD_JS);
    console.error('       首次运行请用 --prev 指定（例如 .cache/backup_20261220_data/notices.js）');
    process.exit(1);
  }
  const oldN = loadNotices(OLD_JS);
  const newN = loadNotices(NEW_JS);
  const oldById = new Map(oldN.map((n) => [String(n.id), n]));
  const newById = new Map(newN.map((n) => [String(n.id), n]));

  /* 新池 URL → 新 id（一个 URL 只可能在两条里出现才算可疑，先记冲突） */
  const url2new = new Map();
  const dupUrl = [];
  for (const n of newN) {
    const u = normUrl(n.url);
    if (!u) continue;
    if (url2new.has(u)) { dupUrl.push(u); continue; }
    url2new.set(u, String(n.id));
  }

  console.log('=== 记忆 / AI 快照 URL 重映射 ===');
  console.log('旧池 ' + oldN.length + ' 条 · 新池 ' + newN.length + ' 条'
    + (dupUrl.length ? ' · ⚠ 新池 URL 重复 ' + dupUrl.length + ' 组' : ' · 新池 URL 无重复'));

  /* ① 旧 real-* → 新 id 的映射（带标题校验） */
  const idMap = {};
  let mapped = 0, titleMismatch = 0, noUrl = 0, notInNew = 0;
  const mismatches = [];
  for (const n of oldN) {
    const id = String(n.id);
    if (!/^real-/.test(id)) continue;
    const u = normUrl(n.url);
    if (!u) { noUrl++; continue; }
    const nid = url2new.get(u);
    if (!nid) { notInNew++; continue; }
    const nn = newById.get(nid);
    if (!nn || String(nn.title || '').trim() !== String(n.title || '').trim()) {
      titleMismatch++;
      mismatches.push(id + ' → ' + nid + '（标题不符：' + String(n.title || '').slice(0, 26) + '）');
      continue;
    }
    idMap[id] = nid;
    mapped++;
  }
  console.log('旧 real 条数 ' + oldN.filter((n) => /^real-/.test(String(n.id))).length
    + ' · 可映射 ' + mapped + ' · 标题不符跳过 ' + titleMismatch
    + ' · 无 URL ' + noUrl + ' · 新池找不到 ' + notInNew);
  mismatches.slice(0, 8).forEach((s) => console.log('    ! ' + s));

  /* ② 重写 agent_memory.json */
  let memOut = null;
  if (fs.existsSync(MEM)) {
    const oldMem = JSON.parse(fs.readFileSync(MEM, 'utf8'));
    const out = {};
    const st = { map: 0, drop: 0, t20: 0, other: 0, hash: 0 };
    for (const [id, entry] of Object.entries(oldMem)) {
      if (/^real-/.test(id)) {
        const nid = idMap[id];
        if (!nid) { st.drop++; continue; }
        const nn = newById.get(nid);
        const rec = Object.assign({}, entry, { hash: bodyHash(nn) });
        /* 只有真的换了号才写 remappedFrom，避免同池重跑时刷出无意义的字段 */
        if (nid !== id) {
          rec.remappedFrom = id;
          rec.remappedAt = localISO();
          st.map++;
        } else {
          st.same = (st.same || 0) + 1;
        }
        out[nid] = rec;
      } else if (/^t20/.test(id)) {
        const nn = newById.get(id);
        out[id] = nn ? Object.assign({}, entry, { hash: bodyHash(nn) }) : entry;
        st.t20++;
      } else {
        out[id] = entry;
        st.other++;
      }
    }
    memOut = out;
    console.log('memory：原 ' + Object.keys(oldMem).length + ' → 新 ' + Object.keys(out).length
      + '（换号重映射 ' + st.map + ' · 同号 ' + (st.same || 0) + ' · 丢弃 ' + st.drop
      + ' · 手录保留 ' + st.t20 + ' · 其它 ' + st.other + '）');
  } else {
    console.log('memory：不存在，跳过');
  }

  /* ③ 重写 web/zhishi-ai.js（AI 推荐快照） */
  let aiKept = null, aiDropped = null;
  if (fs.existsSync(AIJS)) {
    const src = fs.readFileSync(AIJS, 'utf8');
    const mm = src.match(/window\.ZS_AI\s*=\s*([\s\S]*);\s*$/);
    if (mm) {
      const snap = JSON.parse(mm[1]);
      const kept = [];
      const dropped = [];
      for (const it of (snap.items || [])) {
        const o = oldById.get(String(it.id));
        if (!o) { dropped.push(String(it.id) + '（不在旧池）'); continue; }
        let nid = String(it.id);
        if (/^real-/.test(nid)) {
          nid = idMap[nid];
          if (!nid) { dropped.push(it.id + '（旧通知已不在新池）'); continue; }
        }
        const nn = newById.get(nid);
        if (!nn || String(nn.title || '').trim() !== String(o.title || '').trim()) {
          dropped.push(it.id + '（标题不符）'); continue;
        }
        it.id = nid;
        kept.push(it);
      }
      snap.items = kept;
      snap.tried = kept.length;
      snap.okCount = kept.length;
      snap.remappedAt = localISO();
      snap.remappedNote = '每次数据刷新都按 URL + 标题逐字校验重映射：只保留仍能在池中'
        + '定位的条目，定位不到的如实丢弃、不补造。本次保留 ' + kept.length + ' 条。';
      aiKept = { snap, kept, dropped, header: src.slice(0, src.indexOf('window.ZS_AI')) };
      console.log('AI 快照：保留 ' + kept.length + ' · 丢弃 ' + dropped.length
        + (dropped.length ? '（' + dropped.slice(0, 3).join('；') + '…）' : ''));
    }
  }

  if (DRY) { console.log('[dry] 未写入任何文件'); return; }

  if (memOut) {
    fs.writeFileSync(MEM, JSON.stringify(memOut, null, 1), 'utf8');
    console.log('已写 ' + path.relative(ROOT, MEM));
  }
  if (aiKept) {
    /* 头部注释里的「成功 N/N」也要跟着改，否则和正文对不上 */
    const head = aiKept.header
      .replace(/成功\s*\d+\/\d+/, '成功 ' + aiKept.kept.length + '/' + aiKept.kept.length);
    fs.writeFileSync(AIJS,
      head + 'window.ZS_AI = ' + JSON.stringify(aiKept.snap, null, 2) + ';\n', 'utf8');
    console.log('已写 ' + path.relative(ROOT, AIJS));
  }
}

main();
