import {iconFor, type IconKind} from './statKind';
import type {KeyStat, LineupPlayer, MatchAnalysis, Side} from '../../schemas/match';

export const findPlayer = (d: MatchAnalysis, side: Side, id: number): LineupPlayer | undefined =>
  d.teams[side].lineup.find((p) => p.id === id) ?? d.teams[side].bench.find((p) => p.id === id);

export const VERSUS_PER_PAGE = 3;
export const PLAYER_PER_PAGE = 2;

export const versusStats = (d: MatchAnalysis) => d.keyStats.filter((k): k is Extract<KeyStat, {kind: 'versus'}> => k.kind === 'versus');
export const playerStats = (d: MatchAnalysis) => d.keyStats.filter((k): k is Extract<KeyStat, {kind: 'player'}> => k.kind === 'player');

/** İstatistik sayfası sayısı: 3 karşılaştırma + 2 oyuncu istatistiği / sayfa. */
export const keyStatPages = (d: MatchAnalysis) =>
  Math.max(1, Math.ceil(versusStats(d).length / VERSUS_PER_PAGE), Math.ceil(playerStats(d).length / PLAYER_PER_PAGE));

/** Sahada ayrı görseli olan karşılaştırma istatistikleri (tabloyla aynı veriden). */
export const PITCH_KINDS: IconKind[] = ['possession', 'shotOn', 'shot', 'corner', 'foul', 'offside', 'chance', 'xg'];
export const pitchStats = (d: MatchAnalysis) =>
  versusStats(d)
    .map((k) => ({...k, icon: iconFor(k.label)}))
    .filter((k) => PITCH_KINDS.includes(k.icon))
    .slice(0, 6);

/** Rakamlar bölümünde saha/yorum sahnesi olan taraflar: sahada görseli ya da analist yorumu varsa. */
export const rakamSides = (d: MatchAnalysis): Side[] =>
  (['home', 'away'] as const).filter((side) => pitchStats(d).length > 0 || !!d.statComments?.[side]?.trim());

/** Analist yorumu varsa (ev ya da dep): tablo sayfaları yorum anlatılırken sessiz döner, ardından yorumla ilgili saha görselleri gelir. */
export const yorumVar = (d: MatchAnalysis) => !!(d.statComments?.home?.trim() || d.statComments?.away?.trim());
export const TABLE_PAGE_FRAMES = 330; // ~5,5 sn / sayfa

/** Yorumun geçtiği konulara göre saha görselleri; hiçbiri eşleşmezse o takımın tüm saha istatistikleri. */
const KONU: Partial<Record<IconKind, string[]>> = {
  possession: ['topa', 'top ', 'hakim', 'oynama', 'pas', 'üstünlük', 'kontrol'],
  shotOn: ['isabet', 'kaleci', 'kurtar'],
  shot: ['şut', 'bitiric', 'gol', 'kale'],
  corner: ['korner'],
  foul: ['faul', 'sert', 'kart', 'mücadele'],
  offside: ['ofsayt'],
  chance: ['fırsat', 'pozisyon', 'kaçır', 'net'],
  xg: ['xg', 'beklenen', 'tehlike'],
};
export function commentStats(d: MatchAnalysis, side: Side) {
  const all = pitchStats(d);
  const yorum = d.statComments?.[side]?.toLocaleLowerCase('tr-TR');
  if (!yorum) return all;
  const hit = all.filter((k) => (KONU[k.icon] ?? []).some((w) => yorum.includes(w)));
  return hit.length > 0 ? hit : all;
}

/** Rakam sahnesinin en az süresi: (ilk sahnede) tablo sayfaları + yorumla ilgili görsellere ayrılan süre. */
export const rakamFirstSide = (d: MatchAnalysis): Side | undefined => rakamSides(d)[0];
export const rakamMinFrames = (d: MatchAnalysis, side: Side) =>
  (rakamFirstSide(d) === side ? keyStatPages(d) * TABLE_PAGE_FRAMES : 0) + (commentStats(d, side).length > 0 ? 300 : 120);
