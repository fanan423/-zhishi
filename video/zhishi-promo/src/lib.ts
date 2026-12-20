import { Easing, interpolate } from 'remotion';

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const easeOut = Easing.bezier(0.22, 0.75, 0.28, 1);
export const easeInOut = Easing.bezier(0.33, 0, 0.15, 1);
export const easeIn = Easing.bezier(0.55, 0, 0.8, 0.3);

/* 0→1 的入场进度 */
export const rise = (frame: number, start: number, dur = 18, easing = easeOut) =>
  interpolate(frame, [start, start + dur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing,
  });

/* 带淡出的出现：inDur 入场，outAt 开始退场 */
export const appear = (frame: number, start: number, inDur: number, outAt?: number, outDur = 12) => {
  const a = rise(frame, start, inDur);
  const b = outAt === undefined ? 1 : 1 - rise(frame, outAt, outDur, easeInOut);
  return a * b;
};

/* 关键帧相机：keys = [{frame, ...}]，相邻关键帧间按 easing 插值 */
export type Key = { frame: number; [k: string]: number };
export const track = (frame: number, keys: Key[], prop: string, easing = easeInOut) => {
  if (frame <= keys[0].frame) return keys[0][prop];
  const last = keys[keys.length - 1];
  if (frame >= last.frame) return last[prop];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      const t = interpolate(frame, [a.frame, b.frame], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing,
      });
      const va = a[prop] ?? b[prop];
      const vb = b[prop] ?? a[prop];
      return va + (vb - va) * t;
    }
  }
  return last[prop];
};
