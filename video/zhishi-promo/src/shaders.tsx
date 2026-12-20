import { C } from './config';
import { SANS } from './fonts';
import { rise } from './lib';

/* 每条字幕：底部居中的半透明白条，左侧小绿方块（与 Ink Press 的 caption 语言一致，
 * 但配色换成知时的深绿/纸白，字号放大到 1080p 下能看清）。 */
export const Subtitle: React.FC<{ text: string; t: number; dur: number; frame: number }> = ({ text, t, dur, frame }) => {
  const fin = rise(frame, t, 8);
  const fout = 1 - rise(frame, t + dur, 8);
  const o = fin * fout;
  if (o <= 0.002) return null;
  return (
    <div style={{
      position: 'absolute', left: 0, right: 0, bottom: 56,
      display: 'flex', justifyContent: 'center', pointerEvents: 'none', zIndex: 200,
    }}>
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 14,
        maxWidth: 1500, padding: '14px 30px', borderRadius: 10,
        background: 'rgba(15,26,21,.78)', backdropFilter: 'blur(6px)',
        color: '#F7F9F6', fontFamily: SANS, fontSize: 34, fontWeight: 500, lineHeight: 1.3,
        letterSpacing: 0.4, opacity: o, transform: `translateY(${(1 - fin) * 10}px)`,
        boxShadow: '0 10px 30px rgba(0,0,0,.22)',
      }}>
        <span style={{ width: 9, height: 9, background: C.gold, borderRadius: 1, flexShrink: 0 }} />
        <span>{text}</span>
      </div>
    </div>
  );
};

/* 左上角的小标签（章节/主题提示） */
export const Kicker: React.FC<{ text: string; frame: number; start: number; outAt?: number }> = ({ text, frame, start, outAt }) => {
  const a = rise(frame, start, 14);
  const b = outAt === undefined ? 1 : 1 - rise(frame, outAt, 12);
  const o = a * b;
  if (o <= 0.002) return null;
  return (
    <div style={{
      position: 'absolute', left: 88, top: 74, display: 'flex', alignItems: 'center', gap: 12,
      opacity: o, transform: `translateX(${(1 - a) * -14}px)`, fontFamily: SANS,
    }}>
      <span style={{ width: 26, height: 3, background: C.brand }} />
      <span style={{ fontSize: 22, fontWeight: 700, color: C.brand, letterSpacing: 1.2 }}>{text}</span>
    </div>
  );
};

/* 大标题（字卡）：衬线字逐字/逐词上浮，金色短线在下方展开 */
export const BigLine: React.FC<{
  frame: number; start: number; dur?: number; outAt?: number;
  children: React.ReactNode; size?: number; color?: string; accent?: string; align?: 'left' | 'center';
}> = ({ frame, start, dur = 22, outAt, children, size = 96, color = C.ink, accent = C.brand, align = 'left' }) => {
  const a = rise(frame, start, dur);
  const b = outAt === undefined ? 1 : 1 - rise(frame, outAt, 12);
  const o = a * b;
  if (o <= 0.002) return null;
  return (
    <div style={{ opacity: o, transform: `translateY(${(1 - a) * 24}px)`, textAlign: align }}>
      <div style={{
        fontFamily: '"Zhishi Serif", "Noto Serif SC", serif',
        fontSize: size, fontWeight: 700, color, letterSpacing: '-0.01em', lineHeight: 1.16,
      }}>{children}</div>
      <div style={{
        height: 6, width: 180, borderRadius: 3, background: accent,
        margin: align === 'center' ? '26px auto 0' : '26px 0 0',
        transform: `scaleX(${a})`, transformOrigin: align === 'center' ? 'center' : 'left',
      }} />
    </div>
  );
};
