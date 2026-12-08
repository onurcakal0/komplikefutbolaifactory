import type {Word} from '../../schemas/timeline';

/** Süreyi kelimelere karakter uzunluğu oranında böler (sessizlik payı ~%4). */
export function proportionalWords(text: string, durationSec: number): Word[] {
  const tokens = text.split(/\s+/).filter(Boolean);
  const weights = tokens.map((t) => t.length + 1);
  const total = weights.reduce((a, b) => a + b, 0);
  const usable = durationSec * 0.96;
  let t = 0;
  return tokens.map((w, i) => {
    const d = (weights[i] / total) * usable;
    const word = {w, start: +t.toFixed(3), end: +(t + d).toFixed(3)};
    t += d;
    return word;
  });
}

/** ElevenLabs karakter hizalamasından kelime zamanları çıkarır. */
export function wordsFromCharAlignment(chars: string[], starts: number[], ends: number[]): Word[] {
  const words: Word[] = [];
  let cur = '';
  let s = 0;
  let e = 0;
  let inTag = false; // [excited] gibi duygu etiketi karakterleri kelime sayılmaz
  chars.forEach((c, i) => {
    if (c === '[') inTag = true;
    if (inTag) {
      if (c === ']') inTag = false;
      return;
    }
    if (/\s/.test(c)) {
      if (cur) words.push({w: cur, start: s, end: e});
      cur = '';
    } else {
      if (!cur) s = starts[i];
      cur += c;
      e = ends[i];
    }
  });
  if (cur) words.push({w: cur, start: s, end: e});
  return words;
}
