import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import type {TtsEngine} from './types';
import {proportionalWords} from './words';

/** Çevrimdışı test sesi (macOS Yelda). Kelime zamanları karakter oranıyla tahmin edilir. */
export const macSay: TtsEngine = async (rawText, base) => {
  const text = rawText.replace(/\[[a-zA-Z ]+\]\s*/g, '').trim();
  mkdirSync(dirname(base), {recursive: true});
  const aiff = `${base}.aiff`;
  const wav = `${base}.wav`;
  execFileSync('say', ['-v', 'Yelda', '-r', '185', '-o', aiff, text]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', aiff, '-ar', '44100', wav]);
  const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav]).toString();
  const durationSec = parseFloat(out);
  return {file: wav, durationSec, words: proportionalWords(text, durationSec)};
};
