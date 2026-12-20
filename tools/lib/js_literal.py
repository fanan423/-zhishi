# -*- coding: utf-8 -*-
"""
JS 字面量 → Python 对象（导出与校验共用一份实现）
=================================================

为什么单独抽出来：
    同一个转换逻辑原本在 `tools/export_mp_data_to_web.py` 和
    `tools/checks/check_parity.py` 里各抄了一份。抄两份的东西必然漂移，
    而且这次踩的坑正是其中一处对齐不到位——但更糟的是**两处都有同一个 bug**：

        # 旧写法（有 bug）
        s = re.sub(r"'([^'\\]*)'", r'"\1"', s)

    它不区分「这个撇号是在双引号字符串里，还是真的单引号字符串的定界符」。
    模型输出的英文引文里出现 `Mongkut's Institute of Technology` 这类撇号时，
    两个撇号之间的一大段被当成一个单引号字符串吞掉，把原本正确的
    `"… Nattawut Chaomuang 学校： K ing Mongkut's Institute …"`
    切成 `"… Nattawut Chaomuang 学校： K ing Mongkut"s Institute"s …"`，
    json.loads 随即在 `Expecting ',' delimiter` 上报错，整条链路中断。

    改成按字符扫描：只有「当前不在双引号字符串内」看到的 `'` 才算单引号字符串起点，
    转换时把内部的 `"` 转义成 `\"`。对标点（含撇号）完全免疫。
"""
import re
import json

__all__ = ["single_to_double_quotes", "js_obj_to_json"]


def single_to_double_quotes(s):
    """把 JS 单引号字符串转成 JSON 双引号字符串；双引号串内的撇号不动。

    规则：
      · 在双引号串内 → 原样照抄（含 `\\` 转义对），遇未转义的 `"` 收尾
      · 在串外遇 `'` → 开始读单引号串，内部 `'`（转义写法 `\\'`）→ `'`，
        内部 `"` → `\\"`，直到未转义的 `'` 收尾，整体用 `"` 包起来
      · 其余字符原样照抄
    """
    out = []
    i = 0
    n = len(s)
    in_double = False
    while i < n:
        ch = s[i]
        if in_double:
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(s[i + 1])
                i += 2
                continue
            if ch == '"':
                in_double = False
            i += 1
            continue
        if ch == '"':
            in_double = True
            out.append(ch)
            i += 1
            continue
        if ch == "'":
            i += 1
            buf = []
            while i < n:
                c = s[i]
                if c == "\\" and i + 1 < n:
                    nc = s[i + 1]
                    # 单引号串里的 \' 就是撇号本身，其余转义原样带过去
                    buf.append("'" if nc == "'" else "\\" + nc)
                    i += 2
                    continue
                if c == "'":
                    i += 1
                    break
                buf.append('\\"' if c == '"' else c)
                i += 1
            out.append('"' + "".join(buf) + '"')
            continue
        out.append(ch)
        i += 1
    return "".join(out)


def js_obj_to_json(literal):
    """
    把 JS 对象/数组字面量转成 Python 对象。
    我们的数据是纯 JSON 子集（只有字符串、数字、null、true/false、嵌套），
    所以先做几处「JS 写法 → JSON 写法」的归一化，再交给 json.loads。
    """
    s = literal
    # 去掉 JS 注释（/* ... */ 和行首 // ...）—— 通知数据块的首尾可能带说明注释
    s = re.sub(r"/\*.*?\*/", "", s, flags=re.S)
    s = re.sub(r"(?m)^\s*//.*$", "", s)
    # 给裸键补引号： { id: "x" }  →  { "id": "x" }
    s = re.sub(r"([{,]\s*)([A-Za-z_$][\w$]*)\s*:", r'\1"\2":', s)
    # 单引号串 → 双引号串（按字符扫描，不动双引号串内的撇号）
    s = single_to_double_quotes(s)
    # 去掉 JS 尾随逗号： [1,2,] 或 {a:1,}
    s = re.sub(r",(\s*[\]}])", r"\1", s)
    return json.loads(s)
