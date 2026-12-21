import { AbsoluteFill, Img, staticFile } from 'remotion';
import { C } from './config';
import { SANS } from './fonts';
import { TEX } from './textures';
import { clamp, easeInOut, rise, track, type Key } from './lib';

/* 手机实体：390×844，圆角 40，深绿描边（对齐 知时_可用版.html 的 .phone）。
 * 屏幕内容是一张长图（已裁掉导航栏），用 translate + zoom 做滚动与推拉。 */
export const PHONE_W = 390;
export const PHONE_H = 844;
export const NAV_H = 72;
export const TAB_H = 70;

/* 画布尺寸与安全区：整机（含 13px 机身描边）必须完整落在画面里，
 * 且底部要给字幕条（bottom:56，高约 72）让路，否则字幕会压在手机的 tabbar 上。 */
const W_CANVAS = 1920;
const H_CANVAS = 1080;
const FIT_TOP = 26;
const FIT_BOTTOM = 940;                       // 字幕条顶边约 952
const PHONE_FULL_W = PHONE_W + 26;
const PHONE_FULL_H = PHONE_H + 26;

/* cx/cy 为「正文坐标系」（body-*.png 的 CSS px，0..390 × 0..h）；会被夹在可滚范围内。 */
export type CamKey = Key & { cx: number; cy: number; zoom: number };
/* 画布空间的运镜轨道：sc=整机缩放倍率、rotY/rotX/rotZ=倾角、dy=上下位移。
 * 只动「手机整体在画布里的大小/角度/位置」——屏幕内容不放大、不裁字，
 * 但镜头有推进感（配 enter 入场，画面就不是死的）。
 * 所有关键帧都受「整机必须完整落在安全区」的硬约束，越界会被夹回来。 */
export type SwayKey = Key & { sc?: number; rotY?: number; rotX?: number; rotZ?: number; dy?: number };

