import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { C, FPS, TOTAL_FRAMES, CUTS, OPEN_S, cut, type ShotId } from './config';
import { useFonts } from './fonts';
import { Subtitle } from './shaders';
import subsTimed from '../public/audio/subs_timed.json';
import { Scene01Open } from './scenes/Scene01Open';
import { Scene02Problem } from './scenes/Scene02Problem';
import { Scene03Home } from './scenes/Scene03Home';
import { Scene04Why } from './scenes/Scene04Why';
import { Scene05Detail } from './scenes/Scene05Detail';
import { Scene06LLM } from './scenes/Scene06LLM';
import { Scene07Ask } from './scenes/Scene07Ask';
import { Scene08Calendar } from './scenes/Scene08Calendar';
import { Scene09Push } from './scenes/Scene09Push';
import { Scene10Bound } from './scenes/Scene10Bound';
import { Scene11Outro } from './scenes/Scene11Outro';

type Cue = { text: string; t0: number; t1: number };
const TIMED = subsTimed as Record<string, Cue[]>;

/* 旁白字幕：每条旁白的字幕块按词级时间戳铺到画面底部。
 * 字幕在「本段 Sequence 内」渲染，因此要减去本段起点。 */
const Subtitles: React.FC<{ id: ShotId; from: number; duration: number }> = ({ id, from, duration }) => {
  const f = useCurrentFrame();
  const cues = TIMED[id] ?? [];
  if (!cues.length) return null;
  const lead = Math.round((cut(id).voiceFrom - from) / 1) - 0; // 段内第几帧开口
  const voiceLead = cut(id).voiceFrom - from;
  return (
    <>
      {cues.map((c, i) => {
        const t = voiceLead + Math.round(c.t0 * FPS);
        const e = voiceLead + Math.round(c.t1 * FPS);
        const d = Math.max(6, e - t);
        if (f < t - 8 || f > e + 10) return null;
        return <Subtitle key={i} text={c.text} t={t} dur={d} frame={f} />;
      })}
    </>
  );
};

/* 段落间的衔接闪白（很轻，避免像 PPT 翻页） */
const Flash: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const d = f - at;
  if (d < -3 || d > 8) return null;
  const t = d < 0 ? (d + 3) / 3 : 1 - d / 8;
  return <div style={{
    position: 'absolute', inset: 0, background: 'rgba(247,249,246,0.0)',
    boxShadow: `inset 0 0 120px rgba(247,249,246,${0.0})`, opacity: 0, pointerEvents: 'none',
  }} />;
};

