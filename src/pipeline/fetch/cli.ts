import {mkdirSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {finishedBigFourFixtures, loadRaw} from './apiFootball';
import {toMatchAnalysis} from '../normalize/toMatchAnalysis';

try {
  process.loadEnvFile('.env');
} catch {
  /* .env yok */
}

// kullanım: tsx src/pipeline/fetch/cli.ts <fixtureId | latest> [--refresh] [--season=2026]
const arg = process.argv[2];
if (!arg) throw new Error('Maç ID ver ya da "latest" yaz.');
const flag = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const refresh = process.argv.includes('--refresh');

let id: string | number = arg;
if (arg === 'latest') {
  const season = Number(flag('season') ?? new Date().getFullYear() - (new Date().getMonth() < 6 ? 1 : 0));
  const list = await finishedBigFourFixtures(season);
  if (!list.length) throw new Error(`Sezon ${season} için bitmiş 4 büyük maçı bulunamadı.`);
  const f = list[0];
  id = f.fixture.id;
  console.log(`Son maç: ${f.teams.home.name} ${f.goals.home}-${f.goals.away} ${f.teams.away.name} (id ${id})`);
}

const raw = await loadRaw(id, refresh);
const data = toMatchAnalysis(raw);
const out = join(resolve('data', 'matches'), `${data.id}.json`);
mkdirSync(resolve('data', 'matches'), {recursive: true});
writeFileSync(out, JSON.stringify(data, null, 2));
console.log(`Yazıldı: ${out}\nSonraki: npm run make -- ${out} --tts=elevenlabs`);
