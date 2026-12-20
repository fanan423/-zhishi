import { Composition } from 'remotion';
import { Main } from './Main';
import { FPS, H, TOTAL_FRAMES, W } from './config';

export const Root: React.FC = () => (
  <Composition
    id="ZhishiPromo"
    component={Main}
    durationInFrames={TOTAL_FRAMES}
    fps={FPS}
    width={W}
    height={H}
  />
);
