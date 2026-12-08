import {copyFileSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {basename, join, resolve} from 'node:path';
import {MatchAnalysisSchema, type MatchAnalysis, type Side} from '../schemas/match';
import {rakamMinFrames} from '../video/lib/players';
import {PredictionsSchema} from '../schemas/predictions';
import {remapWords, spokenWithMap} from './script/numbers';
import {predictionsScript} from './script/predictionsTemplate';
import {templateScript} from './script/template';
import {elevenLabs} from './tts/elevenlabs';
import {macSay} from './tts/macsay';
import type {TtsResult} from './tts/types';
import {buildTimeline} from './timeline/buildTimeline';

try {
  process.loadEnvFile('.env');
} catch {
  /* .env yok: ortam değişkenleri kullanılır */
}

// kullanım: npx tsx src/pipeline/run.ts data/matches/sample.json [--tts=elevenlabs|say]
const input = process.argv[2];
if (!input) throw new Error('JSON yolu ver: run.ts data/matches/x.json');
const engineName = (process.argv.find((a) => a.startsWith('--tts=')) ?? '--tts=elevenlabs').slice(6);
const engine = engineName === 'elevenlabs' ? elevenLabs : macSay;

const raw = JSON.parse(readFileSync(resolve(input), 'utf8'));
const isPred = raw.type === 'predictions';
const composition = isPred ? 'Predictions' : 'LineupShots';
const data = isPred ? PredictionsSchema.parse(raw) : MatchAnalysisSchema.parse(raw);
const rawScript = isPred ? predictionsScript(PredictionsSchema.parse(raw)) : templateScript(MatchAnalysisSchema.parse(raw));
const script = rawScript.map((s) => ({id: s.id, text: s.text, map: spokenWithMap(s.text)}));
const root = resolve('.');
const work = join(root, 'data', 'build', data.id);
const pub = join(root, 'public', 'audio', data.id);
mkdirSync(work, {recursive: true});
mkdirSync(pub, {recursive: true});

const items: {id: string; tts: TtsResult; audioRel: string; min?: number}[] = [];
const minOf = (id: string) => (!isPred && id.startsWith('rakam-') ? rakamMinFrames(data as MatchAnalysis, id.slice(6) as Side) : undefined);
for (const s of script) {
  if (!s.text.trim()) {
    console.log(`TTS atlandı (sessiz sahne) ${s.id}`);
    items.push({id: s.id, tts: {file: '', durationSec: 0, words: []}, audioRel: '', min: minOf(s.id)});
    continue;
  }
  console.log(`TTS [${engineName}] ${s.id}: ${s.map.spoken}`);
  const tts = await engine(s.map.spoken, join(work, s.id));
  tts.words = remapWords(tts.words, s.map);
  const name = basename(tts.file);
  copyFileSync(tts.file, join(pub, name));
  items.push({id: s.id, tts, audioRel: `audio/${data.id}/${name}`, min: minOf(s.id)});
}

const timeline = buildTimeline(60, items);
writeFileSync(join(work, 'script.json'), JSON.stringify(script.map(({id, text, map}) => ({id, text, spoken: map.spoken})), null, 2));
const propsFile = join(work, 'props.json');
writeFileSync(propsFile, JSON.stringify({data, timeline}));
const total = timeline.scenes.reduce((a, s) => a + s.frames, 0);
console.log(`\nHazır: ${propsFile}\nSüre: ${(total / 60).toFixed(1)} sn (${total} kare)`);
console.log(`Render: npx remotion render src/video/index.ts ${composition} out/${data.id}.mp4 --props=${propsFile}`);
