import {z} from 'zod';

export const WordSchema = z.object({w: z.string(), start: z.number(), end: z.number()});

export const SceneTimingSchema = z.object({
  id: z.string(),
  frames: z.number().int().positive(),
  /** public/ altına göre ses yolu, örn "audio/ornek/hook.wav" */
  audio: z.string().optional(),
  /** Sahne sesine göre saniye cinsinden kelime zamanları. */
  words: z.array(WordSchema).default([]),
});

export const TimelineSchema = z.object({
  fps: z.number().default(60),
  scenes: z.array(SceneTimingSchema),
});

export type Word = z.infer<typeof WordSchema>;
export type SceneTiming = z.infer<typeof SceneTimingSchema>;
export type Timeline = z.infer<typeof TimelineSchema>;
