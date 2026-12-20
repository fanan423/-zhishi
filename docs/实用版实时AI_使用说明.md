# 知时 · 实用版实时 AI 使用说明

> 面向「打开就能真调大模型」的实用版。演示版与参赛可用版交付形态不受影响，仍保持离线自包含；另提供在线真后端入口，见第五节。

## 一句话

双击 `一键启动_AI版.bat` → 打开实用版网页 → 「汇总」页的 ✨ AI 推荐就是**服务端实时调用大模型**的结果（不是预计算快照）。

不想起本机服务？直接用 [在线真后端](https://zhishi-06927.app.workbuddy.host/?sharecode=F7FFH6SCQF)，免密钥、免安装，同样实时真调。

---

## 一、本机两种大模型凭证（都支持，自动择优）

本机服务按下面的顺序自动选通道，**不需要改任何代码**：

| 优先级 | 通道 | 需要什么 | 标注 |
|---|---|---|---|
| ① 第一优先 | 自备 API Key（OpenAI 兼容） | `config/llm.local.json` 填 `apiKey` | `channel: openai-compatible` |
| ② 兜底 | WorkBuddy 云 SDK | 本机登录 WorkBuddy 桌面端 | `channel: workbuddy` |
| ③ 最后 | 规则加权 | 无需任何配置 | `mode: rule` |

**推荐用 ①**：不依赖 WorkBuddy 登录态，换机器、长时间不用也不会过期。这是把通道 ① 设为第一优先的原因——之前实测过 WorkBuddy 登录态过期后返回「该能力需要登录后使用」，对「打开即用」是硬伤。

### 配置自备模型（一次即可）

1. 复制 `config/llm.example.json` → `config/llm.local.json`
2. 把 `apiKey` 填成你的密钥，选一家（示例里已给默认）：

```json
{
  "provider": "deepseek",
  "baseUrl": "https://api.deepseek.com/v1",
  "model": "deepseek-chat",
  "apiKey": "sk-你的密钥"
}
```

支持的内置预设（`provider` 可填简称，会自动补 `baseUrl` 与 `model`）：

| provider | 厂商 | 默认 model |
|---|---|---|
| `ahau` | **安农大模型公共服务平台** | 不预设（填你密钥授权的模型名） |
| `deepseek` | DeepSeek | `deepseek-chat` |
| `dashscope` / `qwen` | 通义千问 | `qwen-plus` |
| `moonshot` / `kimi` | Kimi | `moonshot-v1-8k` |
| `zhipu` | 智谱 | `glm-4-flash` |
| `openai` | OpenAI 官方 | `gpt-4o-mini` |

### 用学校的大模型平台（安农 · Token鲨）

学校平台是 OpenAI 兼容网关，**直接就能用**（实测 `GET https://llmv1.ahau.edu.cn/v1/models` 返回 401 `No api key passed in` = 网关格式正确、只差密钥）：

1. 复制 `config/llm.ahau.example.json` → `config/llm.local.json`，填两项：
   - `apiKey`：登录大模型公共服务平台 →**「密钥管理」**页申请，**需管理员审核通过**后再复制；
   - `model`：**「模型广场」**里挑模型，复制它的名字（必须是这把密钥**授权范围内**的模型）。
2. 启动服务（`一键启动_AI版.bat`）即可。
3. **不确定卡在哪一环？先跑体检**：
   `node tools/llm_check.js` —— 按「地址 → 网络 → 密钥 → 模型」四层逐条给结论，
   还可用 `--list` 列出平台可见的模型、`--model <名字>` 临时换模型试。
   ⚠️ 默认第 ④ 层会**真发一条**「只回四个字」的最小请求（`/models` 返回 200 只能证明密钥有效，
   不能证明这个模型名可用——模型名写错、授权范围不含它，只有调用时才暴露），
   所以**会消耗极少一点点额度**；不想花这一点额度就加 `--no-chat`，
   此时只做前三层，并明确打印「第 ④ 层未验证，不等于能真调」。

```json
{
  "provider": "ahau",
  "baseUrl": "https://llmv1.ahau.edu.cn/v1",
  "model": "<模型广场里复制的模型名>",
  "apiKey": "<密钥管理页复制的密钥>"
}
```

⚠️ 三条来自学校说明的硬约束，别踩：

- **接口地址要保留结尾的 `/v1`**（写成 `https://llmv1.ahau.edu.cn` 会 404/返回网页）；
- **只能校内用**：本机在校园网内可直接连（实测 ping 2ms）；在校外请先登录学校 VPN 客户端；
- **密钥是学校资产**：不要写进代码、不要提交到仓库、不要发到公开渠道。本配置只在本地服务端进程内读取，`llm.local.json` 已被 `.gitignore` 与打包器排除，不进提交包。

报错对照（来自学校排查表，`chat()` 已在 `hint` 字段里给出同一句）：

| HTTP | 意思 | 怎么办 |
|---|---|---|
| 401 | `Invalid API Key` | 密钥没审核通过或复制不全，回「密钥管理」重新复制 |
| 403 | `Forbidden` | 这把密钥没获该模型的权限，看「密钥管理」的授权范围 |
| 404 | `Not Found` | 地址漏了 `/v1`，或模型名与「模型广场」不一致 |
| 429 | `Too Many Requests` | 调用太快或额度不足，降频 / 看「额度管理」 |
| 400 | `Bad Request` | 该模型不支持某些参数（temperature / response_format 等）→ 本客户端会自动降级重试 |

> 自动降级：`chat()` 默认带 `stream + temperature + response_format`；若平台报
> 「Streaming is not supported」/「Unsupported parameter」等，会**只去掉被拒的那个参数**
> 再重试（最多 3 次），并把用过哪些降级写进返回的 `downgraded` 字段留痕。
> 认证类错误（401/403/404/429/5xx）**不重试**——重试也不会好，直接如实返回。

也可完全自定义 `baseUrl` + `model`（任何 OpenAI 兼容的 `/chat/completions` 端点都行）。

**也可以用环境变量**（适合不想落盘密钥的场景）：

```powershell
$env:ZHISHI_LLM_BASE_URL="https://api.deepseek.com/v1"
$env:ZHISHI_LLM_MODEL="deepseek-chat"
$env:ZHISHI_LLM_API_KEY="sk-..."
# 再启动服务
node tools/agent/server.js
```

> 密钥只在本地服务端进程内使用，通过 `/api/recommend`、`/api/understand` 代理调用，
> **绝不下发到浏览器**。`config/llm.local.json` 已被 `.gitignore` 与打包器排除，不进提交包。

---

## 二、一键启动

双击项目根目录的 **`一键启动_AI版.bat`**，它会：

1. 探测 Node 运行时（优先系统 `node`，回退 WorkBuddy 内置）
2. 检查是否已配置凭证；没配会给出引导
3. 若 8787 端口未监听，后台启动 `tools/agent/server.js`（绑定 `127.0.0.1`，安全）
4. 等服务就绪后，打开 `知时_可用版.html?agent=http://127.0.0.1:8787`
5. 页面读到 `?agent=` 参数，自动连接本机服务（普通打开不带该参数，仍是本地模式）

**关服务**：运行 `停止知时服务.bat`（或关掉那个最小化的「知时AI服务」窗口）。

### 手动启动（可选）

```powershell
node tools/agent/server.js --port 8787 --host 127.0.0.1
# 浏览器打开：
#   知时_可用版.html?agent=http://127.0.0.1:8787
```

---

## 三、怎么确认「真的在用大模型」

1. 浏览器打开 `http://127.0.0.1:8787/api/llm/status`，看：
   - `active` = `openai-compatible`（自备 Key）或 `workbuddy`（云 SDK）
   - `recommendReady` = `true`
   - 若 `active` = `rule`，说明没配密钥也没登录 WorkBuddy，会走规则推荐
2. 网页「汇总」页的 ✨ AI 推荐区块：
   - 标注「**实时大模型 · 自备模型 deepseek**」→ 真调成功
   - 标注「构建期预计算（非实时调用）」→ 离线快照（断网也能看，诚实标注）
   - 标注「规则推荐」→ 未连上服务或未配密钥
3. 网页「我的 → 数据自查」页的「AI 运行留痕」会增加一行「当前通道：实时大模型…」
4. 每次实时调用都写 `push_out/ai_recommend_run.json`，含通道、模型、提示词版本、逐条理由与逐字引文。

---

## 四、诚实性边界（答辩务必说清）

- 三条通道**如实标注来源**，规则结果绝不冒充 AI；模型失败就显示降级，不伪造理由。
- 断网 / 不启动服务时，实用版仍用**构建期真调的 AI 快照**（标注「非实时调用」），完整可演示。
- 演示版**没有**任何实时通道，也没有 AI 快照，是纯离线保险形态，本次改造对演示版零影响。
- 密钥 never 下发浏览器；智能体服务默认只绑 `127.0.0.1`，对外暴露且不开鉴权时启动即警告（见 `tools/agent/server.js`）。

---

## 五、在线真后端（免密钥，无需本机服务）

如果不想配置 API Key、也不想跑本机服务，可以直接用在线版：

- 访问入口：<https://zhishi-06927.app.workbuddy.host/?sharecode=F7FFH6SCQF>
- 现场自检：<https://zhishi-06927.app.workbuddy.host/?sharecode=F7FFH6SCQF&selftest=1>

在线版与本机版的区别：

| 项 | 本机实时通道 | 在线真后端 |
|---|---|---|
| 凭证 | 自备 Key 或 WorkBuddy 登录态 | **免密钥** |
| 后端 | `tools/agent/server.js`（`127.0.0.1:8787`） | WorkBuddy 云服务 |
| 运行留痕 | `push_out/ai_recommend_run.json` | 云数据库 `zs_ai_trace` |
| 画像 | 浏览器本地（localStorage） | 浏览器本地（**不上云**；仅随单次推荐请求发给模型） |
| 来源标注 | `openai-compatible` / `workbuddy` | `workbuddy-cloud` |
| 离线可用性 | 断网回退构建期快照 | `file://` / Origin 不匹配自动降级 |

自检卡片显示 `workbuddy-cloud · auto · N 条AI真调` 即为云端实时调用成功。完整说明见 [`docs/在线真后端_使用说明.md`](在线真后端_使用说明.md)。
