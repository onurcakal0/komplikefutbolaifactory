import {z} from 'zod';
import {MatchAnalysisSchema, type BenchPlayer, type LineupPlayer, type MatchAnalysis, type Shot, type Side} from '../../schemas/match';
import {findTeam, norm, type TeamDef} from '../../shared/teams';
import {isEuro, LEAGUES, STAGES, TR_REPS} from '../../shared/leagues';

const TakimSchema = z.object({
  dizilis: z.string().regex(/^\d(-\d){1,4}$/, 'örn: 4-2-3-1'),
  /** kaleciden forvete, her hat soldan sağa. Satır: "numara İsim [puan]" */
  kadro: z.array(z.string()).length(11, 'tam 11 oyuncu yaz'),
  /** Yedekler: forma no, isim, isteğe bağlı puan; yerine girdiği oyuncunun numarası ve giriş dakikası. */
  yedekler: z.array(z.object({no: z.number().int(), ad: z.string().min(1), puan: z.number().min(0).max(10).optional(), yerine: z.number().int().optional(), dakika: z.number().int().optional()})).default([]),
});
const HucumSchema = z.object({
  oyuncu: z.number().int().describe('forma no'),
  sut: z.number().int().min(0),
  isabetli: z.number().int().min(0),
  goller: z.array(z.number().int()).default([]).describe('gol dakikaları'),
});
const Taraf = z.enum(['ev', 'dep']);
const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'renk #RRGGBB olmalı');
const RenkSchema = z.object({ana: Hex, ikinci: Hex, kisa: z.string().max(4).optional()});
const PerfSchema = z.object({oyuncu: z.number().int(), puan: z.number(), istatistik: z.array(z.string()).min(2).max(3)});
/** Maçın adamı tek oyuncu: takım (ev/dep) + oyuncu. Eski kayıtlardaki {ev, dep} biçimi de okunur: puanı yüksek olan seçilir. */
const MvpSchema = z
  .union([
    PerfSchema.extend({takim: Taraf}),
    z.object({ev: PerfSchema, dep: PerfSchema}).transform((o) => (o.ev.puan >= o.dep.puan ? {...o.ev, takim: 'ev' as const} : {...o.dep, takim: 'dep' as const})),
  ]);

/** Elle doldurulan sade maç dosyasının şeması (YAML). Oyuncular, takımlarının içinde forma numarasıyla anılır. */
export const ManualSchema = z.object({
  mac: z.object({
    lig: z.string().default('Trendyol Süper Lig'),
    hafta: z.number().int(),
    tarih: z.union([z.string(), z.date()]).transform((d) => (d instanceof Date ? d.toISOString().slice(0, 10) : d)),
    ev: z.string(),
    deplasman: z.string(),
    skor: z.string().regex(/^\d+\s*-\s*\d+$/, 'örn: 3-1 (ev-deplasman)'),
    baslik: z.string().optional(),
    /** Avrupa kupası seçildiyse lig kimliği; yoksa Süper Lig görünümü. */
    lig_id: z.enum(['superlig', 'ucl', 'uel', 'uecl']).optional(),
    asama: z.enum(STAGES).optional(),
    /** Listede olmayan (yabancı) takım için forma renkleri ve kısa ad. */
    ev_renk: RenkSchema.optional(),
    dep_renk: RenkSchema.optional(),
  }),
  ev_takim: TakimSchema,
  dep_takim: TakimSchema,
  hucum: z.object({ev: HucumSchema, dep: HucumSchema}),
  /** İki takım karşılaştırması: etiket, ev, dep. En fazla 6 (sayfa başına 3). */
  takim_istatistikleri: z.array(z.object({etiket: z.string(), ev: z.number(), dep: z.number(), ondalik: z.number().int().min(0).max(2).default(0)})).max(6).default([]),
  /** Tek oyuncu istatistikleri: top kaybı, kilit pas, en çok pas... En fazla 6 (sayfa başına 2). */
  oyuncu_istatistikleri: z
    .array(z.object({etiket: z.string(), takim: Taraf, oyuncu: z.number().int(), deger: z.number(), ortalama: z.number().optional(), kotu: z.boolean().default(false)}))
    .max(6)
    .default([]),
  macin_adami: MvpSchema,
  /** Eski kayıtlar için kabul edilir, videoda kullanılmaz. */
  hayal_kirikligi: z.unknown().optional(),
  /** Maçın rakamları bölümünde sesli okunan analist yorumu. */
  rakam_yorumu: z.object({ev: z.string().max(400, 'en fazla 400 karakter').optional(), dep: z.string().max(400, 'en fazla 400 karakter').optional()}).optional(),
  cta: z.string().optional(),
});
export type Manual = z.infer<typeof ManualSchema>;

