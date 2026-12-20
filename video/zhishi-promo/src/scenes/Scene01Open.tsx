import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C } from '../config';
import { SANS } from '../fonts';
import { rise } from '../lib';

/* —— 片头（品牌定格）——
 * 深绿底，纸白字。右上角有细弱的雨丝线（"好雨知时节"的意象），
 * 中间是「知时」逐字落定 + 一句话定位。全程不用画面，只有字与光。 */
export const Scene01Open: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const line = rise(f, 6, 26);
  const zishi = rise(f, 14, 30);
  const sub = rise(f, 30, 26);

  /* 雨丝：细线缓慢下落，实现为循环偏移（不依赖随机，画面稳定） */
  const drops = Array.from({ length: 26 }).map((_, i) => {
    const x = 60 + i * 70 + ((i * 37) % 40);
    const speed = 0.7 + ((i * 13) % 7) / 10;
    const offset = ((f * speed + i * 90) % 1240) - 120;
    const len = 46 + ((i * 29) % 60);
    const op = 0.05 + ((i * 7) % 9) / 90;
    return <div key={i} style={{
      position: 'absolute', left: x, top: offset, width: 1.2, height: len,
      background: `linear-gradient(180deg, rgba(255,255,255,0), rgba(255,255,255,${op}))`,
    }} />;
  });

  return (
    <AbsoluteFill style={{ backgroundColor: C.ink }}>
      {/* 背景：知时绿的光晕 + 雨丝 */}
      <AbsoluteFill style={{
        background: 'radial-gradient(1200px 800px at 50% 44%, rgba(10,122,76,.42), rgba(15,26,21,0) 68%)',
      }} />
      <AbsoluteFill style={{ overflow: 'hidden', opacity: 0.85 }}>{drops}</AbsoluteFill>

      {/* 中央字标 */}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 20, opacity: line, transform: `scaleX(${0.6 + 0.4 * line})`,
        }}>
          <span style={{ width: 60 * line, height: 2, background: 'rgba(243,174,0,.85)' }} />
          <span style={{ fontFamily: SANS, fontSize: 24, letterSpacing: 6, color: 'rgba(247,249,246,.72)' }}>
            校园信息雷达
          </span>
          <span style={{ width: 60 * line, height: 2, background: 'rgba(243,174,0,.85)' }} />
        </div>

        <div style={{
          display: 'flex', gap: 26, marginTop: 26,
          fontFamily: '"Zhishi Serif", "Noto Serif SC", serif',
          fontSize: 190, fontWeight: 800, color: '#F7F9F6', letterSpacing: 10,
          lineHeight: 1.05,
        }}>
          {['知', '时'].map((ch, i) => {
            const t = rise(f, 14 + i * 7, 26);
            return (
              <span key={ch} style={{
                display: 'inline-block', opacity: t,
                transform: `translateY(${(1 - t) * 46}px) scale(${1.06 - 0.06 * t})`,
                filter: `blur(${(1 - t) * 12}px)`,
                textShadow: '0 20px 60px rgba(0,0,0,.35)',
              }}>{ch}</span>
            );
          })}
        </div>

        <div style={{
          marginTop: 30, opacity: sub, transform: `translateY(${(1 - sub) * 14}px)`,
          fontFamily: SANS, fontSize: 30, color: 'rgba(247,249,246,.86)', letterSpacing: 2, textAlign: 'center',
        }}>
          把该看到的人，和该看到的通知，送到一起
        </div>
        <div style={{
          marginTop: 22, opacity: rise(f, 46, 22), fontFamily: SANS, fontSize: 20,
          color: 'rgba(247,249,246,.46)', letterSpacing: 3,
        }}>
          安徽农业大学 · 公开通知聚合与主动推送
        </div>
      </AbsoluteFill>

      {/* 底部一角：片长提示（很轻，避免像 PPT 封面） */}
      <div style={{
        position: 'absolute', right: 88, bottom: 68, opacity: rise(f, 50, 20) * 0.6,
        fontFamily: SANS, fontSize: 18, color: 'rgba(247,249,246,.5)', letterSpacing: 2,
      }}>2 分钟 · 真实界面</div>
    </AbsoluteFill>
  );
};
