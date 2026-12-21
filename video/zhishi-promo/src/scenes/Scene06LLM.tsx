import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { C , vt } from '../config';
import { SANS, MONO } from '../fonts';
import { rise } from '../lib';
import { Kicker } from '../shaders';
import { Phone, type CamKey } from '../Phone';

/* —— s05 大模型理解 ——
 * 左边：一条通知的原始字数 → 压成六个槽位（真实 llm.fields 的内容，
 * 取自 t2026-1026-001 的 llm 产物）；右边：手机停在「大模型理解」那一屏。
 * 再用一行真实状态说明引文核验：full 36 / partial 4 / none 1（不隐藏未定位的 1 条）。 */
export const Scene06LLM: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const t = (s: number) => vt('s05', s);

  /* 取自 data 里 t2026-1026-001 的 llm.fields（截图与真实数据一致） */
  const fields = [
    { k: '事件类型', v: '转专业' },
    { k: '谁该看', v: '各学院（部）' },
    { k: '要做什么', v: '成立领导小组并报送名单、初审终审人员名单及选录细则' },
    { k: '在哪办', v: '勤政楼127室 / XueJiKe@ahau.edu.cn' },
    { k: '截止时间', v: '2026-11-06' },
    { k: '所需材料', v: '工作领导小组名单、初审终审人员名单、选录细则' },
  ];

  /* 固定停在大模型理解那一屏：cy=1163 → 可见 812..1514，
   * 「大模型理解」标题、六个槽位、模型依据原文一段全在屏内。 */
  const cam: CamKey[] = [
    { frame: 0, cx: 195, cy: 1163, zoom: 1 },
    { frame: dur, cx: 195, cy: 1163, zoom: 1 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: C.ink }}>
      <AbsoluteFill style={{
        background: `radial-gradient(980px 700px at ${70 + 1.6 * Math.sin(f / 66)}% ${44 + 1.2 * Math.cos(f / 92)}%, rgba(10,122,76,.36), rgba(15,26,21,0) 70%)`,
      }} />
      <Kicker text="05 · 大模型理解" frame={f} start={4} outAt={t(10.6)} />

      {/* 左：六个槽位 */}
      <div style={{ position: 'absolute', left: 120, top: 150, width: 880 }}>
        <div style={{
          fontFamily: SANS, fontSize: 21, color: 'rgba(243,174,0,.95)', letterSpacing: 2.4, fontWeight: 700,
          opacity: rise(f, t(0.1), 16),
        }}>
          构建期离线预计算 · 非实时调用
        </div>
        <div style={{
          fontFamily: '"Zhishi Serif", "Noto Serif SC", serif', fontSize: 64, fontWeight: 700,
          color: '#F7F9F6', lineHeight: 1.25, marginTop: 12, letterSpacing: -1,
          opacity: rise(f, t(0.2), 20),
        }}>
          一千多字，压成六个槽位
        </div>

        <div style={{ marginTop: 34 }}>
          {fields.map((it, i) => {
            const a = rise(f, t(3.4 + i * 0.26), 14);
            return (
              <div key={it.k} style={{
                display: 'flex', alignItems: 'flex-start', gap: 22, padding: '13px 0',
                borderBottom: '1px solid rgba(247,249,246,.10)',
                opacity: a, transform: `translateX(${(1 - a) * 18}px)`,
              }}>
                <span style={{
                  fontFamily: SANS, fontSize: 20, color: 'rgba(243,174,0,.9)', width: 118,
                  flexShrink: 0, paddingTop: 4, fontWeight: 600,
                }}>{it.k}</span>
                <span style={{
                  fontFamily: SANS, fontSize: 23, color: 'rgba(247,249,246,.92)', lineHeight: 1.55,
                }}>{it.v}</span>
              </div>
            );
          })}
        </div>

        {/* 引文核验的真实分布 */}
        <div style={{
          marginTop: 34, display: 'flex', alignItems: 'center', gap: 26,
          opacity: rise(f, t(6.3), 18),
        }}>
          <span style={{ fontFamily: SANS, fontSize: 21, color: 'rgba(247,249,246,.62)' }}>引文定位</span>
          {[
            { k: 'full 36', c: 'rgba(247,249,246,.85)', d: '逐字命中' },
            { k: 'partial 4', c: 'rgba(247,249,246,.6)', d: '前段命中' },
            { k: 'none 1', c: 'rgba(231,120,68,.95)', d: '如实标未定位' },
          ].map((x) => (
            <span key={x.k} style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontFamily: MONO, fontSize: 23, fontWeight: 700, color: x.c }}>{x.k}</span>
              <span style={{ fontFamily: SANS, fontSize: 17, color: 'rgba(247,249,246,.42)' }}>{x.d}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 右：真实详情页的大模型理解区块 */}
      <Phone
        tex="detail"
        cam={cam}
        frame={f}
        x={1480}
        y={500}
        scale={1.04}
        rotY={-8}
        rotX={2}
        glow={0.45}
        enter={{ dur: 22, dy: 28 }}
        sway={[
          { frame: 0, sc: 0.95, rotY: 0, dy: 10 },
          { frame: dur, sc: 1.0, rotY: 2.6, dy: -5 },
        ]}
        tab="detail"
        navTitle="通知详情"
      />

      {/* 标注：模型 / 提示词 / 引文定位 那一行是真实渲染在页面里的
       * （原来放在右上角，会压在手机屏幕上 → 改到左栏底部，整块文字不遮手机） */}
      <div style={{
        position: 'absolute', left: 120, top: 792, width: 880,
        opacity: rise(f, t(7.4), 16) * (1 - rise(f, t(10.4), 12)),
        display: 'flex', alignItems: 'baseline', gap: 22,
      }}>
        <span style={{ fontFamily: SANS, fontSize: 21, fontWeight: 700, color: C.gold, letterSpacing: 1.4 }}>
          页面上写明了
        </span>
        <span style={{ fontFamily: MONO, fontSize: 21, color: 'rgba(247,249,246,.78)', letterSpacing: 0.4 }}>
          model DeepSeek-V3 · quoteMatch full · at 2026-11-08
        </span>
      </div>
    </AbsoluteFill>
  );
};
