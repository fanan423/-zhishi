import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C , vt } from '../config';
import { SANS } from '../fonts';
import { rise } from '../lib';

/* —— s10 片尾 ——
 * 「好雨知时节，当春乃发生。」→ 字标落定 + 署名。
 * 与片头同一套深绿/纸白语言，首尾呼应。 */
export const Scene11Outro: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const t = (s: number) => vt('s10', s);

  const drops = Array.from({ length: 30 }).map((_, i) => {
    const x = 40 + i * 62 + ((i * 41) % 36);
    const speed = 0.6 + ((i * 11) % 8) / 10;
    const offset = ((f * speed + i * 110) % 1300) - 140;
    const len = 40 + ((i * 23) % 70);
    const op = 0.04 + ((i * 5) % 9) / 90;
    return <div key={i} style={{
      position: 'absolute', left: x, top: offset, width: 1.1, height: len,
      background: `linear-gradient(180deg, rgba(255,255,255,0), rgba(255,255,255,${op}))`,
    }} />;
  });

  return (
    <AbsoluteFill style={{ backgroundColor: C.ink }}>
      <AbsoluteFill style={{
        background: 'radial-gradient(1150px 780px at 50% 42%, rgba(10,122,76,.44), rgba(15,26,21,0) 68%)',
      }} />
      <AbsoluteFill style={{ overflow: 'hidden', opacity: 0.85 }}>{drops}</AbsoluteFill>

      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
        {/* 诗句 */}
        <div style={{
          opacity: rise(f, t(0.1), 26),
          fontFamily: '"Zhishi Serif", "Noto Serif SC", serif',
          fontSize: 78, fontWeight: 700, color: '#F7F9F6', letterSpacing: 6, lineHeight: 1.5,
          textAlign: 'center',
        }}>
          好雨知时节<span style={{ margin: '0 26px', color: 'rgba(243,174,0,.9)' }}>·</span>当春乃发生
        </div>

        {/* 分隔线 */}
        <div style={{
          width: 420 * rise(f, t(2.6), 26), height: 2, marginTop: 42,
          background: 'linear-gradient(90deg, rgba(243,174,0,0), rgba(243,174,0,.9), rgba(243,174,0,0))',
        }} />

        {/* 字标 */}
        <div style={{
          display: 'flex', alignItems: 'baseline', gap: 22, marginTop: 44,
          opacity: rise(f, t(3.4), 24),
          transform: `translateY(${(1 - rise(f, t(3.4), 24)) * 18}px)`,
        }}>
          <span style={{
            fontFamily: '"Zhishi Serif", "Noto Serif SC", serif', fontSize: 120, fontWeight: 800,
            color: '#F7F9F6', letterSpacing: 8,
          }}>知时</span>
          <span style={{
            fontFamily: SANS, fontSize: 26, color: 'rgba(247,249,246,.7)', letterSpacing: 2,
            paddingBottom: 14,
          }}>把别人看得见的信息，送到该看的人手上</span>
        </div>
      </AbsoluteFill>

      {/* 落款 */}
      <div style={{
        position: 'absolute', left: 0, right: 0, bottom: 74, textAlign: 'center',
        opacity: rise(f, t(7.5), 26),
        fontFamily: SANS, fontSize: 21, color: 'rgba(247,249,246,.5)', letterSpacing: 1.6,
      }}>
        安徽农业大学 · 公开通知聚合与主动推送 ·「农芯智」AI 智能体创新大赛参赛作品
      </div>
    </AbsoluteFill>
  );
};
