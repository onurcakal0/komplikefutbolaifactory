import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {parse} from 'yaml';
import {fromManual, ManualSchema} from './fromManual';

// kullanım: tsx src/pipeline/manual/cli.ts data/manual/benim-mac.yaml
const file = process.argv[2];
if (!file) throw new Error('YAML yolu ver: npm run manual -- data/manual/mac.yaml');
const parsed = ManualSchema.safeParse(parse(readFileSync(resolve(file), 'utf8')));
if (!parsed.success) {
  console.error('Dosyada düzeltilecek yerler var:');
  for (const i of parsed.error.issues) console.error(`  - ${i.path.join('.')}: ${i.message}`);
  process.exit(1);
}
const data = fromManual(parsed.data);
mkdirSync(resolve('data', 'matches'), {recursive: true});
const out = join(resolve('data', 'matches'), `${data.id}.json`);
writeFileSync(out, JSON.stringify(data, null, 2));
console.log(`Yazıldı: ${out}\nSonraki: npm run make -- ${out} --tts=elevenlabs`);