const stat = (s: string) => {
  const i = s.indexOf(':');
  if (i < 0) throw new Error(`İstatistik "Etiket: değer" biçiminde olmalı: "${s}"`);
  return {label: s.slice(0, i).trim(), value: s.slice(i + 1).trim()};
};
const side = (t: 'ev' | 'dep'): Side => (t === 'ev' ? 'home' : 'away');

function parseLineup(who: string, formation: string, lines: string[]): LineupPlayer[] {
  const rows = [1, ...formation.split('-').map(Number)];
  if (rows.reduce((a, b) => a + b, 0) !== 11) throw new Error(`${who}: diziliş toplamı 10 olmalı (${formation})`);
  const lineup = lines.map((raw, idx) => {
    const mt = raw.trim().match(/^(\d+)\s+(.+?)(?:\s+(\d+(?:[.,]\d+)?))?$/);
    if (!mt) throw new Error(`${who}: kadro satırı "numara İsim [puan]" olmalı: "${raw}"`);
    let row = 0;
    let rest = idx;
    while (rest >= rows[row]) rest -= rows[row++];
    const pos = row === 0 ? 'GK' : row === 1 ? 'DF' : row === rows.length - 1 ? 'FW' : 'MF';
    return {
      id: Number(mt[1]),
      name: mt[2].trim(),
      number: Number(mt[1]),
      pos: pos as LineupPlayer['pos'],
      grid: `${row + 1}:${rest + 1}`,
      rating: mt[3] ? Number(mt[3].replace(',', '.')) : undefined,
    };
  });
  // Aynı forma numarası tekrarlanırsa hata verme: ilk oyuncu numarayı korur, tekrar edene benzersiz iç kimlik verilir.
  const seen = new Set<number>();
  for (const p of lineup) {
    if (seen.has(p.id)) {
      console.warn(`[uyarı] ${who}: ${p.id} numarası iki kez yazılmış, yine de devam ediliyor (${p.name})`);
      let id = p.id + 1000;
      while (seen.has(id)) id += 1000;
      p.id = id;
    }
    seen.add(p.id);
  }
  return lineup;
}

function parseBench(who: string, bench: Manual['ev_takim']['yedekler'], lineup: LineupPlayer[]): BenchPlayer[] {
  const seen = new Set(lineup.map((p) => p.id));
  return bench.map((b) => {
    let id = b.no;
    if (seen.has(id)) {
      console.warn(`[uyarı] ${who}: yedek ${b.no} numarası kadroda zaten var, yine de devam ediliyor (${b.ad})`);
      while (seen.has(id)) id += 1000;
    }
    seen.add(id);
    const out = lineup.find((p) => p.number === b.yerine);
    return {id, name: b.ad.trim(), number: b.no, pos: 'MF' as const, grid: '0:0', rating: b.puan, subFor: out?.id, minute: b.dakika};
  });
}

function attackOf(who: string, h: z.infer<typeof HucumSchema>, lineup: LineupPlayer[]) {
  if (!lineup.some((p) => p.id === h.oyuncu)) throw new Error(`hucum (${who}): ${h.oyuncu} numaralı oyuncu kadroda yok`);
  if (h.isabetli > h.sut) throw new Error(`hucum (${who}): isabetli şut toplam şuttan büyük olamaz`);
  const goals = Math.min(h.goller.length, h.isabetli);
  const shots: Shot[] = [
    ...Array.from({length: h.sut - h.isabetli}, (): Shot => ({playerId: h.oyuncu, outcome: 'miss'})),
    ...Array.from({length: h.isabetli - goals}, (): Shot => ({playerId: h.oyuncu, outcome: 'saved'})),
    ...h.goller.slice(0, goals).map((minute): Shot => ({playerId: h.oyuncu, outcome: 'goal', minute})),
  ].slice(-8);
  return {topPlayerId: h.oyuncu, shots};
}

/** Listede olmayan takım için formdan gelen renk/kısa adı uygular (bilinen takıma dokunmaz). */
function teamOf(name: string, renk?: z.infer<typeof RenkSchema>): TeamDef {
  const t = findTeam(name);
  if (t.aliases.length || !renk) return t;
  return {...t, primary: renk.ana, secondary: renk.ikinci, short: (renk.kisa?.trim() || t.short).toLocaleUpperCase('tr-TR')};
}

