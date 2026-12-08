import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Raw = {fixture: any; lineups: any[]; players: any[]; statistics: any[]; events: any[]};

const BASE = 'https://v3.football.api-sports.io';
export const SUPER_LIG = 203;
/** API-Football takım ID'leri */
export const BIG4 = {Galatasaray: 645, Fenerbahce: 611, Besiktas: 549, Trabzonspor: 998} as const;
/** `latest` komutunun baktığı takımlar; başka takım için maç ID'sini doğrudan ver. */

async function call(path: string, params: Record<string, string | number>): Promise<any[]> {
  const key = process.env.API_FOOTBALL_KEY;
  if (!key) throw new Error('API_FOOTBALL_KEY gerekli (.env). Önbellekte veri yoksa istek atılamaz.');
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url, {headers: {'x-apisports-key': key}});
  if (!res.ok) throw new Error(`API-Football ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as {response: any[]; errors?: unknown};
  const errs = json.errors && (Array.isArray(json.errors) ? json.errors.length : Object.keys(json.errors).length);
  if (errs) throw new Error(`API-Football hata: ${JSON.stringify(json.errors)}`);
  return json.response;
}

const dir = (id: number | string) => resolve('data', 'raw', String(id));

/** Maçın 5 uç noktasını çeker; data/raw/<id>/ altına önbellekler (günlük kota için: maç başı 5 istek). */
export async function loadRaw(id: number | string, refresh = false): Promise<Raw> {
  const d = dir(id);
  const files = ['fixture', 'lineups', 'players', 'statistics', 'events'] as const;
  if (!refresh && files.every((f) => existsSync(join(d, `${f}.json`)))) {
    console.log(`önbellekten okunuyor: ${d}`);
    return Object.fromEntries(files.map((f) => [f, JSON.parse(readFileSync(join(d, `${f}.json`), 'utf8'))])) as Raw;
  }
  const q = {fixture: id};
  const [fixture, lineups, players, statistics, events] = await Promise.all([
    call('/fixtures', {id}),
    call('/fixtures/lineups', q),
    call('/fixtures/players', q),
    call('/fixtures/statistics', q),
    call('/fixtures/events', q),
  ]);
  const raw: Raw = {fixture: fixture[0], lineups, players, statistics, events};
  if (!raw.fixture) throw new Error(`Maç bulunamadı: ${id}`);
  mkdirSync(d, {recursive: true});
  for (const f of files) writeFileSync(join(d, `${f}.json`), JSON.stringify(raw[f], null, 2));
  return raw;
}

/** Süper Lig'de bitmiş, 4 büyükten birinin oynadığı son maçlar (yeniden eskiye). */
export async function finishedBigFourFixtures(season: number): Promise<any[]> {
  const all = await call('/fixtures', {league: SUPER_LIG, season, status: 'FT'});
  const ids = new Set<number>(Object.values(BIG4));
  return all
    .filter((f) => ids.has(f.teams.home.id) || ids.has(f.teams.away.id))
    .sort((a, b) => b.fixture.timestamp - a.fixture.timestamp);
}
