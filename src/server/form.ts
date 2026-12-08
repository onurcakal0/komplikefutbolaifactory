import {spawn} from 'node:child_process';
import {createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {createServer, type IncomingMessage, type ServerResponse} from 'node:http';
import {randomBytes, timingSafeEqual} from 'node:crypto';
import {join, resolve} from 'node:path';
import {parse, stringify} from 'yaml';
import {fromManual, ManualSchema} from '../pipeline/manual/fromManual';
import {PredictionsSchema} from '../schemas/predictions';
import {BET_GROUPS, BETS, GROUP_COLORS} from '../shared/bets';
import {SQUADS} from '../shared/squads';
import {findTeam, TEAMS} from '../shared/teams';

try {
  process.loadEnvFile('.env');
} catch {
  /* .env yok */
}

const PORT = Number(process.env.FORM_PORT ?? 4173);
const root = resolve('.');
const html = () => readFileSync(join(root, 'src', 'server', 'form.html'), 'utf8');

type Job = {status: 'running' | 'done' | 'error'; log: string[]; output?: string};
const jobs = new Map<string, Job>();

const json = (res: ServerResponse, code: number, body: unknown) => {
  res.writeHead(code, {'Content-Type': 'application/json; charset=utf-8'});
  res.end(JSON.stringify(body));
};
const readBody = (req: IncomingMessage) =>
  new Promise<string>((ok, fail) => {
    let b = '';
    req.on('data', (c) => {
      b += c;
      if (b.length > 1e6) fail(new Error('çok büyük'));
    });
    req.on('end', () => ok(b));
  });

function run(job: Job, cmd: string, args: string[]) {
  return new Promise<void>((ok, fail) => {
    const p = spawn(cmd, args, {cwd: root, env: process.env});
    const push = (d: Buffer) => d.toString().replace(/\u001b\[[0-9;]*m/g, '').split(/\r|\n/).filter(Boolean).forEach((l) => job.log.push(l));
    p.stdout.on('data', push);
    p.stderr.on('data', push);
    p.on('close', (c) => (c === 0 ? ok() : fail(new Error(`${cmd} ${args[0]} hata kodu ${c}`))));
  });
}


// ---- kullanıcılar: data/users.json (yoksa ilk açılışta rastgele kodlarla oluşur)
type User = {name: string; key: string; role: 'admin' | 'editor'; takim?: string};
const usersFile = join(root, 'data', 'users.json');
function loadUsers(): User[] {
  if (!existsSync(usersFile)) {
    const mk = (name: string, role: User['role'], takim?: string): User => ({name, role, takim, key: randomBytes(9).toString('base64url')});
    const list = [mk('Yönetici', 'admin'), mk('GS editörü', 'editor', 'Galatasaray'), mk('FB editörü', 'editor', 'Fenerbahçe'), mk('BJK editörü', 'editor', 'Beşiktaş'), mk('TS editörü', 'editor', 'Trabzonspor')];
    mkdirSync(join(root, 'data'), {recursive: true});
    writeFileSync(usersFile, JSON.stringify(list, null, 2));
    console.log('data/users.json oluşturuldu. Kodları oradan al, isimleri düzenle.');
  }
  return JSON.parse(readFileSync(usersFile, 'utf8')) as User[];
}
const users = loadUsers();
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const cookieKey = (req: IncomingMessage) => /(?:^|;\s*)kf_key=([^;]+)/.exec(req.headers.cookie ?? '')?.[1];
const userOf = (req: IncomingMessage): User | undefined => {
  const k = cookieKey(req) ? decodeURIComponent(cookieKey(req)!) : undefined;
  return k ? users.find((u) => same(u.key, k)) : undefined;
};
// kayıt sahipliği: aynı dosyayı başka editör ezemez
const ownersFile = join(root, 'data', 'owners.json');
const owners: Record<string, string> = existsSync(ownersFile) ? JSON.parse(readFileSync(ownersFile, 'utf8')) : {};
const claim = (file: string, u: User): boolean => {
  if (u.role === 'admin') return true;
  if (owners[file] && owners[file] !== u.name) return false;
  owners[file] = u.name;
  writeFileSync(ownersFile, JSON.stringify(owners, null, 2));
  return true;
};
const loginPage = (err = '') => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Giriş</title>
<body style="font-family:system-ui;background:#0a0e14;color:#f5f7fa;display:grid;place-items:center;height:100vh;margin:0"><form method="post" action="/login" style="display:grid;gap:12px;width:280px">
<h2 style="margin:0">Komplike Futbol</h2><input name="key" type="password" placeholder="Giriş kodun" autofocus style="padding:12px;font-size:16px;border-radius:8px;border:1px solid #333;background:#151a22;color:#fff">
<button style="padding:12px;font-size:16px;border:0;border-radius:8px;background:#00f5a0;font-weight:700">Gir</button><div style="color:#ff6b81">${err}</div></form>`;

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  try {
    if (req.method === 'POST' && url.pathname === '/login') {
      const key = new URLSearchParams(await readBody(req)).get('key') ?? '';
      const u = users.find((x) => same(x.key, key));
      if (!u) {
        res.writeHead(401, {'Content-Type': 'text/html; charset=utf-8'});
        return res.end(loginPage('Kod yanlış'));
      }
      res.writeHead(302, {'Set-Cookie': `kf_key=${encodeURIComponent(key)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000`, Location: '/'});
      return res.end();
    }
    const me = userOf(req);
    if (!me) {
      if (req.method === 'GET' && !url.pathname.startsWith('/api/')) {
        res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'});
        return res.end(loginPage());
      }
      return json(res, 401, {errors: ['giriş gerekli']});
    }
    const admin = me.role === 'admin';
    if (req.method === 'GET' && url.pathname === '/api/me') return json(res, 200, {name: me.name, role: me.role, takim: me.takim ?? null});
    if (!admin && (url.pathname === '/api/make' || url.pathname.startsWith('/api/job/') || url.pathname.startsWith('/out/'))) return json(res, 403, {errors: ['Video üretimi sadece yöneticide']});
    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'});
      return res.end(html());
    }
    if (req.method === 'GET' && url.pathname === '/style.css') {
      res.writeHead(200, {'Content-Type': 'text/css; charset=utf-8'});
      return res.end(readFileSync(join(root, 'src', 'server', 'style.css'), 'utf8'));
    }
    if (req.method === 'GET' && /^\/leagues\/(superlig|ucl|uel|uecl)\.png$/.test(url.pathname)) {
      res.writeHead(200, {'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400'});
      return res.end(readFileSync(join(root, 'public', url.pathname)));
    }
    if (req.method === 'GET' && url.pathname === '/ui.js') {
      res.writeHead(200, {'Content-Type': 'text/javascript; charset=utf-8'});
      return res.end(readFileSync(join(root, 'src', 'server', 'ui.js'), 'utf8'));
    }
    if (req.method === 'GET' && url.pathname === '/api/bets') return json(res, 200, {bets: BETS, groups: BET_GROUPS, colors: GROUP_COLORS});
    if (req.method === 'GET' && url.pathname === '/api/squads') return json(res, 200, SQUADS);
    if (req.method === 'GET' && url.pathname === '/api/teams') return json(res, 200, TEAMS.map((t) => ({name: t.name, short: t.short})));
    if (req.method === 'GET' && url.pathname === '/tahmin') {
      res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'});
      return res.end(readFileSync(join(root, 'src', 'server', 'predictions.html'), 'utf8'));
    }
    if (req.method === 'GET' && url.pathname === '/api/pred/sample') {
      return json(res, 200, JSON.parse(readFileSync(join(root, 'data', 'predictions', 'sample.json'), 'utf8')));
    }
    if (req.method === 'POST' && url.pathname === '/api/pred/save') {
      const parsed = PredictionsSchema.safeParse(JSON.parse(await readBody(req)));
      if (!parsed.success) return json(res, 422, {errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`)});
      const d = parsed.data;
      const knownBets = new Set(BETS.map((b) => b.key));
      const badBet = d.picks.flatMap((p) => p.badges).find((b) => !knownBets.has(b.type));
      if (badBet) return json(res, 422, {errors: [`Bilinmeyen tahmin türü: ${badBet.type}`]});
      const known = new Set(d.predictors.map((p) => p.id));
      const bad = d.picks.filter((p) => !known.has(p.predictorId));
      if (bad.length) return json(res, 422, {errors: ['Her tahmin için tahminci seç (isim eksik ya da silinmiş).']});
      if (!claim(`pred:${d.id}`, me)) return json(res, 403, {errors: ['Bu haftalık tahmin kaydı başka bir editöre ait. Kimliği değiştir.']});
      mkdirSync(join(root, 'data', 'predictions'), {recursive: true});
      writeFileSync(join(root, 'data', 'predictions', `${d.id}.json`), JSON.stringify(d, null, 2));
      return json(res, 200, {id: d.id, json: `data/predictions/${d.id}.json`});
    }
    if (req.method === 'GET' && url.pathname === '/api/sample') {
      return json(res, 200, parse(readFileSync(join(root, 'data', 'manual', 'ornek.yaml'), 'utf8')));
    }
    if (req.method === 'POST' && url.pathname === '/api/save') {
      const parsed = ManualSchema.safeParse(JSON.parse(await readBody(req)));
      if (!parsed.success) return json(res, 422, {errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`)});
      let data;
      try {
        data = fromManual(parsed.data);
      } catch (e) {
        return json(res, 422, {errors: [e instanceof Error ? e.message : String(e)]});
      }
      if (me.takim) {
        const mine = findTeam(me.takim).short;
        const teams = [parsed.data.mac.ev, parsed.data.mac.deplasman].map((n) => findTeam(n).short);
        if (!teams.includes(mine)) return json(res, 403, {errors: [`Sadece ${me.takim} maçlarını kaydedebilirsin.`]});
      }
      if (!claim(`match:${data.id}`, me)) return json(res, 403, {errors: ['Bu kayıt başka bir editöre ait. Maç kimliğini (tarih/takım) değiştir.']});
      mkdirSync(join(root, 'data', 'manual'), {recursive: true});
      mkdirSync(join(root, 'data', 'matches'), {recursive: true});
      writeFileSync(join(root, 'data', 'manual', `${data.id}.yaml`), stringify(parsed.data));
      writeFileSync(join(root, 'data', 'matches', `${data.id}.json`), JSON.stringify(data, null, 2));
      return json(res, 200, {id: data.id, json: `data/matches/${data.id}.json`, yaml: `data/manual/${data.id}.yaml`});
    }
    if (req.method === 'POST' && url.pathname === '/api/make') {
      const {id, tts, kind} = JSON.parse(await readBody(req)) as {id: string; tts: string; kind?: string};
      const pred = kind === 'pred';
      const dataFile = pred ? `data/predictions/${id}.json` : `data/matches/${id}.json`;
      if (!/^[a-z0-9-]+$/.test(id) || !['say', 'elevenlabs'].includes(tts)) return json(res, 400, {errors: ['geçersiz istek']});
      if (!existsSync(join(root, dataFile))) return json(res, 404, {errors: ['önce kaydet']});
      const jobId = `${id}-${Date.now()}`;
      const job: Job = {status: 'running', log: []};
      jobs.set(jobId, job);
      (async () => {
        try {
          await run(job, 'npx', ['tsx', 'src/pipeline/run.ts', dataFile, `--tts=${tts}`]);
          mkdirSync(join(root, 'out'), {recursive: true});
          await run(job, 'npx', ['remotion', 'render', 'src/video/index.ts', pred ? 'Predictions' : 'LineupShots', `out/${id}.mp4`, `--props=data/build/${id}/props.json`, '--concurrency=8']);
          job.output = `/out/${id}.mp4`;
          job.status = 'done';
        } catch (e) {
          job.log.push(String(e));
          job.status = 'error';
        }
      })();
      return json(res, 200, {jobId});
    }
    if (req.method === 'GET' && url.pathname.startsWith('/api/job/')) {
      const job = jobs.get(decodeURIComponent(url.pathname.slice(9)));
      return job ? json(res, 200, {...job, log: job.log.slice(-12)}) : json(res, 404, {errors: ['iş bulunamadı']});
    }
    if (req.method === 'GET' && /^\/out\/[a-z0-9-]+\.mp4$/.test(url.pathname)) {
      const f = join(root, url.pathname);
      if (!existsSync(f)) return json(res, 404, {errors: ['yok']});
      const size = statSync(f).size;
      const range = req.headers.range?.match(/bytes=(\d+)-(\d*)/);
      if (range) {
        const s = Number(range[1]);
        const e = range[2] ? Number(range[2]) : size - 1;
        res.writeHead(206, {'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${s}-${e}/${size}`, 'Content-Length': e - s + 1});
        return createReadStream(f, {start: s, end: e}).pipe(res);
      }
      res.writeHead(200, {'Content-Type': 'video/mp4', 'Content-Length': size, 'Accept-Ranges': 'bytes'});
      return createReadStream(f).pipe(res);
    }
    json(res, 404, {errors: ['bulunamadı']});
  } catch (e) {
    json(res, 500, {errors: [e instanceof Error ? e.message : String(e)]});
  }
});

// yalnızca bu bilgisayardan erişilir
server.listen(PORT, '127.0.0.1', () => console.log(`Form hazır: http://localhost:${PORT}`));
