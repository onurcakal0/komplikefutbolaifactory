import {z} from 'zod';

/** Katalogdaki anahtar (src/shared/bets.ts) ya da CUSTOM. */
export const BadgeTypeSchema = z.string().min(1);

export const PredictorSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** public/ altına göre yol; yoksa baş harf rozeti çizilir. */
  avatar: z.string().optional(),
  color: z.string().default('#00F5A0'),
  /** Geçmiş isabet, örn "7/10". */
  record: z.string().optional(),
});

export const PickSchema = z.object({
  predictorId: z.string(),
  match: z.object({
    home: z.string().min(1, 'ev sahibi boş olamaz'),
    away: z.string().min(1, 'deplasman boş olamaz'),
    kickoff: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'maç zamanı geçersiz').describe('ISO 8601, örn 2026-12-12T20:00:00+03:00').optional(),
  }),
  /** Bu maçtaki tahminin oranı (kuponda gösterilir, toplam oran bunların çarpımı). */
  odds: z.number({message: 'oran boş ya da geçersiz'}).min(1.01, 'oran 1,01 ya da daha büyük olmalı').max(1000),
  badges: z.array(z.object({type: BadgeTypeSchema, label: z.string().min(1)})).min(1).max(6),
  reason: z.string().max(140).default(''),
});

export const PredictionsSchema = z.object({
  type: z.literal('predictions'),
  id: z.string().regex(/^[a-z0-9-]+$/, 'ASCII, küçük harf, tire'),
  week: z.number().int(),
  title: z.string(),
  predictors: z.array(PredictorSchema).min(1).max(5),
  picks: z.array(PickSchema).min(1),
  disclaimer: z.string(),
  cta: z.string(),
});

export type Predictions = z.infer<typeof PredictionsSchema>;
export type Pick = z.infer<typeof PickSchema>;
export type Predictor = z.infer<typeof PredictorSchema>;
export type BadgeType = z.infer<typeof BadgeTypeSchema>;
