/** Mac'te çalışır: hangieasy.com'u yoklar, sıradaki işi alır, videoyu üretir, sonucu siteye bildirir. */
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {stringify} from 'yaml';
import {fromManual, ManualSchema} from '../pipeline/manual/fromManual';
import {PredictionsSchema} from '../schemas/predictions';
import {BETS} from '../shared/bets';

try {
  process.loadEnvFile('.env');
} catch {
  /* .env yok */
}

const SITE = (process.env.KOMPLIKE_SITE_URL ?? '').replace(/\/$/, '');
const TOKEN = process.env.KOMPLIKE_WORKER_TOKEN ?? '';
const TTS = process.env.KOMPLIKE_TTS ?? 'elevenlabs'; // elevenlabs: gerçek ses; say: ücretsiz test sesi
const NTFY = (process.env.KOMPLIKE_NTFY_TOPIC ?? '').trim(); // iPhone bildirimi: ntfy uygulamasında bu konuya abone ol
const POLL_MS = Number(process.env.KOMPLIKE_POLL_SEC ?? 30) * 1000;
const root = resolve('.');
const ONCE = process.argv.includes('--once');
if (!SITE || TOKEN.length < 24) {
  console.error('.env içinde KOMPLIKE_SITE_URL ve KOMPLIKE_WORKER_TOKEN (en az 24 karakter) gerekli.');
  process.exit(1);
}
if (!['say', 'elevenlabs'].includes(TTS)) throw new Error('KOMPLIKE_TTS: say ya da elevenlabs');

type Kayit = {sahip: string; veri: unknown};
type Is = {tur: 'mac' | 'tahmin'; anahtar: string; kayitlar: Kayit[]};

