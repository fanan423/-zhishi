import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C , vt } from '../config';
import { SANS, MONO } from '../fonts';
import { rise } from '../lib';
import { Kicker } from '../shaders';
import { Phone, type CamKey } from '../Phone';

/* —— s06 问答 ——
 * 手机停在问答页：顶部头条「这周还剩几件事？」+ 统计数据（13 个问题 / 28 条和你有关 / 52% 数据完备度）
 * 逐个问题点开，答案下面那行「依据」就是这一段的重点。
 * 画面是真实的 body-ask.png / body-ask-first.png。 */
export const Scene07Ask: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const t = (s: number) => vt('s06', s);

  const cam: CamKey[] = [
    { frame: 0, cx: 195, cy: 220, zoom: 1.04 },
    { frame: t(2.4), cx: 195, cy: 260, zoom: 1.1 },
    { frame: t(4.4), cx: 195, cy: 340, zoom: 1.16 },
    { frame: dur, cx: 195, cy: 380, zoom: 1.18 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <AbsoluteFill style={{
        background: 'radial-gradient(920px 640px at 76% 48%, rgba(10,122,76,.12), rgba(244,247,244,0) 70%)',
      }} />
      <Kicker text="06 · 有疑问直接问" frame={f} start={3} outAt={t(8.5)} />

      <Phone
        tex="ask"
        cam={cam}
        frame={f}
        x={1340}
        y={556}
        scale={1.46}
        rotY={-9}
        rotX={2}
        persp={2200}
        glow={0.5}
        tab="ask"
        navTitle="问答 · 有问题直接问"
      />

      {/* 左：标题与三条真实能力 */}
      <div style={{ position: 'absolute', left: 130, top: 240, width: 700 }}>
        <div style={{
          fontFamily: '"Zhishi Serif", "Noto Serif SC", serif', fontSize: 76, fontWeight: 700,
          color: C.ink, lineHeight: 1.22, letterSpacing: -1.2,
          opacity: rise(f, t(0.1), 20),
        }}>
          不用翻通知，<br />问一句就行
        </div>
        <div style={{ height: 5, width: 150, background: C.brand, marginTop: 22, borderRadius: 2, opacity: rise(f, t(0.5), 18) }} />

        {[
          { q: '今天有什么非要办的？', d: '按倒计时 = 0 的真实条目算', at: 1.3 },
          { q: '哪天我可以空出来？', d: '未来一周逐天检查有没有截止事项', at: 2.8 },
          { q: '要是只办一件，该办哪个？', d: '按分数排出唯一推荐，并写明理由', at: 4.2 },
        ].map((it, i) => {
          const a = rise(f, t(it.at), 16);
          return (
            <div key={it.q} style={{
              marginTop: i === 0 ? 44 : 26, opacity: a, transform: `translateX(${(1 - a) * -14}px)`,
            }}>
              <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 700, color: C.txt }}>{it.q}</div>
              <div style={{ fontFamily: SANS, fontSize: 20, color: C.txt2, marginTop: 6, lineHeight: 1.55 }}>{it.d}</div>
            </div>
          );
        })}
      </div>

      {/* 右下：答案下面那行「依据」（真实页面里就长这样） */}
      <div style={{
        position: 'absolute', right: 76, top: 180, width: 520, opacity: rise(f, t(3.1), 18) * (1 - rise(f, t(7.8), 12)),
      }}>
        <div style={{ fontFamily: SANS, fontSize: 20, fontWeight: 700, color: C.brand, letterSpacing: 1.4 }}>
          每个答案都带一行「依据」
        </div>
        <div style={{
          marginTop: 12, background: 'rgba(255,255,255,.96)', border: `1px solid ${C.border}`,
          borderLeft: `4px solid ${C.brand}`, borderRadius: 10, padding: '14px 16px',
          boxShadow: '0 12px 30px rgba(6,40,26,.12)',
        }}>
          <div style={{ fontFamily: MONO, fontSize: 15, color: C.brand, fontWeight: 700, letterSpacing: 1 }}>依据</div>
          <div style={{ fontFamily: SANS, fontSize: 18, color: C.txt2, lineHeight: 1.6, marginTop: 6 }}>
            统计口径：与你有关（订阅标签 + 身份匹配）且倒计时为 0 的条目。
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
