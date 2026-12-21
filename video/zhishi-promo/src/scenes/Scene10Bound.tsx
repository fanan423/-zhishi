import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C , vt } from '../config';
import { SANS, MONO } from '../fonts';
import { rise } from '../lib';
import { Kicker } from '../shaders';
import { Phone, type CamKey } from '../Phone';

/* —— s09 边界 ——
 * 左：数据自查页（真实 body-check.png）—— 「本次自查通过 / 审计 149 条 ·
 * 放行 149 · 剔除 0 · 可举证 143」「三条铁律」。
 * 右：一张「明确不做」的清单，四行打叉。 */
export const Scene10Bound: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const t = (s: number) => vt('s09', s);

  /* 自查页整页只有 1200 CSS 高，固定第一屏（cy=351 → 0..702）：
   * 「本次自查通过」汇总卡 + 三条铁律 R1/R2/R3 全在屏内。 */
  const cam: CamKey[] = [
    { frame: 0, cx: 195, cy: 351, zoom: 1 },
    { frame: dur, cx: 195, cy: 351, zoom: 1 },
  ];

  const no = ['教务后台', '课表', '成绩', '学籍'];

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <AbsoluteFill style={{
        background: `radial-gradient(960px 660px at ${22 + 1.6 * Math.sin(f / 66)}% ${46 + 1.2 * Math.cos(f / 92)}%, rgba(10,122,76,.10), rgba(244,247,244,0) 70%)`,
      }} />
      <Kicker text="09 · 边界" frame={f} start={3} outAt={t(9.8)} />

      <Phone
        tex="check"
        cam={cam}
        frame={f}
        x={560}
        y={500}
        scale={1.04}
        rotY={7}
        rotX={1}
        persp={2200}
        glow={0.35}
        enter={{ dur: 22, dy: 28 }}
        sway={[
          { frame: 0, sc: 0.95, rotY: 0, dy: 10 },
          { frame: dur, sc: 1.0, rotY: -2.4, dy: -5 },
        ]}
        tab="check"
        navTitle="数据自查"
      />

      {/* 右：不做清单 */}
      <div style={{ position: 'absolute', left: 1080, top: 230, width: 640 }}>
        <div style={{
          fontFamily: '"Zhishi Serif", "Noto Serif SC", serif', fontSize: 66, fontWeight: 700,
          color: C.ink, lineHeight: 1.24, letterSpacing: -1,
          opacity: rise(f, t(0.1), 20),
        }}>
          只做该做的，<br />也说清不做的
        </div>
        <div style={{ height: 5, width: 140, background: C.brand, marginTop: 20, borderRadius: 2, opacity: rise(f, t(0.4), 16) }} />

        <div style={{
          marginTop: 36, fontFamily: SANS, fontSize: 21, color: C.brand, fontWeight: 700, letterSpacing: 1.2,
          opacity: rise(f, t(1.85), 16),
        }}>
          只聚合不用登录就能看的公开页面
        </div>

        <div style={{ marginTop: 28 }}>
          {no.map((n, i) => {
            const a = rise(f, t(5.1 + i * 0.42), 14);
            return (
              <div key={n} style={{
                display: 'flex', alignItems: 'center', gap: 18, height: 66,
                opacity: a, transform: `translateX(${(1 - a) * 16}px)`,
              }}>
                <span style={{
                  width: 34, height: 34, borderRadius: 8, background: 'rgba(231,120,68,.14)',
                  color: C.alert, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 20, fontWeight: 800, flexShrink: 0,
                }}>✕</span>
                <span style={{
                  fontFamily: SANS, fontSize: 30, color: C.txt, fontWeight: 600,
                  textDecoration: 'line-through', textDecorationColor: 'rgba(231,120,68,.55)',
                }}>{n}</span>
              </div>
            );
          })}
        </div>

        <div style={{
          marginTop: 22, opacity: rise(f, t(8.6), 18),
          fontFamily: SANS, fontSize: 22, color: C.txt2, lineHeight: 1.7,
        }}>
          这条我明确不做。评审时你问我，我也这么说。
        </div>
      </div>
    </AbsoluteFill>
  );
};