const api = async (path: string, body?: unknown) => {
  const r = await fetch(`${SITE}/komplike/worker/${path}`, {method: 'POST', headers: {Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json'}, body: JSON.stringify(body ?? {})});
  if (!r.ok) throw new Error(`site ${path}: HTTP ${r.status}`);
  return r.json() as Promise<{is?: Is | null; geri_alinan?: number}>;
};

const run = (cmd: string, args: string[]) =>
  new Promise<string>((ok, fail) => {
    const p = spawn(cmd, args, {cwd: root, env: process.env});
    let tail = '';
    const push = (d: Buffer) => {
      tail = (tail + d.toString()).slice(-2000);
    };
    p.stdout.on('data', push);
    p.stderr.on('data', push);
    p.on('close', (c) => (c === 0 ? ok(tail) : fail(new Error(`${cmd} ${args[0]} hata kodu ${c}\n${tail.slice(-600)}`))));
  });

/** macOS bildirimi (hata ya da genel). Başarısız olursa işi etkilemez. */
const q = (t: string) => t.replace(/[\\"]/g, ' ').replace(/\s+/g, ' ').slice(0, 200);
function bildir(baslik: string, mesaj: string, ses = 'Glass') {
  if (process.platform !== 'darwin') return;
  spawn('osascript', ['-e', `display notification "${q(mesaj)}" with title "${q(baslik)}" sound name "${ses}"`], {stdio: 'ignore'}).on('error', () => {});
}

/** iPhone/Android bildirimi (ntfy.sh). Konu adı .env'de gizli tutulur; hata olursa işi etkilemez. */
function telefona(baslik: string, mesaj: string, etiket: string, oncelik = 3) {
  if (!NTFY) return;
  fetch('https://ntfy.sh', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({topic: NTFY, title: baslik, message: mesaj, tags: [etiket], priority: oncelik})})
    .then((r) => { if (!r.ok) console.error('ntfy hata:', r.status); })
    .catch((e) => console.error('ntfy gönderilemedi:', e instanceof Error ? e.message : e));
}

/** Video hazır penceresi: "Klasörde göster" Finder'ı açıp dosyayı seçer. 5 dk sonra kendiliğinden kapanır. */
function videoHazir(baslik: string, mesaj: string, dosya: string, bekleme = 300) {
  if (process.platform !== 'darwin') return;
  const yol = resolve(dosya);
  const script = `display dialog "${q(mesaj)}" with title "${q(baslik)}" buttons {"Kapat", "Klasörde göster"} default button "Klasörde göster" cancel button "Kapat" with icon note giving up after ${bekleme}`;
  let out = '';
  const p = spawn('osascript', ['-e', 'beep 1', '-e', script], {stdio: ['ignore', 'pipe', 'ignore']});
  p.stdout.on('data', (d) => (out += d));
  p.on('error', () => {});
  p.on('close', () => {
    if (out.includes('Klasörde göster')) spawn('open', ['-R', yol], {stdio: 'ignore'}).on('error', () => {});
  });
}

const ALAN: Record<string, string> = {macin_adami: 'Maçın adamı', hayal_kirikligi: 'Hayal kırıklığı', ev: 'ev sahibi', dep: 'deplasman', oyuncu: 'oyuncu', puan: 'puan', istatistik: 'istatistik',
  takim_istatistikleri: 'Takım istatistikleri', oyuncu_istatistikleri: 'Oyuncu istatistikleri', ev_takim: 'Ev sahibi kadro', dep_takim: 'Deplasman kadro', hucum: 'Hücum', kadro: 'kadro', dizilis: 'diziliş'};
const anlasilir = (m: string) => (/expected number, received (undefined|nan)/i.test(m) ? 'boş ya da seçilmemiş' : /Too small: expected array to have >=(\d+)/i.test(m) ? `en az ${/>=(\d+)/.exec(m)![1]} satır gerekli` : m);
const issues = (e: {issues: {path: PropertyKey[]; message: string}[]}) =>
  e.issues.map((i) => `${i.path.map((p) => ALAN[String(p)] ?? (typeof p === 'number' ? `#${p + 1}` : String(p))).join(' › ')}: ${anlasilir(i.message)}`).join('\n');

/** Ortak: kaydedilmiş veri dosyası → script/TTS → Remotion render. */
async function render(dataFile: string, id: string, comp: 'LineupShots' | 'Predictions') {
  await run('npx', ['tsx', 'src/pipeline/run.ts', dataFile, `--tts=${TTS}`]);
  mkdirSync(join(root, 'out'), {recursive: true});
  await run('npx', ['remotion', 'render', 'src/video/index.ts', comp, `out/${id}.mp4`, `--props=data/build/${id}/props.json`, '--concurrency=8']);
  // kapak fotoğrafı: hata videoyu etkilemesin
  try {
    await run('npx', ['remotion', 'still', 'src/video/index.ts', comp === 'LineupShots' ? 'CoverMatch' : 'CoverPredictions', `out/${id}-kapak.png`, `--props=data/build/${id}/props.json`]);
  } catch (e) {
    console.error('kapak üretilemedi:', e instanceof Error ? e.message : e);
  }
  return `out/${id}.mp4`;
}

async function macIsi(is: Is) {
  const parsed = ManualSchema.safeParse(is.kayitlar[0].veri);
  if (!parsed.success) throw new Error(issues(parsed.error));
  const data = fromManual(parsed.data); // hata atarsa mesaj editöre gider
  mkdirSync(join(root, 'data', 'manual'), {recursive: true});
  mkdirSync(join(root, 'data', 'matches'), {recursive: true});
  writeFileSync(join(root, 'data', 'manual', `${data.id}.yaml`), stringify(parsed.data));
  writeFileSync(join(root, 'data', 'matches', `${data.id}.json`), JSON.stringify(data, null, 2));
  return render(`data/matches/${data.id}.json`, data.id, 'LineupShots');
}

/** 4 editörün kuponunu tek haftalık videoya birleştirir; tahminci kimlikleri editör adıyla öneklenir. */
export function birlestir(is: Is) {
  const base = is.kayitlar[0].veri as Record<string, unknown>;
  const predictors: unknown[] = [];
  const picks: unknown[] = [];
  for (const k of is.kayitlar) {
    const v = k.veri as {predictors?: {id: string}[]; picks?: {predictorId: string}[]};
    for (const p of v.predictors ?? []) predictors.push({...p, id: `${k.sahip}-${p.id}`});
    for (const p of v.picks ?? []) picks.push({...p, predictorId: `${k.sahip}-${p.predictorId}`});
  }
  return {...base, id: is.anahtar, predictors, picks};
}

async function tahminIsi(is: Is) {
  const parsed = PredictionsSchema.safeParse(birlestir(is));
  if (!parsed.success) throw new Error(issues(parsed.error));
  const known = new Set(BETS.map((b) => b.key));
  const bad = parsed.data.picks.flatMap((p) => p.badges).find((b) => !known.has(b.type));
  if (bad) throw new Error(`Bilinmeyen tahmin türü: ${bad.type}`);
  mkdirSync(join(root, 'data', 'predictions'), {recursive: true});
  const f = `data/predictions/${parsed.data.id}.json`;
  writeFileSync(join(root, f), JSON.stringify(parsed.data, null, 2));
  return render(f, parsed.data.id, 'Predictions');
}

async function once(): Promise<boolean> {
  const {is} = await api('al');
  if (!is) return false;
  console.log(`[iş] ${is.tur} ${is.anahtar} (${is.kayitlar.length} kayıt, ses: ${TTS})`);
  try {
    const cikti = is.tur === 'mac' ? await macIsi(is) : await tahminIsi(is);
    console.log(`[hazır] ${cikti}`);
    const kim = [...new Set(is.kayitlar.map((k) => k.sahip))].join(', ');
    const dosyaAdi = cikti.split('/').pop();
    videoHazir('Komplike Futbol · Video hazır ✔', `${kim} adlı kullanıcı şu videoyu hazırladı: ${dosyaAdi}`, cikti);
    telefona('Video hazır', `${kim} adlı kullanıcı şu videoyu hazırladı: ${dosyaAdi}`, 'white_check_mark');
    await api('bitir', {tur: is.tur, anahtar: is.anahtar, durum: 'hazir', cikti});
  } catch (e) {
    const mesaj = e instanceof Error ? e.message : String(e);
    console.error(`[hata] ${is.anahtar}: ${mesaj}`);
    bildir('Komplike Futbol · Video hatası ✖', `${is.anahtar}: ${mesaj}`, 'Basso');
    telefona('Video hatası', `${is.anahtar}: ${mesaj.slice(0, 300)}`, 'x', 4);
    await api('bitir', {tur: is.tur, anahtar: is.anahtar, durum: 'hata', mesaj});
  }
  return true;
}

/** Tek örnek: ikinci worker açılırsa kendini kapatır (iki worker aynı işi kapıp farklı ayarla üretiyordu). */
function kilitle() {
  const f = join(root, 'data', 'worker.lock');
  mkdirSync(join(root, 'data'), {recursive: true});
  if (existsSync(f)) {
    const pid = Number(readFileSync(f, 'utf8'));
    let canli = false;
    try {
      process.kill(pid, 0);
      canli = pid !== process.pid;
    } catch {
      /* süreç yok: kilit eski */
    }
    if (canli) {
      console.error(`Zaten bir worker açık (süreç ${pid}). Önce onu Ctrl+C ile kapat, sonra yeniden aç.`);
      process.exit(1);
    }
  }
  writeFileSync(f, String(process.pid));
  const birak = () => rmSync(f, {force: true});
  process.on('exit', birak);
  for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => process.exit(0));
}

if (process.argv[1]?.endsWith('worker.ts')) {
  if (!ONCE) kilitle();
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  (async () => {
    console.log(`Worker açık → ${SITE} (her ${POLL_MS / 1000} sn, ses: ${TTS}). Durdurmak: Ctrl+C`);
    try {
      const r = (await api('sifirla', {hata: process.argv.includes('--hatalilari-tekrar')})) as {geri_alinan?: number};
      if (r.geri_alinan) console.log(`[başlangıç] yarım kalan/hatalı ${r.geri_alinan} iş sıraya geri alındı`);
    } catch (e) {
      console.error('[başlangıç]', e instanceof Error ? e.message : e);
    }
    for (;;) {
      try {
        if (await once()) continue; // sırada iş varsa hemen sıradakine geç
      } catch (e) {
        console.error('[yoklama]', e instanceof Error ? e.message : e); // site/ağ hatası: bir sonraki turda tekrar
      }
      if (ONCE) break;
      await sleep(POLL_MS);
    }
  })();
}
