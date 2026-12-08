import {z} from 'zod';

const Pos = z.enum(['GK', 'DF', 'MF', 'FW']);
export const SideSchema = z.enum(['home', 'away']);

export const LineupPlayerSchema = z.object({
  /** Takım içinde benzersiz (genelde forma numarası). */
  id: z.number().int(),
  name: z.string(),
  number: z.number().int(),
  pos: Pos,
  /** "satır:sütun" (API-Football). satır 1 = kaleci, sütun soldan sağa. */
  grid: z.string().regex(/^\d+:\d+$/),
  rating: z.number().min(0).max(10).optional(),
});

/** Yedek oyuncu: kimin yerine girdiği (subFor = çıkan oyuncunun id'si) ve dakika isteğe bağlı. */
export const BenchPlayerSchema = LineupPlayerSchema.extend({subFor: z.number().int().optional(), minute: z.number().int().optional()});

export const TeamSchema = z.object({
  name: z.string(),
  short: z.string(),
  colors: z.object({primary: z.string(), secondary: z.string()}),
  score: z.number().int(),
  formation: z.string().regex(/^\d(-\d){1,4}$/, 'örn: 4-2-3-1'),
  lineup: z.array(LineupPlayerSchema).length(11),
  bench: z.array(BenchPlayerSchema).default([]),
});

export const ShotSchema = z.object({
  playerId: z.number().int(),
  /** Bilinmiyorsa (API-Football şut dakikası vermez, sadece gol dakikası) etiket çizilmez. */
  minute: z.number().int().optional(),
  /** Şut noktası, 0-100. x: uzunluk (100 = rakip kale çizgisi), y: genişlik. Yoksa oyuncunun diziliş konumu kullanılır. */
  x: z.number().min(0).max(100).optional(),
  y: z.number().min(0).max(100).optional(),
  outcome: z.enum(['goal', 'saved', 'miss', 'blocked', 'post']),
  xg: z.number().min(0).max(1).optional(),
});

export const TeamAttackSchema = z.object({topPlayerId: z.number().int(), shots: z.array(ShotSchema)});

export const StatLineSchema = z.object({label: z.string(), value: z.string()});

export const PerformanceSchema = z.object({
  playerId: z.number().int(),
  rating: z.number().min(0).max(10),
  /** Öne çıkan 2-3 stat. */
  stats: z.array(StatLineSchema).min(2).max(3),
});

/** Maçın adamı: tek oyuncu, hangi takımdan olduğu side ile belirtilir. Eski {home, away} kayıtlar okunurken puanı yüksek olan seçilir. */
export const MvpSchema = z.preprocess(
  (v) => {
    const o = v as {home?: {rating: number}; away?: {rating: number}} | null;
    if (o && typeof o === 'object' && 'home' in o && 'away' in o && o.home && o.away) {
      const side = o.home.rating >= o.away.rating ? 'home' : 'away';
      return {side, ...o[side]};
    }
    return v;
  },
  PerformanceSchema.extend({side: SideSchema}),
);

export const KeyStatSchema = z.discriminatedUnion('kind', [
  /** İki takım karşılaştırması (xG, şut, pas...). Sayfa başına 3. */
  z.object({kind: z.literal('versus'), label: z.string(), home: z.number(), away: z.number(), decimals: z.number().int().min(0).max(2).default(0)}),
  /** Tek oyuncu istatistiği; compare = takım ortalaması. tone: bad → kırmızı. Sayfa başına 2. */
  z.object({
    kind: z.literal('player'),
    label: z.string(),
    team: SideSchema,
    playerId: z.number().int(),
    value: z.number(),
    compare: z.number().optional(),
    compareLabel: z.string().default('Takım ort.'),
    tone: z.enum(['good', 'bad']).default('good'),
  }),
]);

export const MatchAnalysisSchema = z.object({
  type: z.literal('match_analysis'),
  id: z.string().regex(/^[a-z0-9-]+$/, 'ASCII, küçük harf, tire'),
  meta: z.object({
    competition: z.string(),
    round: z.number().int(),
    date: z.string(),
    /** Avrupa kupaları: lig kimliği (yoksa Süper Lig görünümü), aşama ve "temsilcimiz" olan taraf. */
    league: z.enum(['superlig', 'ucl', 'uel', 'uecl']).optional(),
    stage: z.string().optional(),
    represent: SideSchema.optional(),
  }),
  teams: z.object({home: TeamSchema, away: TeamSchema}),
  headline: z.string(),
  /** Her iki takımın hücum özeti */
  attack: z.object({home: TeamAttackSchema, away: TeamAttackSchema}),
  /** Kapanışta tek cümlelik tartışma sorusu. */
  cta: z.string(),
  /** "Maçın rakamları" bölümünde okunan analist yorumu (ev / deplasman). Boşsa okunmaz. */
  statComments: z.object({home: z.string().optional(), away: z.string().optional()}).optional(),
  keyStats: z.array(KeyStatSchema).min(1).max(12),
  /** Maçın adamı (tek oyuncu) */
  mvp: MvpSchema,
});

export type MatchAnalysis = z.infer<typeof MatchAnalysisSchema>;
export type LineupPlayer = z.infer<typeof LineupPlayerSchema>;
export type BenchPlayer = z.infer<typeof BenchPlayerSchema>;
export type Shot = z.infer<typeof ShotSchema>;
export type Team = z.infer<typeof TeamSchema>;
export type Side = z.infer<typeof SideSchema>;
export type KeyStat = z.infer<typeof KeyStatSchema>;
export type Performance = z.infer<typeof PerformanceSchema>;
