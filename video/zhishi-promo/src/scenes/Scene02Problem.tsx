import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C , vt } from '../config';
import { SANS, SERIF } from '../fonts';
import { rise } from '../lib';
import { Kicker } from '../shaders';

/* —— s01 问题 ——
 * 深绿背景，三张「网页卡片」从三个方向飘进来（教务处 / 学院 / 图书馆），
 * 中间的"一个人"始终没有收到任何一张 —— 图示化"没送到该看的人手上"。
 * 后段切入「知时」的定位句。画面全为文字与几何，不含任何真实界面截图（截图在 s02 才出现）。 */
export const Scene02Problem: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const t = (s: number) => vt('s01', s);

  const srcs = [
    { name: '教务处', url: 'jwc.ahau.edu.cn', x: 190, y: 250, r: -5, at: 1.2, n: 12 },
    { name: '学院', url: 'xxb.ahau.edu.cn', x: 1160, y: 210, r: 4, at: 2.3, n: 23 },
    { name: '图书馆', url: 'lib.ahau.edu.cn', x: 700, y: 620, r: -2, at: 3.4, n: 16 },
  ];

  const lost = rise(f, t(7.4), 26);
  const kickerOut = t(9.6);

  return (
    <AbsoluteFill style={{ backgroundColor: C.ink }}>
      <AbsoluteFill style={{
        background: 'radial-gradient(1100px 760px at 50% 40%, rgba(10,122,76,.34), rgba(15,26,21,0) 70%)',
      }} />

      <Kicker text="01 · 问题" frame={f} start={6} outAt={kickerOut} />

      {/* 三个来源 */}
      {srcs.map((s, i) => {
        const a = rise(f, t(s.at), 22);
        const drift = Math.sin((f / 30) * 0.4 + i) * 5;
        return (
          <div key={s.name} style={{
            position: 'absolute', left: s.x, top: s.y + drift, width: 430,
            opacity: a * (1 - lost * 0.5),
            transform: `translateY(${(1 - a) * 30}px) rotate(${s.r}deg) scale(${0.96 + 0.04 * a})`,
          }}>
            <div style={{
              background: 'rgba(247,249,246,.06)', border: '1px solid rgba(247,249,246,.16)',
              borderRadius: 14, padding: '20px 22px', backdropFilter: 'blur(3px)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: C.gold }} />
                <span style={{ fontFamily: SANS, fontSize: 22, fontWeight: 700, color: '#F7F9F6' }}>{s.name}</span>
                <span style={{ fontFamily: SANS, fontSize: 15, color: 'rgba(247,249,246,.42)' }}>{s.url}</span>
              </div>
              {/* 骨架行 */}
              <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 9 }}>
                {Array.from({ length: 4 }).map((_, k) => (
                  <div key={k} style={{
                    height: 8, borderRadius: 4,
                    width: `${[92, 76, 84, 58][k]}%`,
                    background: 'rgba(247,249,246,.16)',
                  }} />
                ))}
              </div>
              <div style={{
                marginTop: 16, fontFamily: SANS, fontSize: 15, color: 'rgba(243,174,0,.9)',
              }}>{s.n} 条待读</div>
            </div>
          </div>
        );
      })}

      {/* 中间那一条「没收到」 */}
      <div style={{
        position: 'absolute', left: 760, top: 400, width: 400, textAlign: 'center',
        opacity: lost, transform: `translateY(${(1 - lost) * 20}px)`,
      }}>
        <div style={{
          width: 74, height: 74, borderRadius: '50%', margin: '0 auto 18px',
          border: '2px dashed rgba(231,120,68,.85)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'rgba(231,120,68,.95)', fontSize: 34,
        }}>!</div>
        <div style={{ fontFamily: SANS, fontSize: 26, color: '#F7F9F6', fontWeight: 600, letterSpacing: 0.6 }}>
          不是没人看
        </div>
        <div style={{ fontFamily: SANS, fontSize: 26, color: 'rgba(231,120,68,.95)', fontWeight: 700, marginTop: 8, letterSpacing: 0.6 }}>
          是根本没送到该看的人手上
        </div>
      </div>

      {/* 收尾定位句 */}
      <div style={{
        position: 'absolute', left: 0, right: 0, bottom: 210, textAlign: 'center',
        opacity: rise(f, t(10.0), 24),
      }}>
        <span style={{
          fontFamily: SERIF, fontSize: 62, fontWeight: 700, color: '#F7F9F6', letterSpacing: 4,
        }}>知时</span>
        <span style={{
          fontFamily: SANS, fontSize: 27, color: 'rgba(247,249,246,.62)', marginLeft: 24, letterSpacing: 1.5,
        }}>把散落各处的通知，收拢成一条你的流</span>
      </div>
    </AbsoluteFill>
  );
};
