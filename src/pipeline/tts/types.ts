import type {Word} from '../../schemas/timeline';

export type TtsResult = {
  /** Diske yazılan ses dosyası (mutlak yol) */
  file: string;
  durationSec: number;
  words: Word[];
};

export type TtsEngine = (text: string, outFileNoExt: string) => Promise<TtsResult>;
