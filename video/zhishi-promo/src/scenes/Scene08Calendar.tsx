import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C , vt } from '../config';
import { SANS } from '../fonts';
import { rise } from '../lib';
import { Kicker } from '../shaders';
import { Phone, type CamKey } from '../Phone';

/* —— s07 日历 ——
 * 两部手机并排：左「日历」右「日程」，都是同一批数据的真实截图。
 * 中间一条细线把它们连起来 —— "同一个来源"。 */
export const Scene08Calendar: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const t = (s: number) => vt('s07', s);

  /* 两部手机都固定在第一屏（cy=351），不推近、不滚动。 */
  const camA: CamKey[] = [
    { frame: 0, cx: 195, cy: 351, zoom: 1 },
    { frame: dur, cx: 195, cy: 351, zoom: 1 },
  ];
  const camB: CamKey[] = [
    { frame: 0, cx: 195, cy: 351, zoom: 1 },
    { frame: dur, cx: 195, cy: 351, zoom: 1 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <AbsoluteFill style={{
        background: `radial-gradient(1100px 700px at ${50 + 1.6 * Math.sin(f / 66)}% ${42 + 1.2 * Math.cos(f / 92)}%, rgba(10,122,76,.10), rgba(244,247,244,0) 72%)`,
      }} />
      <Kicker text="07 · 日历与日程" frame={f} start={3} outAt={t(7.6)} />

      <Phone
        tex="cal"
        cam={camA}
        frame={f}
        x={470}
        y={500}
        scale={1.0}
        rotY={6}
        rotX={1}
        persp={2200}
        glow={0.35}
        enter={{ dur: 22, dy: 28, delay: 0 }}
        sway={[
          { frame: 0, sc: 0.965, rotY: 0, dy: 8 },
          { frame: dur, sc: 1.0, rotY: -1.8, dy: -2 },
        ]}
        tab="cal"
        navTitle="日历 · 哪天忙一目了然"
      />
      <Phone
        tex="timeline"
        cam={camB}
        frame={f}
        x={1420}
        y={500}
        scale={1.0}
        rotY={-6}
        rotX={1}
        persp={2200}
        glow={0.35}
        enter={{ dur: 22, dy: 28, delay: 10 }}
        sway={[
          { frame: 0, sc: 0.965, rotY: 0, dy: 8 },
          { frame: dur, sc: 1.0, rotY: 1.8, dy: -2 },
        ]}
        tab="timeline"
        navTitle="日程"
      />

      {/* 中间连接线 + 一句说明 */}
      <div style={{
        position: 'absolute', left: 880, top: 470, width: 160, height: 2,
        background: `linear-gradient(90deg, ${C.brand}00, ${C.brand}, ${C.brand}00)`,
        opacity: rise(f, t(2.9), 18),
      }} />
      <div style={{
        position: 'absolute', left: 820, top: 300, width: 280, textAlign: 'center',
        opacity: rise(f, t(2.9), 18),
      }}>
        <div style={{ fontFamily: SANS, fontSize: 21, fontWeight: 700, color: C.brand, letterSpacing: 1.4 }}>
          同一批数据
        </div>
        <div style={{ fontFamily: SANS, fontSize: 19, color: C.txt2, lineHeight: 1.6, marginTop: 8 }}>
          两个视角<br />永远不会打架
        </div>
      </div>
    </AbsoluteFill>
  );
};
