# -*- coding: utf-8 -*-
"""
把 data/notices.json（Demo 合并池）从 SSOT 重新生成
========================================================

为什么要有它
------------
历史链路里 data/notices.json 由 `merge_real_into_demo.py` 把 real 条目
追加到旧版演示数组上。那个脚本是「只增」的：条目编号 real-NNN 一旦换轮
就会产生重复 id（实测旧池出现过 148 条 / 115 个唯一 id / 33 处重复）。

本脚本改成「以 SSOT 为准全量重建」：
  · 只读 miniprogram/data/notices.js（唯一事实来源），不读上一轮文件；
  · 纯结构映射，不编造任何字段（没有的写空 / null）；
  · 幂等：重复跑结果一致；条目 id 与 SSOT 一一对应，不再有重复。

用法：
    python tools/refresh_demo_pool.py
    python tools/refresh_demo_pool.py --dry    # 只算不写
"""
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
SSOT = ROOT / "miniprogram" / "data" / "notices.js"
OUT = ROOT / "data" / "notices.json"

JS = r"""
const fs = require('fs');
const vm = require('vm');
const ctx = { module: { exports: {} }, exports: {}, console };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[2], 'utf8'), ctx);
const m = ctx.module.exports;
const N = Array.isArray(m) ? m : (m.NOTICES || m.default || []);
process.stdout.write(JSON.stringify(N));
"""


def main():
    dry = "--dry" in sys.argv
    if not SSOT.exists():
        print("[FAIL] 找不到 SSOT：%s" % SSOT)
        return 1

    probe = ROOT / ".cache" / "_dump_ssot_tmp.js"
    probe.parent.mkdir(parents=True, exist_ok=True)
    probe.write_text(JS, encoding="utf-8")
    try:
        res = subprocess.run(["node", str(probe), str(SSOT)], capture_output=True)
    finally:
        try:
            probe.unlink()
        except Exception:
            pass
    if res.returncode != 0:
        print("[FAIL] 解析 SSOT 失败：")
        print(res.stderr.decode("utf-8", "replace")[:1500])
        return 1
    ssot = json.loads(res.stdout.decode("utf-8"))

    pool = []
    for n in ssot:
        digest = None
        dp = n.get("digestPoints") or []
        if dp:
            digest = {
                "one_line": n.get("digestOne") or "",
                "points": [{"text": p.get("text", ""), "quote": p.get("quote", "")} for p in dp],
            }
        pool.append({
            "id": n.get("id", ""),
            "source": n.get("source") or n.get("site") or "",
            "source_url": n.get("url") or "",
            "publish_date": n.get("publish") or "",
            "is_real": bool(n.get("real")),
            "real_note": ("来自公开通知页（采集器真实抓取）" if n.get("real")
                          else "演示样例，非真实采集"),
            "raw_title": n.get("title") or "",
            "raw_body": n.get("raw") or "",
            "event_type": n.get("event") or "",
            "eligible_audience": n.get("audience") or "",
            "deadline": n.get("deadline") or "",
            "deadline_text": "",
            "countdown_days": n.get("countdown"),
            "materials": n.get("materials") or "",
            "entry": n.get("entry") or "",
            "confidence": n.get("confidence"),
            "priority": n.get("priority") or "",
            "key_points": n.get("points") or [],
            "digest": digest,
        })

    ids = [p["id"] for p in pool]
    real_n = sum(1 for p in pool if p["is_real"])
    print("源 SSOT：%d 条" % len(ssot))
    print("合并池：%d 条 · 唯一 id %d · 真实 %d · 演示 %d · 带 digest %d"
          % (len(pool), len(set(ids)), real_n, len(pool) - real_n,
             sum(1 for p in pool if p["digest"])))

    if len(set(ids)) != len(ids):
        print("[FAIL] 生成的 id 有重复（%d 个唯一 / %d 条），已中止" % (len(set(ids)), len(ids)))
        return 1
    if dry:
        print("[dry] 未写入")
        return 0

    OUT.write_text(json.dumps(pool, ensure_ascii=False, indent=2), encoding="utf-8")
    print("已写入 %s" % OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