/* 轨道插值：某个 prop 没写过关键帧时返回 undefined（调用方用默认值兜底） */
const trackOpt = (frame: number, keys: SwayKey[], prop: string, easing = easeInOut): number | undefined => {
  const has = keys.some((k) => k[prop] !== undefined);
  if (!has) return undefined;
  const filled: Key[] = keys.map((k) => ({ frame: k.frame, [prop]: k[prop] ?? 0 }));
  return track(frame, filled, prop, easing);
};
export const Phone: React.FC<{
  tex: string;
  cam: CamKey[];
  frame: number;
  x?: number; y?: number; scale?: number;
  rotZ?: number; rotX?: number; rotY?: number; persp?: number;
  shadow?: number; dim?: number; glow?: number; chrome?: boolean;
  children?: React.ReactNode;
  overlay?: React.ReactNode;
  navTitle?: string;
  tab?: string; // tabbar 高亮态（截图文件名后缀）
  /** 入场动效：整机淡入 + 轻微上浮缩放（不改变最终位置，不会出画） */
  enter?: { dur?: number; dy?: number; delay?: number };
  /** 运镜轨道（画布空间）：整机缓慢推近/倾角摆动，屏幕内容不动 */
  sway?: SwayKey[];
}> = ({
  tex, cam, frame, x = 960, y = 540, scale = 1,
  rotZ = 0, rotX = 0, rotY = 0, persp = 1700,
  shadow = 1, dim = 0, glow = 0, chrome = true,
  children, overlay, navTitle = '知时 · 信息雷达', tab, enter, sway,
}) => {
  const t = TEX[tex] ?? { w: 391, h: 832 };
  const cx = track(frame, cam, 'cx', easeInOut);
  const cyRaw = track(frame, cam, 'cy', easeInOut);
  /* 屏内缩放的安全上限：正文左右各有 16 CSS px 内边距，
   * zoom 到 1.06 时最外侧元素仍在 390 宽屏幕内（z=1.09 才会切到边）。
   * 夹在 1.06 以内 → 「有推近的动效」但「屏幕上不会被切字」。 */
  const ZOOM_MAX = 1.06;
  const zoom = Math.min(track(frame, cam, 'zoom', easeInOut), ZOOM_MAX);

  /* 入场：只做「短距离上浮 + 缩放微收 + 淡入」，不做横向位移，避免中途出画 */
  const enterP = enter
    ? rise(frame, enter.delay ?? 0, enter.dur ?? 20)
    : 1;
  const enterDy = enter ? (enter.dy ?? 26) : 0;
  const enterScale = enter ? 1 - 0.05 * (1 - enterP) : 1;

  const swayKeys = sway ?? [];
  const scMul = trackOpt(frame, swayKeys, 'sc') ?? 1;
  const swRotY = rotY + (trackOpt(frame, swayKeys, 'rotY') ?? 0);
  const swRotX = rotX + (trackOpt(frame, swayKeys, 'rotX') ?? 0);
  const swRotZ = rotZ + (trackOpt(frame, swayKeys, 'rotZ') ?? 0);
  const swDy = trackOpt(frame, swayKeys, 'dy') ?? 0;

  /* 整机约束：手机（含机身描边）必须完整落在「顶 26 / 底 940」的安全区里 ——
   * 之前 scale=1.5 / y=556 时手机高 1266px、上下各切掉 77/109px，
   * 导航栏和 tabbar 都缺一块。这里直接按可用高度反算上限，宁可小也不切。
   * 安全区高 914 → 整机 870 高 → 最大 scale = 914/870 ≈ 1.05（单机场景）。 */
  const SAFE_H = FIT_BOTTOM - FIT_TOP;        // 914
  const SAFE_W = W_CANVAS - 2 * 0;            // 横向不受限（x 由场景给）
  const maxByH = SAFE_H / PHONE_FULL_H;       // ≈ 1.05
  const sc = Math.min(scale * scMul, maxByH, SAFE_W / PHONE_FULL_W);
  /* 手机中心夹进安全区，防止 y 给大了顶出去 */
  const halfH = (PHONE_FULL_H * sc) / 2;
  const cyCanvas = Math.max(FIT_TOP + halfH, Math.min(y + swDy, FIT_BOTTOM - halfH));

  const areaH = PHONE_H - NAV_H;              // 772
  /* 屏幕底部有 70px 的 tabbar 压在内容之上，真正可见的内容区高度要减掉它。
   * 不减的话滚动定位会把「正好一屏」的内容压到 tabbar 底下，看起来像被切了一块。 */
  const tabH = tab ? TAB_H : 0;
  const visibleAreaH = areaH - tabH;          // 702
  /* 正文坐标系：滚动范围 0..(h - visibleAreaH/zoom)。cy 是视口中心落在正文里的位置。 */
  const viewPortH = visibleAreaH / zoom;
  const maxScroll = Math.max(0, t.h - viewPortH);
  const cy = Math.max(viewPortH / 2, Math.min(cyRaw, maxScroll + viewPortH / 2));

  /* zoom 后 body 左上角应落在 (0, 0) 的屏幕坐标：把正文点 (cx, cy) 拉到视口中心。
   * 视口中心在「内容区」坐标里 = (195, visibleAreaH/2)。 */
  const VX = PHONE_W / 2;                     // 195
  const VY = visibleAreaH / 2;                // 351

  return (
    <AbsoluteFill style={{ backgroundColor: 'transparent' }}>
      <div
        style={{
          position: 'absolute', left: x, top: cyCanvas + enterDy * (1 - enterP), width: 0, height: 0,
          opacity: enter ? (0.15 + 0.85 * enterP) : 1,
          transform: `translate(-50%,-50%) perspective(${persp}px) rotateX(${swRotX}deg) rotateY(${swRotY}deg) rotateZ(${swRotZ}deg) scale(${sc * enterScale})`,
          transformStyle: 'preserve-3d',
        }}
      >
        {glow > 0 ? (
          <div style={{
            position: 'absolute', left: -PHONE_W / 2 - 90, top: -PHONE_H / 2 - 90,
            width: PHONE_W + 180, height: PHONE_H + 180, borderRadius: 110,
            background: `radial-gradient(closest-side, rgba(10,122,76,${0.34 * glow}), rgba(10,122,76,0) 72%)`,
            filter: 'blur(16px)',
          }} />
        ) : null}
        {/* 机身投影 */}
        <div style={{
          position: 'absolute', left: -PHONE_W / 2, top: -PHONE_H / 2,
          width: PHONE_W, height: PHONE_H, borderRadius: 44,
          boxShadow: `0 34px 96px rgba(6,40,26,${0.30 * shadow}), 0 0 0 11px ${C.ink}, 0 0 0 13px #26332C`,
          background: C.ink,
        }} />
        {/* 屏幕 */}
        <div style={{
          position: 'absolute', left: -PHONE_W / 2, top: -PHONE_H / 2,
          width: PHONE_W, height: PHONE_H, borderRadius: 40, background: C.bg, overflow: 'hidden',
        }}>
          {/* 内容区：导航栏下方 */}
          <div style={{ position: 'absolute', left: 0, top: NAV_H, right: 0, height: areaH, overflow: 'hidden' }}>
            <div
              style={{
                position: 'absolute', left: 0, top: 0, width: PHONE_W,
                zoom,
                transform: `translate(${VX / zoom - cx}px, ${VY / zoom - cy}px)`,
                transformOrigin: '0 0',
              }}
            >
              {/* 正文坐标系 = body 图片左上角（导航栏已裁掉），原点与内容区左上角一致 */}
              <div style={{ position: 'absolute', left: 0, top: 0, width: PHONE_W, height: t.h }}>
                <Img src={staticFile(`textures/body-${tex}.png`)} style={{ position: 'absolute', left: 0, top: 0, width: PHONE_W, height: t.h }} />
                {children}
              </div>
            </div>
          </div>

          {/* 导航栏 */}
          {chrome ? (
            <div style={{
              position: 'absolute', left: 0, top: 0, right: 0, height: NAV_H, zIndex: 30,
              background: C.brand, color: '#fff', padding: '33px 16px 11px',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontFamily: SANS,
            }}>
              <div style={{ fontSize: 15.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{
                  width: 28, height: 28, borderRadius: '50%', display: 'inline-flex',
                  alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 800, letterSpacing: 0.2,
                  background: 'linear-gradient(135deg,#0A7A4C,#00653E)',
                  boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.45)',
                }}>安农</span>
                {navTitle}
              </div>
              <span style={{
                fontSize: 11.5, fontWeight: 600, background: 'rgba(255,255,255,.16)',
                borderRadius: 20, padding: '5px 11px',
              }}>浅色</span>
            </div>
          ) : null}

          {/* Tabbar（贴着手机底部） */}
          {tab ? (
            <Img
              src={staticFile(`textures/tab-${tab}.png`)}
              style={{ position: 'absolute', left: 0, bottom: 0, width: PHONE_W, zIndex: 31 }}
            />
          ) : null}

          {/* 刘海 */}
          <div style={{
            position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
            width: 148, height: 26, background: C.ink, borderRadius: '0 0 15px 15px', zIndex: 60,
          }} />
          {dim > 0 ? (
            <div style={{ position: 'absolute', inset: 0, background: `rgba(9,20,16,${dim})`, zIndex: 55 }} />
          ) : null}
        </div>
      </div>
      {overlay}
    </AbsoluteFill>
  );
};

