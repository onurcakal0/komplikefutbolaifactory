/** Maç analizi ligleri. Süper Lig mevcut görünümü korur; Avrupa kupalarında lig logosu, renk teması ve "temsilcimiz" ifadeleri eklenir. */
export type LeagueId = 'superlig' | 'ucl' | 'uel' | 'uecl';

export type LeagueDef = {
  id: LeagueId;
  /** Videoda ve formda görünen ad. */
  name: string;
  /** Konuşmada okunan ad ("… Ligi'nde"). */
  spoken: string;
  /** public/ altında logo. */
  logo: string;
  /** Video vurgu rengi (koyu zeminde okunur). */
  accent: string;
  /** Hazır eklenebilen Türk takımları (kısaltma). */
  teams: string[];
};

export const LEAGUES: Record<LeagueId, LeagueDef> = {
  superlig: {id: 'superlig', name: 'Trendyol Süper Lig', spoken: 'Süper Lig', logo: 'leagues/superlig.png', accent: '#E30A17', teams: []},
  ucl: {id: 'ucl', name: 'UEFA Şampiyonlar Ligi', spoken: 'Şampiyonlar Ligi', logo: 'leagues/ucl.png', accent: '#5B8CFF', teams: ['GS', 'FB']},
  uel: {id: 'uel', name: 'UEFA Avrupa Ligi', spoken: 'Avrupa Ligi', logo: 'leagues/uel.png', accent: '#FF7A1A', teams: ['BJK']},
  uecl: {id: 'uecl', name: 'UEFA Konferans Ligi', spoken: 'Konferans Ligi', logo: 'leagues/uecl.png', accent: '#2FD45A', teams: ['TS']},
};

export const LEAGUE_IDS = Object.keys(LEAGUES) as LeagueId[];

/** Avrupa'da "temsilcimiz" denen takımlar. */
export const TR_REPS = ['GS', 'FB', 'BJK', 'TS'];

export const STAGES = ['Lig aşaması', 'Eleme turu', 'Play-off', 'Son 16', 'Çeyrek final', 'Yarı final', 'Final'] as const;

export const isEuro = (id?: string) => id === 'ucl' || id === 'uel' || id === 'uecl';

export const leagueOf = (meta: {league?: string}): LeagueDef | undefined => (isEuro(meta.league) ? LEAGUES[meta.league as LeagueId] : undefined);

/** "5. HAFTA" ya da aşama adı ("SON 16"). */
export function roundLabel(meta: {round: number; stage?: string; league?: string}, upper = true): string {
  const lig = !isEuro(meta.league) || !meta.stage || meta.stage === 'Lig aşaması';
  const t = lig ? `${meta.round}. ${upper ? 'HAFTA' : 'Hafta'}` : meta.stage!;
  return upper ? t.toLocaleUpperCase('tr-TR') : t;
}
