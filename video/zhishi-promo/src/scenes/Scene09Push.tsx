import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C , vt } from '../config';
import { SANS, MONO } from '../fonts';
import { rise } from '../lib';
import { Kicker } from '../shaders';
import { Phone, type CamKey } from '../Phone';

/* —— s08 订阅与提醒 ——
 * 左：我的档案页（关注标签 + 提前量）。
 * 右：推送设置页 —— 顶部那张卡是真实的「主动推送引擎」：
 *    覆盖率 19% · 全池 149 条 → 推 28 条 · 打扰 0 条。
 * 下半屏滚到「提醒时间」：与你相关 149 条 · 已规划提醒 4 条 · 未来 14 天内会打扰 4 次。 */
export const Scene09Push: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const t = (s: number) => vt('s08', s);

  /* 左「我的档案」固定第一屏：身份 + 关注标签 chips（cy=351 → 0..702）。
   * 右「推送设置」固定「提醒时间」那一屏：cy=1313 → 962..1664，
   * 「与你相关 149 条 · 已规划提醒 4 条」和逐条提醒日期都在屏内。 */
  const camA: CamKey[] = [
    { frame: 0, cx: 195, cy: 351, zoom: 1 },
    { frame: dur, cx: 195, cy: 351, zoom: 1 },
  ];
  const camB: CamKey[] = [
    { frame: 0, cx: 195, cy: 1313, zoom: 1 },
    { frame: dur, cx: 195, cy: 1313, zoom: 1 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <AbsoluteFill style={{
        background: `radial-gradient(1000px 660px at ${74 + 1.6 * Math.sin(f / 66)}% ${46 + 1.2 * Math.cos(f / 92)}%, rgba(10,122,76,.11), rgba(244,247,244,0) 72%)`,
      }} />
      <Kicker text="08 · 订阅与提醒" frame={f} start={3} outAt={t(10.4)} />

      <Phone
        tex="mine"
        cam={camA}
        frame={f}
        x={450}
        y={500}
        scale={0.96}
        rotY={6}
        rotX={1}
        persp={2200}
        glow={0.3}
        enter={{ dur: 22, dy: 26, delay: 0 }}
        sway={[
          { frame: 0, sc: 0.965, rotY: 0, dy: 6 },
          { frame: dur, sc: 1.0, rotY: -1.6, dy: -2 },
        ]}
        tab="mine"
        navTitle="我的档案"
      />
      <Phone
        tex="push"
        cam={camB}
        frame={f}
        x={1440}
        y={500}
        scale={0.96}
        rotY={-7}
        rotX={1}
        persp={2200}
        glow={0.42}
        enter={{ dur: 22, dy: 26, delay: 10 }}
        sway={[
          { frame: 0, sc: 0.965, rotY: 0, dy: 6 },
          { frame: dur, sc: 1.0, rotY: 1.6, dy: -2 },
        ]}
        tab="push"
        navTitle="推送设置"
      />

      {/* 中上：三个数字（真实统计，来自截图里的卡片） */}
      <div style={{
        position: 'absolute', left: 845, top: 200, width: 230, textAlign: 'center',
        opacity: rise(f, t(1.4), 18),
      }}>
        <div style={{ fontFamily: SANS, fontSize: 20, fontWeight: 700, color: C.brand, letterSpacing: 1.3 }}>
          提前量
        </div>
        <div style={{ fontFamily: SANS, fontSize: 19, color: C.txt2, marginTop: 10, lineHeight: 1.9 }}>
          截止前 7 天<br />3 天<br />1 天
        </div>
      </div>

      {/* 右下角：把"不打扰"这个设计点说出来 */}
      <div style={{
        position: 'absolute', left: 848, top: 742, width: 236,
        opacity: rise(f, t(8.2), 18) * (1 - rise(f, t(10.3), 12)),
      }}>
        <div style={{
          background: 'rgba(255,255,255,.96)', border: `1px solid ${C.border}`,
          borderLeft: `4px solid ${C.gold}`, borderRadius: 10, padding: '13px 15px',
          boxShadow: '0 12px 30px rgba(6,40,26,.12)',
        }}>
          <div style={{ fontFamily: MONO, fontSize: 15, color: C.goldInk, fontWeight: 700 }}>打扰 0 条</div>
          <div style={{ fontFamily: SANS, fontSize: 17, color: C.txt2, lineHeight: 1.6, marginTop: 6 }}>
            三天内才允许打断，其余静默进流。
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
