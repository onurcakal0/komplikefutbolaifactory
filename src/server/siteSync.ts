/** Form dosyalarını ve katalogları hangieasy.com klasörüne kopyalar (tek kaynak: bu repo). */
import {copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join, resolve} from 'node:path';
import {parse} from 'yaml';
import {BET_GROUPS, BETS, GROUP_COLORS} from '../shared/bets';
import {SQUADS} from '../shared/squads';
import {TEAMS} from '../shared/teams';

const site = resolve(process.env.SITE_DIR ?? join(homedir(), 'Desktop', 'hangieasy.com'));
if (!existsSync(join(site, 'app.py'))) throw new Error(`Site klasörü bulunamadı: ${site} (SITE_DIR ile belirt)`);
const out = join(site, 'komplike');
mkdirSync(join(out, 'web'), {recursive: true});

mkdirSync(join(out, 'web', 'leagues'), {recursive: true});
for (const f of ['superlig', 'ucl', 'uel', 'uecl']) copyFileSync(join('public', 'leagues', `${f}.png`), join(out, 'web', 'leagues', `${f}.png`));
for (const f of ['form.html', 'predictions.html', 'style.css', 'ui.js']) copyFileSync(join('src', 'server', f), join(out, 'web', f));
writeFileSync(join(out, 'katalog.json'), JSON.stringify({teams: TEAMS, bets: BETS, groups: BET_GROUPS, colors: GROUP_COLORS, squads: SQUADS}));
writeFileSync(join(out, 'ornek_mac.json'), JSON.stringify(parse(readFileSync('data/manual/ornek.yaml', 'utf8'))));
copyFileSync('data/predictions/sample.json', join(out, 'ornek_tahmin.json'));
console.log(`Kopyalandı → ${out}`);
