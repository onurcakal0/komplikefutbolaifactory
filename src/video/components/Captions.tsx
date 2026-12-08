import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Word} from '../../schemas/timeline';
import {springs, theme} from '../theme/tokens';

type Chunk = {words: Word[]; start: number; end: number};

/** En fazla 3 kelime; noktalama sonrası yeni parça başlar. */
export function chunkWords(words: Word[], max = 3): Chunk[] {
  const chunks: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) chunks.push({words: cur, start: cur[0].start, end: cur[cur.length - 1].end});
    cur = [];
  };
  for (const w of words) {
    cur.push(w);
    if (cur.length >= max || /[.,?!:;]$/.test(w.w)) flush();
  }
  flush();
  return chunks;
}

const clean = (w: string) => w.replace(/[.,?!:;]+$/, '');

/** Hormozi/karaoke tarzı: aktif kelime neon + büyür, diğerleri beyaz. Sahne yerel kareye göre çalışır. */
export const Captions: React.FC<{words: Word[]; bottom?: number}> = ({words, bottom = 330}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const chunks = React.useMemo(() => chunkWords(words), [words]);

  const idx = chunks.findIndex((c, i) => t >= c.start - 0.04 && t < (chunks[i + 1]?.start ?? c.end + 0.35) - 0.04);
  if (idx < 0) return null;
  const chunk = chunks[idx];
  const pop = spring({frame: frame - Math.round(chunk.start * fps), fps, config: springs.snappy});

  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom, display: 'flex', justifyContent: 'center', padding: '0 60px', pointerEvents: 'none'}}>
      <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 44px', transform: `scale(${0.9 + 0.1 * pop})`, fontFamily: theme.fontDisplay, fontSize: 100, lineHeight: 1.15}}>
        {chunk.words.map((w, i) => {
          const active = t >= w.start - 0.02 && t < w.end + 0.02;
          const spoken = t >= w.end;
          return (
            <span
              key={i}
              style={{
                color: active ? theme.neon : theme.text,
                opacity: spoken || active ? 1 : 0.75,
                transform: `scale(${active ? 1.14 : 1})`,
                display: 'inline-block',
                WebkitTextStroke: '10px #07090F',
                paintOrder: 'stroke fill',
                textShadow: active ? `0 0 36px ${theme.neon}99` : 'none',
              }}
            >
              {clean(w.w).toLocaleUpperCase('tr-TR')}
            </span>
          );
        })}
      </div>
    </div>
  );
};