export const Main: React.FC = () => {
  const ready = useFonts();
  const f = useCurrentFrame();
  const openFrames = Math.round(OPEN_S * FPS);
  const closeFrom = cut('s10').from;

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      {/* 片头 */}
      <Sequence from={0} durationInFrames={openFrames}>
        <Scene01Open dur={openFrames} />
      </Sequence>

      {/* 十段旁白画面 + 音频 */}
      <Sequence from={cut('s01').from} durationInFrames={cut('s01').duration}>
        <Scene02Problem dur={cut('s01').duration} />
        <Audio src={staticFile('audio/s01.mp3')} />
        <Subtitles id="s01" from={cut('s01').from} duration={cut('s01').duration} />
      </Sequence>
      <Sequence from={cut('s02').from} durationInFrames={cut('s02').duration}>
        <Scene03Home dur={cut('s02').duration} />
        <Audio src={staticFile('audio/s02.mp3')} />
        <Subtitles id="s02" from={cut('s02').from} duration={cut('s02').duration} />
      </Sequence>
      <Sequence from={cut('s03').from} durationInFrames={cut('s03').duration}>
        <Scene04Why dur={cut('s03').duration} />
        <Audio src={staticFile('audio/s03.mp3')} />
        <Subtitles id="s03" from={cut('s03').from} duration={cut('s03').duration} />
      </Sequence>
      <Sequence from={cut('s04').from} durationInFrames={cut('s04').duration}>
        <Scene05Detail dur={cut('s04').duration} />
        <Audio src={staticFile('audio/s04.mp3')} />
        <Subtitles id="s04" from={cut('s04').from} duration={cut('s04').duration} />
      </Sequence>
      <Sequence from={cut('s05').from} durationInFrames={cut('s05').duration}>
        <Scene06LLM dur={cut('s05').duration} />
        <Audio src={staticFile('audio/s05.mp3')} />
        <Subtitles id="s05" from={cut('s05').from} duration={cut('s05').duration} />
      </Sequence>
      <Sequence from={cut('s06').from} durationInFrames={cut('s06').duration}>
        <Scene07Ask dur={cut('s06').duration} />
        <Audio src={staticFile('audio/s06.mp3')} />
        <Subtitles id="s06" from={cut('s06').from} duration={cut('s06').duration} />
      </Sequence>
      <Sequence from={cut('s07').from} durationInFrames={cut('s07').duration}>
        <Scene08Calendar dur={cut('s07').duration} />
        <Audio src={staticFile('audio/s07.mp3')} />
        <Subtitles id="s07" from={cut('s07').from} duration={cut('s07').duration} />
      </Sequence>
      <Sequence from={cut('s08').from} durationInFrames={cut('s08').duration}>
        <Scene09Push dur={cut('s08').duration} />
        <Audio src={staticFile('audio/s08.mp3')} />
        <Subtitles id="s08" from={cut('s08').from} duration={cut('s08').duration} />
      </Sequence>
      <Sequence from={cut('s09').from} durationInFrames={cut('s09').duration}>
        <Scene10Bound dur={cut('s09').duration} />
        <Audio src={staticFile('audio/s09.mp3')} />
        <Subtitles id="s09" from={cut('s09').from} duration={cut('s09').duration} />
      </Sequence>

      {/* 片尾：先播完 s10 语音，再定格 */}
      <Sequence from={cut('s10').from} durationInFrames={cut('s10').duration}>
        <Scene11Outro dur={cut('s10').duration} />
        <Audio src={staticFile('audio/s10.mp3')} />
        <Subtitles id="s10" from={cut('s10').from} duration={cut('s10').duration} />
      </Sequence>

      {/* 音效：钉在镜头切换的帧上（模板音效，见 public/sfx/ATTRIBUTION.md） */}
      {SFX.map((s, i) => {
        const at = s.cut ? cut(s.cut).from + (s.offset ?? 0) : s.frame!;
        return (
          <Sequence key={i} from={at} durationInFrames={s.dur ?? 30}>
            <Audio src={staticFile(`sfx/${s.src}`)} volume={s.volume} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

/* —— 音效表 ——
 * 镜头切换用 transition-soft（很轻），进入手机画面用 whoosh-fast，
 * 数字/权重落下用 pop，片尾 riser + impact。音量偏低，不压旁白。 */
export const SFX: { src: string; volume: number; cut?: ShotId; offset?: number; frame?: number; dur?: number }[] = [
  { cut: 's01', offset: 2, src: 'transition-soft.mp3', volume: 0.30 },
  { cut: 's02', offset: 2, src: 'swoosh-quick.mp3', volume: 0.28 },
  { cut: 's03', offset: 2, src: 'transition-soft.mp3', volume: 0.28 },
  { cut: 's04', offset: 2, src: 'swoosh-quick.mp3', volume: 0.26 },
  { cut: 's05', offset: 2, src: 'transition-soft.mp3', volume: 0.28 },
  { cut: 's06', offset: 2, src: 'swoosh-quick.mp3', volume: 0.26 },
  { cut: 's07', offset: 2, src: 'transition-soft.mp3', volume: 0.26 },
  { cut: 's08', offset: 2, src: 'swoosh-quick.mp3', volume: 0.26 },
  { cut: 's09', offset: 2, src: 'transition-soft.mp3', volume: 0.28 },
  { cut: 's10', offset: 2, src: 'riser-cine.mp3', volume: 0.30, dur: 70 },
  { cut: 's10', offset: 96, src: 'impact-cine.mp3', volume: 0.26, dur: 60 },
];
