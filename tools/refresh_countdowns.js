#!/usr/bin/env node
/**
 * 知时 · 重算通知池里的 countdown（数据层自洽）
 * ================================================================
 *
 * 为什么每天都要跑
 * ----------------
 * `countdown` 是「今天离 deadline 还有几天」，是**相对当前日期**的派生值。
 * 数据落盘时算一次就冻结了。日子往前走一天，它就不准了：
 * 昨天「剩 1 天」今天应该「今天截止（0）」，前天「今天」今天该是「-1」。
 *
 * 端上（小程序启动、单文件网页）会调 refreshCountdowns() 现算，
 * 但**数据文件本身**是冻结值 —— 自检 check_daydrift / check_data_lineage
 * 会拿它跟 deadline 对照，日子一变就红。所以每日数据更新这一步必须重算。
 *
 * 做法：逐条扫 JSON 源（不解析 JS 表达式），按 id 归属定位该条的
 * deadline 与 countdown 字段，用 deadline - 今天 现算写回。
 *   · deadline 缺失 / 非法 → countdown 写 null（不猜）
 *   · 只改 countdown 的值，不动任何其它字符（保留原有缩进与换行）
 *
 * 用法：
 *   node tools/refresh_countdowns.js [--dry] [--file miniprogram/data/notices.js]
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
function arg(name, dflt) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt;
}
const DRY = process.argv.includes('--dry');
const FILE = path.resolve(ROOT, arg('file', 'miniprogram/data/notices.js'));

function today() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function daysOf(deadline) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(deadline || ''))) return null;
  const d = new Date(deadline + 'T00:00:00');
  if (isNaN(d)) return null;
  return Math.round((d - today()) / 86400000);
}

function main() {
  if (!fs.existsSync(FILE)) { console.error('[FAIL] 文件不存在：' + FILE); process.exit(1); }
  const raw = fs.readFileSync(FILE, 'utf8');
  const eol = raw.indexOf('\r\n') >= 0 ? '\r\n' : '\n';
  const lines = raw.split(eol);

  let curId = null;
  let deadline = null;
  let changed = 0;
  let sawCountdown = 0;
  const report = [];

  /* 新块的开始：以 `{ id:` 或 `id:` 开头的行（对象字面量顶层） */
  const reId = /^\s*(?:\{\s*)?id:\s*"([^"]+)"/;
  /* 顶层字段行：`    deadline: "..."`（llm 块里的 JSON 写成 `"deadline":`，不会命中） */
  const reDl = /(?:^|[\s,{])deadline:\s*"([^"]*)"/;
  const reCd = /(countdown:\s*)(null|-?\d+)/;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const mId = line.match(reId);
    if (mId) { curId = mId[1]; deadline = null; continue; }
    if (curId === null) continue;

    /* deadline 可能和别的字段挤在同一行 */
    const mDl = line.match(reDl);
    if (mDl) deadline = mDl[1];

    const mCd = line.match(reCd);
    if (mCd) {
      sawCountdown++;
      const want = daysOf(deadline);
      const cur = mCd[2] === 'null' ? null : Number(mCd[2]);
      if (cur !== want) {
        lines[i] = line.replace(reCd, (w, pre) => pre + (want === null ? 'null' : String(want)));
        changed++;
        report.push('  ' + curId + ' : ' + cur + ' → ' + want + '（deadline ' + (deadline || '空') + '）');
      }
      /* 一条通知只认第一次出现的 countdown */
      curId = null;
    }
  }

  console.log('文件：' + path.relative(ROOT, FILE));
  {
    /* 不能用 toISOString：那是 UTC 日期，晚上跑会显示成「昨天」 */
    const t = today();
    const p = (x) => String(x).padStart(2, '0');
    console.log('今日：' + t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()));
  }
  console.log('扫描 countdown 字段 ' + sawCountdown + ' 个 · 需要修正 ' + changed + ' 个');
  if (changed) report.slice(0, 20).forEach((s) => console.log(s));
  if (changed > 20) console.log('  … 另有 ' + (changed - 20) + ' 处');

  if (DRY) { console.log('[dry] 未写入'); return; }
  if (!changed) { console.log('已是最新，无需写入'); return; }
  fs.writeFileSync(FILE, lines.join(eol), 'utf8');
  console.log('已写入');
}

main();
