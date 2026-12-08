const ONES = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const TENS = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];

/** 0-9999 → Türkçe okunuş ("yüz" ve "bin" önünde "bir" okunmaz). */
export function numberToWords(n: number): string {
  if (n === 0) return ONES[0];
  const parts: string[] = [];
  const th = Math.floor(n / 1000);
  const h = Math.floor((n % 1000) / 100);
  const t = Math.floor((n % 100) / 10);
  const o = n % 10;
  if (th) parts.push((th > 1 ? numberToWords(th) + ' ' : '') + 'bin');
  if (h) parts.push((h > 1 ? ONES[h] + ' ' : '') + 'yüz');
  if (t) parts.push(TENS[t]);
  if (o) parts.push(ONES[o]);
  return parts.join(' ');
}

const ORD_ONES = ['', 'birinci', 'ikinci', 'üçüncü', 'dördüncü', 'beşinci', 'altıncı', 'yedinci', 'sekizinci', 'dokuzuncu'];
const ORD_TENS = ['', 'onuncu', 'yirminci', 'otuzuncu', 'kırkıncı', 'ellinci', 'altmışıncı', 'yetmişinci', 'sekseninci', 'doksanıncı'];
/** 6 → "altıncı", 21 → "yirmi birinci" (1-99). Sıra sayısını TTS "altı." diye okumasın. */
export function ordinalWords(n: number): string {
  if (n < 1 || n > 99) return String(n);
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o === 0 ? ORD_TENS[t] : `${t ? TENS[t] + ' ' : ''}${ORD_ONES[o]}`;
}

const intWords = (s: string) => numberToWords(parseInt(s, 10));
const fracWords = (s: string) => (s.startsWith('0') && s.length > 1 ? [...s].map((c) => ONES[+c]).join(' ') : intWords(s));

/**
 * TTS'e giden metindeki rakamları kelimeye çevirir: model sayıları yanlış okumasın.
 * %68 → yüzde altmış sekiz · 7/10 → on üzerinden yedi · 8,7 → sekiz virgül yedi · 31 → otuz bir
 */
export function spokenNumbers(text: string): string {
  return text
    .replace(/%\s?(\d+)/g, (_, a) => `yüzde ${intWords(a)}`)
    .replace(/(\d+)\/(\d+)/g, (_, a, b) => `${intWords(b)} üzerinden ${intWords(a)}`)
    .replace(/(\d+)[,.]5(?!\d)/g, (_, a) => `${intWords(a)} buçuk`)
    .replace(/(\d+)[,.](\d+)/g, (_, a, b) => `${intWords(a)} virgül ${fracWords(b)}`)
    .replace(/\d+/g, (m) => intWords(m));
}

export type SpokenMap = {
  /** TTS'e giden metin (rakamlar kelimeye çevrilmiş) */
  spoken: string;
  /** Ekranda gösterilecek özgün kelimeler (rakamlar korunur) */
  tokens: string[];
  /** Her özgün kelimenin seste kaç kelimeye karşılık geldiği */
  counts: number[];
};

/** ElevenLabs v3 duygu etiketi, örn [excited]. Seste okunmaz, ekranda gösterilmez. */
export const isTag = (t: string) => /^\[[a-zA-Z]+\]$/.test(t);
export const stripTags = (text: string) => text.replace(/\[[a-zA-Z ]+\]\s*/g, '').trim();

/** Boşlukla bölünen her kelimeyi ayrı çevirir; böylece altyazıda özgün hâli, seste okunuşu kullanılır. Etiketler yalnız seste kalır. */
export function spokenWithMap(text: string): SpokenMap {
  const all = text.split(/\s+/).filter(Boolean);
  const tokens = all.filter((t) => !isTag(t));
  const spokenTokens = tokens.map((t) => spokenNumbers(t));
  // etiketleri özgün konumlarında koru
  let k = 0;
  const spoken = all.map((t) => (isTag(t) ? t : spokenTokens[k++])).join(' ');
  return {spoken, tokens, counts: spokenTokens.map((s) => s.split(/\s+/).filter(Boolean).length)};
}

type W = {w: string; start: number; end: number};

/** TTS kelime zamanlarını özgün kelimelere geri eşler (birden çok sesli kelime → tek ekran kelimesi). */
export function remapWords(words: W[], map: SpokenMap): W[] {
  if (map.counts.reduce((a, b) => a + b, 0) !== words.length) {
    console.warn(`  ! kelime sayısı uyuşmuyor (${words.length} ≠ ${map.counts.reduce((a, b) => a + b, 0)}), altyazı okunuşla gösterilecek`);
    return words;
  }
  let i = 0;
  return map.tokens.map((tok, k) => {
    const group = words.slice(i, i + map.counts[k]);
    i += map.counts[k];
    return {w: tok, start: group[0].start, end: group[group.length - 1].end};
  });
}
