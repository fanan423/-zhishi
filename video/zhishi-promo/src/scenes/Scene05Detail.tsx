import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C , vt } from '../config';
import { SANS } from '../fonts';
import { rise } from '../lib';
import { Kicker } from '../shaders';
import { Phone, type CamKey } from '../Phone';

/* —— s04 详情页 ——
 * 一部手机从第一屏往下滑：先停在「和我有关吗 / 关键信息」，
 * 再滑到「大模型理解」，再滑到「浓缩要点 + 原文引文」。
 * 画面就是真实详情页（body-detail.png），右侧跟着三条标注。 */
export const Scene05Detail: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const t = (s: number) => vt('s04', s);

  /* 只做「整屏停靠」，不做连续滚动、不做推近 —— zoom 恒为 1，屏幕上不会切字。
   * 三屏（每屏可见 702 CSS 高）：
   *   屏1 cy=351  → 可见 0..702    标题 + 和你有关吗 + 关键信息
   *   屏2 cy=1163 → 可见 812..1514 大模型理解 + 六个槽位 + 模型依据原文
   *   屏3 cy=1944 → 可见 1593..2295 浓缩要点 + 要点/原文引文成对出现
   * 屏间用 0.45s 的滑动过渡，像手指往上推一屏。 */
  const cam: CamKey[] = [
    { frame: 0, cx: 195, cy: 351, zoom: 1 },
    { frame: t(3.5), cx: 195, cy: 351, zoom: 1 },
    { frame: t(3.95), cx: 195, cy: 1163, zoom: 1 },
    { frame: t(5.4), cx: 195, cy: 1163, zoom: 1 },
    { frame: t(5.85), cx: 195, cy: 1944, zoom: 1 },
    { frame: dur, cx: 195, cy: 1944, zoom: 1 },
  ];

  /* 三条标注与三屏一一对应，出现/退场都卡在换屏那一下 */
  const notes = [
    {
      at: 1.85, out: 3.55, title: '第一屏：先回答「和我有关吗」',
      body: '「和你有关吗」把原文的适用人群和你的档案并排放，能逐项核对。',
    },
    {
      at: 4.05, out: 5.45, title: '往下：大模型理解',
      body: '六个结构化槽位 —— 事件类型 / 谁该看 / 要做什么 / 在哪办 / 截止时间 / 所需材料。',
    },
    {
      at: 6.0, out: 10.6, title: '再往下：浓缩要点 — 原文引文',
      body: '每句浓缩下面挂着原文引用，逐字比对得出「引文定位 full」；每句都能查回原文。',
    },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <AbsoluteFill style={{
        background: `radial-gradient(950px 660px at ${24 + 1.6 * Math.sin(f / 66)}% ${50 + 1.2 * Math.cos(f / 92)}%, rgba(10,122,76,.10), rgba(244,247,244,0) 70%)`,
      }} />
      <Kicker text="04 · 一条通知的里子" frame={f} start={4} outAt={t(11.0)} />

      <Phone
        tex="detail"
        cam={cam}
        frame={f}
        x={620}
        y={500}
        scale={1.04}
        rotY={8}
        rotX={2}
        persp={2200}
        glow={0.4}
        tab="detail"
        navTitle="通知详情"
        enter={{ dur: 22, dy: 26 }}
        sway={[
          { frame: 0, sc: 0.955, rotY: 0, dy: 8 },
          { frame: dur, sc: 1.0, rotY: -2.4, dy: -4 },
        ]}
      />

      {/* 右侧：随滚动切换的标注 */}
      {notes.map((n) => {
        const a = rise(f, t(n.at), 14) * (1 - rise(f, t(n.out), 10));
        if (a <= 0.002) return null;
        return (
          <div key={n.title} style={{
            position: 'absolute', left: 1130, top: 330, width: 660,
            opacity: a, transform: `translateY(${(1 - a) * 14}px)`,
          }}>
            <div style={{
              fontFamily: '"Zhishi Serif", "Noto Serif SC", serif', fontSize: 52, fontWeight: 700,
              color: C.ink, lineHeight: 1.25, letterSpacing: -0.5,
            }}>{n.title}</div>
            <div style={{ height: 5, width: 120, background: C.brand, borderRadius: 2, marginTop: 16 }} />
            <div style={{ fontFamily: SANS, fontSize: 24, color: C.txt2, lineHeight: 1.7, marginTop: 20 }}>
              {n.body}
            </div>
          </div>
        );
      })}

      {/* 底部一条固定的来源标注（详情页里真实存在的那一行） */}
      <div style={{
        position: 'absolute', left: 1130, bottom: 150, opacity: rise(f, t(0.6), 18),
        fontFamily: SANS, fontSize: 20, color: C.txt3, letterSpacing: 0.4, display: 'flex', gap: 16,
        alignItems: 'center',
      }}>
        <span style={{ padding: '6px 12px', borderRadius: 8, background: C.brandSoft, color: C.brand, fontWeight: 600 }}>
          真实条目
        </span>
        t2026-1026-001 · jwc.ahau.edu.cn · 2026-10-26
      </div>
    </AbsoluteFill>
  );
};