/* 画布空间的标注卡片（贴在手机旁边，指出屏幕里正在发生什么） */
export const Callout: React.FC<{
  frame: number; start: number; outAt?: number;
  x: number; y: number; w?: number; title: string; body?: string;
  accent?: string; side?: 'left' | 'right';
}> = ({ frame, start, outAt, x, y, w = 340, title, body, accent = C.brand, side = 'right' }) => {
  const t = rise(frame, start, 16);
  const o = outAt === undefined ? 1 : 1 - rise(frame, outAt, 12);
  const vis = t * o;
  if (vis <= 0.002) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, transform: `translateY(${(1 - t) * 18}px)`, opacity: vis }}>
      <div style={{
        position: 'relative',
        background: 'rgba(255,255,255,.97)', border: `1px solid ${C.border}`,
        borderRadius: 12, padding: '15px 17px', boxShadow: '0 14px 38px rgba(6,40,26,.16)',
        fontFamily: SANS, borderLeft: `4px solid ${accent}`,
      }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: C.txt, lineHeight: 1.35 }}>{title}</div>
        {body ? <div style={{ fontSize: 15.5, color: C.txt2, lineHeight: 1.62, marginTop: 7 }}>{body}</div> : null}
      </div>
      <div style={{
        position: 'absolute', top: 30, ...(side === 'right' ? { left: -28, width: 28 } : { right: -28, width: 28 }),
        height: 2, background: `linear-gradient(${side === 'right' ? '90deg' : '270deg'}, ${accent}00, ${accent})`,
      }} />
    </div>
  );
};
