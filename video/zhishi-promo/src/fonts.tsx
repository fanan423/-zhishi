import { staticFile } from 'remotion';
import { useEffect, useState } from 'react';

/* 中文衬线（Noto Serif SC）与无衬线（Noto Sans SC）从 public/fonts 加载。
 * 画面必须等字体就绪再算尺寸，否则第一帧会用回退字体重排。 */
let started = false;

export const useFonts = () => {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (started) {
      setReady(true);
      return;
    }
    started = true;
    const faces = [
      new FontFace('Zhishi Serif', `url(${staticFile('fonts/NotoSerifSC-VF.ttf')})`, { weight: '200 900' }),
      new FontFace('Zhishi Sans', `url(${staticFile('fonts/NotoSansSC-VF.ttf')})`, { weight: '100 900' }),
    ];
    Promise.all(faces.map((f) => f.load().then((loaded) => document.fonts.add(loaded))))
      .then(() => setReady(true))
      .catch(() => setReady(true));
  }, []);
  return ready;
};

export const SERIF = '"Zhishi Serif", "Noto Serif SC", ui-serif, Georgia, serif';
export const SANS = '"Zhishi Sans", "Noto Sans SC", "Microsoft YaHei", sans-serif';
export const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
