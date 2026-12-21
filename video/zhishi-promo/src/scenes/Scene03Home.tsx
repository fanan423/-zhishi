import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C , vt } from '../config';
import { SANS } from '../fonts';
import { rise } from '../lib';
import { Kicker } from '../shaders';
import { Phone, Callout, type CamKey } from '../Phone';

/* —— s02 首页 ——
 * 手机从略低的角度推入，停在首页。屏幕内容是全真实截图（body-home.png）。
 * 后半段用三个小标签依次点出「谁该看 / 剩几天 / 怎么办」——
 * 这三行文字本身就在卡片上（标题 / 来源 / 倒计时），不额外造 UI。 */
export const Scene03Home: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const t = (s: number) => vt('s02', s);

  /* 首页整页只有 832 CSS 高，一屏就能装下全部内容：
   * 固定停在第 1 屏（cy=351 → 可见 0..702），不再推近 —— 屏幕上任何字都不会被切。 */
  const cam: CamKey[] = [
    { frame: 0, cx: 195, cy: 351, zoom: 1 },
    { frame: dur, cx: 195, cy: 351, zoom: 1 },
  ];


  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      {/* 背景：极淡的网格 + 绿色光晕，制造"信息流"的底噪 */}
      <AbsoluteFill style={{
        background: `radial-gradient(900px 620px at ${72 + 1.6 * Math.sin(f / 66)}% ${44 + 1.2 * Math.cos(f / 92)}%, rgba(10,122,76,.12), rgba(244,247,244,0) 70%)`,
      }} />

      <Kicker text="02 · 首页" frame={f} start={2} outAt={t(9.5)} />

      <Phone
        tex="home"
        cam={cam}
        frame={f}
        x={1330}
        y={500}
        scale={1.04}
        rotY={-9}
        rotX={2}
        persp={2200}
        tab="home"
        navTitle="知时 · 信息雷达"
        glow={0.55}
        shadow={1}
        enter={{ dur: 22, dy: 30 }}
        sway={[
          { frame: 0, sc: 0.95, rotY: 0, dy: 10 },
          { frame: dur, sc: 1.0, rotY: 2.6, dy: -6 },
        ]}
        overlay={null}
      />

      {/* 右侧说明区（手机在右，字在左） */}
      <div style={{ position: 'absolute', left: 130, top: 250, width: 660 }}>
        <div style={{
          opacity: rise(f, t(0.2), 20), transform: `translateY(${(1 - rise(f, t(0.2), 20)) * 18}px)`,
        }}>
          <div style={{ fontFamily: SANS, fontSize: 22, fontWeight: 700, color: C.brand, letterSpacing: 3 }}>
            打开就是答案
          </div>
          <div style={{
            fontFamily: '"Zhishi Serif", "Noto Serif SC", serif', fontSize: 74, fontWeight: 700,
            color: C.ink, lineHeight: 1.22, marginTop: 12, letterSpacing: -1.5,
          }}>
            每条通知，<br />只回答三个问题
          </div>
        </div>

        {/* 三个问题（与旁白同步出现） */}
        {[
          { q: '谁该看', d: '谁有资格参加，写在原文里', at: 4.0 },
          { q: '剩几天', d: '倒计时逐日重算，过期就不再推', at: 6.2 },
          { q: '怎么办', d: '入口 + 材料 + 办理清单', at: 8.4 },
        ].map((it, i) => {
          const a = rise(f, t(it.at), 16);
          return (
            <div key={it.q} style={{
              display: 'flex', alignItems: 'baseline', gap: 18, marginTop: i === 0 ? 44 : 22,
              opacity: a, transform: `translateX(${(1 - a) * -16}px)`,
            }}>
              <span style={{ width: 38, height: 3, background: C.gold, flexShrink: 0, marginBottom: 12 }} />
              <span style={{ fontFamily: SANS, fontSize: 34, fontWeight: 700, color: C.txt }}>{it.q}</span>
              <span style={{ fontFamily: SANS, fontSize: 21, color: C.txt2 }}>{it.d}</span>
            </div>
          );
        })}
      </div>

    </AbsoluteFill>
  );
};
