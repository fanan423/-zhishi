/* 知时 2 分钟介绍片 —— 时间轴与配色（单一事实源）
 *
 * 旁白时长来自 public/audio/subs.json 的词级时间戳（.cache/shot/build_subs.py 生成），
 * 画面/字幕/音频的帧位全部由这里派生，避免"画面写一套帧、音频写另一套帧"对不上。
 */

export const FPS = 30;
export const W = 1920;
export const H = 1080;

/* 知时 / 安农 VI 色（与 知时_可用版.html 的 :root 变量一致） */
export const C = {
  bg: '#F4F7F4',
  surface: '#FFFFFF',
  border: '#DCE5DC',
  borderSoft: '#EDF2ED',
  brand: '#00653E',
  brand2: '#0A7A4C',
  brandSoft: 'rgba(0,101,62,.10)',
  gold: '#F3AE00',
  goldInk: '#8A6000',
  goldSoft: 'rgba(243,174,0,.16)',
  alert: '#E77844',
  alertInk: '#B04A1C',
  txt: '#1B2A22',
  txt2: '#5C6B62',
  txt3: '#93A096',
  ink: '#0F1A15',
  paper: '#F7F9F6',
};

/* ---------- 时间轴 ---------- */

export type ShotId = 's01' | 's02' | 's03' | 's04' | 's05' | 's06' | 's07' | 's08' | 's09' | 's10';
export const ORDER: ShotId[] = ['s01', 's02', 's03', 's04', 's05', 's06', 's07', 's08', 's09', 's10'];

/* 片头（品牌定格，无旁白） */
export const OPEN_S = 2.6;
/* 片尾定格（最后一句说完后让字标/署名落定） */
export const OUTRO_HOLD = 4.9;

/* 语音实际末词结束时间（秒，subs.json 的词级 t+d） */
export const SPEECH: Record<ShotId, number> = {
  s01: 12.12, s02: 8.89, s03: 15.05, s04: 10.53, s05: 12.99,
  s06: 8.22, s07: 7.85, s08: 10.65, s09: 9.92, s10: 7.31,
};

/* 旁白开口前的画面预备（秒）：画面先到位，旁白再开口 */
export const LEAD: Record<ShotId, number> = {
  s01: 0.55, s02: 0.5, s03: 0.5, s04: 0.5, s05: 0.45,
  s06: 0.45, s07: 0.4, s08: 0.45, s09: 0.5, s10: 0.5,
};

/* 每段说完后的呼吸（秒） */
export const GAP: Record<ShotId, number> = {
  s01: 0.7, s02: 0.45, s03: 0.55, s04: 0.45, s05: 0.4,
  s06: 0.45, s07: 0.45, s08: 0.45, s09: 0.7, s10: 0,
};

/* 每段旁白的开口时刻（秒，全片时间） */
const voiceAt: Record<string, number> = {};
{
  let t = OPEN_S;
  for (const id of ORDER) {
    voiceAt[id] = t;
    t += SPEECH[id] + LEAD[id] + GAP[id];
  }
}

export const TOTAL_S = voiceAt['s10'] + SPEECH['s10'] + OUTRO_HOLD;
export const TOTAL_FRAMES = Math.round(TOTAL_S * FPS);

/* 每段：画面起点（早于旁白 LEAD 秒）、旁白起点、画面时长（到下一段画面起点） */
export type Cut = { id: ShotId; from: number; voiceFrom: number; duration: number };
export const CUTS: Cut[] = ORDER.map((id, i) => {
  const fromS = voiceAt[id] - LEAD[id];
  const from = Math.round(fromS * FPS);
  const nextFromS = i + 1 < ORDER.length ? voiceAt[ORDER[i + 1]] - LEAD[ORDER[i + 1]] : TOTAL_S;
  return {
    id,
    from: Math.max(0, from),
    voiceFrom: Math.round(voiceAt[id] * FPS),
    duration: Math.round(nextFromS * FPS) - Math.max(0, from),
  };
});

export const cut = (id: ShotId) => CUTS.find((c) => c.id === id)!;

/* 字幕时间戳（秒，音频文件内 → 全片帧） */
export const subAt = (id: ShotId, sec: number) => cut(id).voiceFrom + Math.round(sec * FPS);

/* 场景内时间：场景组件拿到的 frame 是相对本段起点（cut.from）的，
 * 而旁白文稿里的秒数是相对「开口时刻」的 → 加 LEAD 换算成段内帧。 */
export const vt = (id: ShotId, sec: number) => Math.round((LEAD[id] + sec) * FPS);

