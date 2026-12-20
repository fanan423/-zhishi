# AI 动画视频提示词 · 知时演示视频

> **用途**：用你自己的工具（vibe 等）生成演示视频里的 AI 介绍动画与片头片尾。
> **通用参数**：16:9、1080p、每段 5–10 秒、**无真实文字**（AI 写中文会乱码，文字后期用剪映叠）、无人物。
> **统一配色 = 安徽农业大学官方 VI 标准色**（取自学校官网「视觉识别系统」页）：
>
> | 色 | RGB | HEX | CMYK | Pantone | 用途 |
> |---|---|---|---|---|---|
> | 绿（主色） | R0 G101 B62 | `#00653E` | C90 M0 Y85 K40 | 7484C | 背景、雷达图标、主视觉 |
> | 橙红 | R231 G120 B68 | `#E77844` | C0 M60 Y80 K0 | 1505C | 细描边、点缀 |
> | 金黄 | R243 G174 B0 | `#F3AE00` | C0 M30 Y100 K0 | 1235C | 微光、丰收意象点缀 |
>
> 三色象征：绿=农业科技，橙红=红色基因与朝阳，金黄=丰收。白作留白与文字色。

## 通用负面提示词（每段都加）

```
文字, 水印, 标志, 人脸, 人物, 杂乱背景, 高饱和, 彩虹渐变, 模糊, 变形, 抖动, 卡顿
```

英文版：
```
text, watermark, logo, face, people, cluttered background, oversaturated, rainbow gradient, blurry, deformed, jitter, flicker
```

---

## 一、AI 介绍动画（接在开头出镜之后）

### 10 秒合并版 · 一段跑完（推荐先试这个）

**中文：**
```
安徽农业大学标准配色：主色深绿 RGB(0,101,62) #00653E，
点缀橙红 RGB(231,120,68) #E77844 与金黄 RGB(243,174,0) #F3AE00。
深绿色纯色背景，一股白色半透明的小卡片从画面四周飘入、散乱漂浮（前3秒），
随后这些卡片逐渐汇聚成数据流，流向画面中心一个深绿 #00653E 的雷达波形图标并被吸入，
雷达周围有金黄 #F3AE00 微光点缀（中间4秒），
接着雷达向外飞出三张整洁的白色卡片，卡片上是深绿与金黄的色块代表信息条目，
边缘带极细的橙红 #E77844 描边，缓缓落向画面下方（后3秒）。
不要出现真实文字，科技感、专业、克制、无人物，16:9。
```

**English：**
```
Anhui Agricultural University official palette: primary deep green RGB(0,101,62) #00653E, accents orange-red RGB(231,120,68) #E77844 and golden yellow RGB(243,174,0) #F3AE00. Deep green solid background. First 3 seconds, translucent white cards drift in from all sides and float scattered. Next 4 seconds, the cards converge into a stream of data flowing into a deep green #00653E radar waveform icon at the center and being absorbed, with subtle golden #F3AE00 glow around the radar. Last 3 seconds, the radar emits three clean white cards with deep green and golden color blocks representing information items, thin #E77844 orange-red edges, slowly settling toward the lower part of the frame. No real text, tech aesthetic, professional, restrained, no people, 16:9.
```

> 若 10 秒版三段动作跑糊了，退回下面「三段分镜版」分别生成再拼接，更稳。

### 三段分镜版（每段约 8 秒，备选）

#### 镜头 A · 散落（约 8 秒）

**中文：**
```
深绿色纯色背景，许多白色半透明的小卡片从画面四周飘入、散乱漂浮，
卡片上是抽象的浅色色块代表文字内容，不要出现真实文字，
整体杂乱但克制，缓慢运动，科技感、专业、无人物，16:9。
```

**English：**
```
Deep green solid background, many small translucent white cards floating in from all sides of the frame, scattered and disordered, abstract light color blocks on cards representing text with no real text, restrained and clean composition, slow motion, tech aesthetic, professional, no people, 16:9.
```

**对应旁白**：这么多通知，散落在各个官网，没人帮你盯着。

---

#### 镜头 B · 聚拢读懂（约 8 秒）

**中文：**
```
深绿色 #00653E 纯色背景，散乱漂浮的白色小卡片逐渐汇聚成一条数据流，
流向画面中心的深绿 #00653E 雷达波形图标并被吸入，光点有流动感，
金黄 #F3AE00 微光点缀，科技感、专业、无文字、无人物，16:9。
```

**English：**
```
Deep green #00653E solid background, scattered floating white cards gradually converging into a stream of data flowing toward a deep green #00653E radar waveform icon at the center and being absorbed, flowing light particles, subtle golden #F3AE00 glow accents, tech aesthetic, professional, no text, no people, 16:9.
```

**对应旁白**：知时把它们收拢到一起，用大模型读懂。

---

#### 镜头 C · 送达（约 8 秒）

**中文：**
```
深绿色 #00653E 纯色背景，画面中心的深绿 #00653E 雷达图标向外飞出三张整洁的白色卡片，
卡片上是简洁的深绿 #00653E 与金黄 #F3AE00 色块代表信息条目，边缘带极细的橙红 #E77844 描边，不要出现真实文字，
卡片缓缓落向画面下方，克制科技感、专业、无人物，16:9。
```

**English：**
```
Deep green #00653E solid background, a deep green #00653E radar icon at the center emitting three clean white cards outward, simple deep green #00653E and golden #F3AE00 color blocks on cards representing information items with thin #E77844 orange-red edges, no real text, cards slowly settling toward the lower part of the frame, restrained tech aesthetic, professional, no people, 16:9.
```

**对应旁白**：重写成三句话，再按你的身份，推到眼前。

---

## 二、片头 / 片尾（可选，各 5 秒）

### 片头 · 光点汇聚

**中文：**
```
深绿色背景，无数细小的绿色数据光点从四面八方汇聚，
逐渐聚拢成清晰的绿色雷达波形，光点有轻微流动感，
画面中心留出空白区域，配色深绿、金、白，
科技感但克制专业，缓慢优雅运镜，无文字，无人物，16:9。
```

**English：**
```
Deep green background, countless tiny green data particles converging from all directions, gradually forming a clear green radar waveform, subtle flowing motion, empty space reserved at the center, deep green gold and white palette, restrained professional tech aesthetic, slow elegant camera movement, no text, no people, 16:9.
```

### 片尾 · 光点收束

**中文：**
```
深绿色背景，极淡的绿色光点缓缓向画面中心收拢并渐隐，
中心区域留白，整体安静收束的氛围，
配色深绿、金、白，专业克制，无文字，无人物，16:9。
```

**English：**
```
Deep green background, very faint green particles slowly converging toward the center and fading out, empty space at the center, calm and conclusive atmosphere, deep green gold and white palette, restrained professional look, no text, no people, 16:9.
```

---

## 三、生成后怎么拼

1. 每段生成 5–8 秒，导出 MP4
2. 剪映按 **片头 → A 散落 → B 聚拢 → C 送达** 顺序排列
3. 段与段之间加**叠化 0.3s**
4. 每段叠加对应**旁白**（剪映文本朗读或你自己补录）
5. 字幕和作品名**后期叠**，不要让 AI 生成文字

> 如果某段跑出来的画面AI味太重或不贴合，把该段提示词里的"克制、专业"换成"写实、简约"再跑一次；实在不行就用剪映自带的动画模板顶上，不影响主线。

---

*配套：`docs/演示视频_真人出镜口播稿.md`（完整分镜与时间轴）*
