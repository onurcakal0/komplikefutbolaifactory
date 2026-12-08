import type {SceneTiming, Timeline} from '../../schemas/timeline';
import type {TtsResult} from '../tts/types';

/** Sahne başına en az bu kadar kare: animasyonların tamamlanması için. */
export const minFrames = (id: string) => {
  if (id.startsWith('kupon-')) return 360;
  if (id.startsWith('attack')) return 360;
  if (id.startsWith('keystats')) return 330; // ~5,5 sn sessiz
  if (id.startsWith('pitchstats')) return 420;
  if (id.startsWith('lineup')) return 210;
  if (id === 'intro') return 180;
  if (id.startsWith('mvp') || id.startsWith('flop')) return 300;
  return 150;
};

export const LEAD_SEC = 0.15; // ses başlamadan önce animasyona nefes
export const TAIL_SEC = 0.25; // ses bittikten sonra bekleme
export const SFX_TAIL_SEC = 1.8; // kupon sahnesi sonunda efekt payı

export function buildTimeline(fps: number, items: {id: string; tts: TtsResult; audioRel: string; min?: number}[]): Timeline {
  const scenes: SceneTiming[] = items.map(({id, tts, audioRel, min}) => {
    // kupon sahnelerinde oran söylendikten sonra tribün/düdük efekti çalsın
    const need = Math.ceil((LEAD_SEC + tts.durationSec + TAIL_SEC + (id.startsWith('kupon-') ? SFX_TAIL_SEC : 0)) * fps);
    return {
      id,
      frames: Math.max(min ?? minFrames(id), need),
      audio: audioRel,
      // altyazı zamanları sahne başlangıcına göre: LEAD_SEC kaydır
      words: tts.words.map((w) => ({w: w.w, start: +(w.start + LEAD_SEC).toFixed(3), end: +(w.end + LEAD_SEC).toFixed(3)})),
    };
  });
  return {fps, scenes};
}