export function fromManual(m: Manual): MatchAnalysis {
  const [gh, ga] = m.mac.skor.split('-').map((x) => parseInt(x, 10));
  const home = teamOf(m.mac.ev, m.mac.ev_renk);
  const away = teamOf(m.mac.deplasman, m.mac.dep_renk);
  const league = m.mac.lig_id && m.mac.lig_id !== 'superlig' ? m.mac.lig_id : undefined;
  const represent = league ? (TR_REPS.includes(home.short) ? 'home' : TR_REPS.includes(away.short) ? 'away' : undefined) : undefined;
  // Kimlik ASCII olmalı: yabancı takımların kısaltmasında ş, ç gibi harfler olabilir.
  const slug = (t: TeamDef) => norm(t.short) || 'x';
  const homeLineup = parseLineup(`ev_takim (${home.name})`, m.ev_takim.dizilis, m.ev_takim.kadro);
  const awayLineup = parseLineup(`dep_takim (${away.name})`, m.dep_takim.dizilis, m.dep_takim.kadro);
  const benches = {home: parseBench(`ev_takim (${home.name})`, m.ev_takim.yedekler, homeLineup), away: parseBench(`dep_takim (${away.name})`, m.dep_takim.yedekler, awayLineup)};
  const lineups = {home: [...homeLineup, ...benches.home], away: [...awayLineup, ...benches.away]};
  const has = (t: 'ev' | 'dep', n: number, where: string) => {
    if (!lineups[side(t)].some((p) => p.id === n)) throw new Error(`${where}: ${t === 'ev' ? home.name : away.name} kadrosunda ${n} numaralı oyuncu yok`);
  };

  const keyStats: MatchAnalysis['keyStats'] = [
    ...m.takim_istatistikleri.map((t) => ({kind: 'versus' as const, label: t.etiket, home: t.ev, away: t.dep, decimals: t.ondalik})),
    ...m.oyuncu_istatistikleri.map((o) => {
      has(o.takim, o.oyuncu, `oyuncu_istatistikleri (${o.etiket})`);
      return {kind: 'player' as const, label: o.etiket, team: side(o.takim), playerId: o.oyuncu, value: o.deger, compare: o.ortalama, compareLabel: 'Takım ort.', tone: (o.kotu ? 'bad' : 'good') as 'bad' | 'good'};
    }),
  ];
  if (keyStats.length === 0) throw new Error('En az bir takım ya da oyuncu istatistiği gir');

  const mvpT = m.macin_adami.takim;
  has(mvpT, m.macin_adami.oyuncu, 'macin_adami');
  const mvpName = lineups[side(mvpT)].find((p) => p.id === m.macin_adami.oyuncu)!.name;
  const headline = m.mac.baslik ?? (gh > ga ? `${home.name} sahadan galip ayrıldı` : gh < ga ? `${away.name} deplasmanda kazandı` : 'Puanlar paylaşıldı');
  const perf = (p: z.infer<typeof PerfSchema>) => ({playerId: p.oyuncu, rating: p.puan, stats: p.istatistik.map(stat)});

  return MatchAnalysisSchema.parse({
    type: 'match_analysis',
    id: `${slug(home)}-${slug(away)}-${m.mac.tarih}`,
    meta: {
      competition: league && isEuro(league) ? LEAGUES[league].name : m.mac.lig,
      round: m.mac.hafta,
      date: m.mac.tarih,
      ...(league ? {league, stage: m.mac.asama, represent} : {}),
    },
    teams: {
      home: {name: home.name, short: home.short, colors: {primary: home.primary, secondary: home.secondary}, score: gh, formation: m.ev_takim.dizilis, lineup: homeLineup, bench: benches.home},
      away: {name: away.name, short: away.short, colors: {primary: away.primary, secondary: away.secondary}, score: ga, formation: m.dep_takim.dizilis, lineup: awayLineup, bench: benches.away},
    },
    headline,
    attack: {home: attackOf(home.name, m.hucum.ev, lineups.home), away: attackOf(away.name, m.hucum.dep, lineups.away)},
    keyStats,
    statComments: {home: m.rakam_yorumu?.ev?.trim() || undefined, away: m.rakam_yorumu?.dep?.trim() || undefined},
    mvp: {side: side(mvpT), ...perf(m.macin_adami)},
    cta: m.cta ?? `Maçın adamımız ${mvpName}. Sen katılıyor musun?`,
  });
}
