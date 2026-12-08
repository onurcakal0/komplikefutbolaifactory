/** Trendyol Süper Lig takımları. Renkler yaklaşık; istersen buradan düzelt. */
export type TeamDef = {name: string; short: string; primary: string; secondary: string; aliases: string[]};

export const TEAMS: TeamDef[] = [
  {name: 'Amedspor', short: 'AMD', primary: '#D6001C', secondary: '#00A651', aliases: ['amed', 'amedsportif']},
  {name: 'Çorum FK', short: 'COR', primary: '#E8E8E8', secondary: '#111111', aliases: ['corum', 'arcacorum']},
  {name: 'Beşiktaş', short: 'BJK', primary: '#E8E8E8', secondary: '#111111', aliases: ['besiktas']},
  {name: 'Alanyaspor', short: 'ALN', primary: '#00A651', secondary: '#F7931E', aliases: ['alanya', 'corendon']},
  {name: 'Rizespor', short: 'RZE', primary: '#00923F', secondary: '#1E5BA8', aliases: ['rize', 'caykur']},
  {name: 'Erzurumspor', short: 'ERZ', primary: '#3AA7E0', secondary: '#111111', aliases: ['erzurum']},
  {name: 'Eyüpspor', short: 'EYP', primary: '#7B2D8E', secondary: '#FFD200', aliases: ['eyup']},
  {name: 'Fenerbahçe', short: 'FB', primary: '#002D72', secondary: '#FFED00', aliases: ['fenerbahce']},
  {name: 'Galatasaray', short: 'GS', primary: '#A90432', secondary: '#FDB912', aliases: ['galatasaray']},
  {name: 'Gaziantep FK', short: 'GFK', primary: '#D71920', secondary: '#111111', aliases: ['gaziantep', 'gazisehir']},
  {name: 'Gençlerbirliği', short: 'GNC', primary: '#D71920', secondary: '#111111', aliases: ['genclerbirligi']},
  {name: 'Göztepe', short: 'GOZ', primary: '#FFD200', secondary: '#D71920', aliases: ['goztepe']},
  {name: 'Başakşehir', short: 'BSK', primary: '#F58220', secondary: '#1B2A5C', aliases: ['basaksehir']},
  {name: 'Kasımpaşa', short: 'KSM', primary: '#1B4F9C', secondary: '#FFFFFF', aliases: ['kasimpasa']},
  {name: 'Kocaelispor', short: 'KOC', primary: '#00A651', secondary: '#111111', aliases: ['kocaeli']},
  {name: 'Samsunspor', short: 'SAM', primary: '#D71920', secondary: '#FFFFFF', aliases: ['samsun']},
  {name: 'Trabzonspor', short: 'TS', primary: '#9B1B4B', secondary: '#4DA3FF', aliases: ['trabzon']},
  {name: 'Konyaspor', short: 'KON', primary: '#00A651', secondary: '#FFFFFF', aliases: ['konya', 'tumosan']},
];

export const norm = (s: string) =>
  s.toLowerCase().replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/i̇/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/[^a-z]/g, '');

/** Ad, kısaltma ya da API adıyla takım bulur; bulamazsa nötr bir takım üretir. */
export function findTeam(nameOrShort: string): TeamDef {
  const n = norm(nameOrShort);
  const hit =
    TEAMS.find((t) => norm(t.short) === n || norm(t.name) === n) ??
    TEAMS.find((t) => t.aliases.some((a) => n.includes(a)) || n.includes(norm(t.name)));
  return hit ?? {name: nameOrShort, short: nameOrShort.replace(/[^\p{L}]/gu, '').slice(0, 3).toLocaleUpperCase('tr-TR') || '???', primary: '#8A93A6', secondary: '#07090F', aliases: []};
}

/** Koyu zeminde görünmeyen renkleri (lacivert, siyah) beyaza doğru açar. */
export function onDark(hex: string): string {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum >= 0.4) return hex;
  const t = 0.35;
  const mix = (c: number) => Math.round(c + (255 - c) * t).toString(16).padStart(2, '0');
  return `#${mix(r)}${mix(g)}${mix(b)}`;
}
