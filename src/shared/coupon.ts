import type {Pick, Predictions} from '../schemas/predictions';

export const STAKE = 100;

export const picksOf = (d: Predictions, predictorId: string): Pick[] => d.picks.filter((p) => p.predictorId === predictorId);
/** Her tahmincinin en yüksek oranlı maçı (eşitlikte ilk girilen). Video yalnız bunu okur ve vurgular. */
export const topPick = (picks: Pick[]) => picks.reduce((b, k) => (k.odds > b.odds ? k : b), picks[0]);
export const totalOdds = (picks: Pick[]) => Math.round(picks.reduce((a, p) => a * p.odds, 1) * 100) / 100;
export const winnings = (picks: Pick[], stake = STAKE) => Math.round(stake * totalOdds(picks) * 100) / 100;

/** 2,15 · 1.245,50 gibi Türkçe gösterim. */
export const fmtOdds = (n: number) => n.toLocaleString('tr-TR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
export const fmtTl = (n: number) => `${n.toLocaleString('tr-TR', {minimumFractionDigits: 2, maximumFractionDigits: 2})} TL`;
/** Sese çevirirken "2,15" okunur; TTS için ondalık virgül, binlik ayracı yok. */
export const spokenNum = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, '').replace('.', ','));

/** Ekranda görünen başlık: hafta numarası her zaman başta olsun ("6. HAFTA ŞAMPİYONLAR LİGİ TAHMİNLERİ"). */
export function displayTitle(d: {week: number; title: string}): string {
  const t = d.title.trim();
  const up = (x: string) => x.toLocaleUpperCase('tr-TR');
  if (/^\d+\.?\s*hafta/i.test(t)) return up(t);
  if (/^hafta\b/i.test(t)) return up(`${d.week}. ${t}`);
  return up(`${d.week}. Hafta · ${t}`);
}
