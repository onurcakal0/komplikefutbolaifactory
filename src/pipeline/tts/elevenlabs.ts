import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import type {TtsEngine} from './types';
import {wordsFromCharAlignment} from './words';

/**
 * ElevenLabs /with-timestamps: ses + karakter bazlı zamanlar tek istekte.
 * Gerekli env: ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID. İsteğe bağlı: ELEVENLABS_MODEL (varsayılan eleven_v3).
 */
export const elevenLabs: TtsEngine = async (text, base) => {
  const key = process.env.ELEVENLABS_API_KEY;
  const voice = process.env.ELEVENLABS_VOICE_ID;
  if (!key || !voice) throw new Error('ELEVENLABS_API_KEY ve ELEVENLABS_VOICE_ID gerekli');
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`;
  const body = {text, model_id: process.env.ELEVENLABS_MODEL ?? 'eleven_v3', language_code: 'tr'};
  // Anlatım: düşük stabilite = daha coşkulu/değişken, speed biraz hızlı = daha az durağan. .env ile ayarlanır.
  const settings = {stability: Number(process.env.ELEVENLABS_STABILITY ?? 0), style: Number(process.env.ELEVENLABS_STYLE ?? 0.6), speed: Number(process.env.ELEVENLABS_SPEED ?? 1.08), use_speaker_boost: true};
  const call = (b: object) => fetch(url, {method: 'POST', headers: {'xi-api-key': key, 'Content-Type': 'application/json'}, body: JSON.stringify(b)});
  let res = await call({...body, voice_settings: settings});
  if (res.status === 400 || res.status === 422) {
    console.warn(`[uyarı] ElevenLabs ses ayarları reddedildi (${res.status}), varsayılanla deneniyor`);
    res = await call(body);
  }
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as {
    audio_base64: string;
    alignment: {characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[]};
  };
  mkdirSync(dirname(base), {recursive: true});
  const file = `${base}.mp3`;
  writeFileSync(file, Buffer.from(json.audio_base64, 'base64'));
  const a = json.alignment;
  const words = wordsFromCharAlignment(a.characters, a.character_start_times_seconds, a.character_end_times_seconds);
  const durationSec = a.character_end_times_seconds[a.character_end_times_seconds.length - 1] ?? 0;
  return {file, durationSec, words};
};
