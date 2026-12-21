import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C , vt } from '../config';
import { SANS, MONO } from '../fonts';
import { rise } from '../lib';
import { Kicker } from '../shaders';
import { Phone, type CamKey } from '../Phone';

/* —— s03「为什么推给我」——
 * 画面：深绿底上逐条落下权重表（数字来自「关于知时」页原文：今天截止 +40、三天内 +28、
 * 点名学院 +22、自定关键词 +20、订阅标签 +16、新收录 +8…），
 * 右边是一部手机，滚到详情页的「和我有关吗」那一屏（真实截图）。
 * 所有文字都是页面里真实写着的，不做"算法示意图礼"。 */
export const Scene04Why: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const t = (s: number) => vt('s03', s);

  const weights = [
    { label: '今天截止', v: '+40', at: 3.37 },
    { label: '三天内', v: '+28', at: 5.04 },
    { label: '点名你的学院', v: '+22', at: 6.56 },
    { label: '订阅标签', v: '+16', at: 8.18 },
    { label: '新收录', v: '+8', at: 9.0 },
  ];

  /* 固定在详情页第一屏（cy=351 → 可见 0..702）：标题、来源、relcard「和你有关吗」、
   * 关键信息前三行都在这一屏里，高亮框也落在这一屏内。 */
  const cam: CamKey[] = [
    { frame: 0, cx: 195, cy: 351, zoom: 1 },
    { frame: dur, cx: 195, cy: 351, zoom: 1 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: C.ink }}>
      <AbsoluteFill style={{
        background: `radial-gradient(1000px 760px at ${28 + 1.6 * Math.sin(f / 66)}% ${46 + 1.2 * Math.cos(f / 92)}%, rgba(10,122,76,.40), rgba(15,26,21,0) 70%)`,
      }} />
      <Kicker text="03 · 可解释排序" frame={f} start={4} outAt={t(9.8)} />

      {/* 左侧：标题 + 权重表 */}
      <div style={{ position: 'absolute', left: 140, top: 150, width: 800 }}>
        <div style={{
          fontFamily: '"Zhishi Serif", "Noto Serif SC", serif', fontSize: 72, fontWeight: 700,
          color: '#F7F9F6', lineHeight: 1.2, opacity: rise(f, t(0.1), 20), letterSpacing: -1,
        }}>
          为什么<br />推给我？
        </div>
        <div style={{
          fontFamily: SANS, fontSize: 24, color: 'rgba(247,249,246,.62)', marginTop: 18,
          opacity: rise(f, t(1.8), 18), letterSpacing: 0.6,
        }}>
          分数是加出来的，每一条都能对上号
        </div>

        <div style={{ marginTop: 40 }}>
          {weights.map((w, i) => {
            const a = rise(f, t(w.at), 14);
            const barW = 320 * a;
            return (
              <div key={w.label} style={{
                display: 'flex', alignItems: 'center', gap: 20, height: 54,
                opacity: a, transform: `translateX(${(1 - a) * 26}px)`,
              }}>
                <span style={{ fontFamily: SANS, fontSize: 27, color: '#F7F9F6', width: 300 }}>{w.label}</span>
                <span style={{ height: 6, width: barW, borderRadius: 3, background: `linear-gradient(90deg, ${C.gold}, rgba(243,174,0,.35))` }} />
                <span style={{ fontFamily: MONO, fontSize: 27, fontWeight: 700, color: C.gold, width: 90 }}>{w.v}</span>
              </div>
            );
          })}
          <div style={{
            marginTop: 26, fontFamily: SANS, fontSize: 22, color: 'rgba(247,249,246,.55)',
            opacity: rise(f, t(9.2), 18),
          }}>
            只有三天内截止才允许打扰，其余静默进流。
          </div>
        </div>
      </div>

      {/* 右侧：详情页「和我有关吗」那一屏；高亮框画在正文坐标系里，跟着镜头走 */}
      <Phone
        tex="detail"
        cam={cam}
        frame={f}
        x={1460}
        y={500}
        scale={1.04}
        rotY={-8}
        rotX={2}
        dim={0.3}
        glow={0.5}
        tab="detail"
        navTitle="通知详情"
        enter={{ dur: 22, dy: 28 }}
        sway={[
          { frame: 0, sc: 0.95, rotY: 0, dy: 10 },
          { frame: dur, sc: 1.0, rotY: -2.6, dy: -5 },
        ]}
        chrome={true}
      >
        {/* 正文坐标：relcard 在 y 248..471 */}
        <div style={{
          position: 'absolute', left: 10, top: 240, width: 370, height: 240,
          border: '2px solid #F3AE00', borderRadius: 8,
          opacity: rise(f, t(11.2), 16) * (1 - rise(f, t(14.5), 12)),
          boxShadow: '0 0 0 5px rgba(243,174,0,.18)',
        }} />
      </Phone>

      {/* 底部一句：详情页真实写着的那行话 */}
      <div style={{
        position: 'absolute', left: 140, bottom: 168, width: 900,
        opacity: rise(f, t(12.0), 16) * (1 - rise(f, t(14.9), 12)),
      }}>
        <div style={{ fontFamily: SANS, fontSize: 21, color: C.gold, fontWeight: 700, letterSpacing: 1 }}>
          详情页 · 和我有关吗
        </div>
        <div style={{ fontFamily: SANS, fontSize: 25, color: '#F7F9F6', lineHeight: 1.6, marginTop: 8 }}>
          「对照你的档案（本科生 · 大一 · 信息与人工智能学院），这条推给你。」
        </div>
      </div>
    </AbsoluteFill>
  );
};
