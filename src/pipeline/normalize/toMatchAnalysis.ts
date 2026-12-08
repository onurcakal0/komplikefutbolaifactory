import {MatchAnalysisSchema, type LineupPlayer, type MatchAnalysis, type Shot, type Side} from '../../schemas/match';
import {findTeam} from '../../shared/teams';
import type {Raw} from '../fetch/apiFootball';

/* eslint-disable @typescript-eslint/no-explicit-any */
const POS = {G: 'GK', D: 'DF', M: 'MF', F: 'FW'} as const;
/** "M. Icardi" → "Icardi" (baş harf öneki TTS ve ekran için gürültü). */
const cleanName = (n: string) => n.replace(/^(\p{Lu}\.\s*)+/u, '').trim();
const num = (v: unknown) => (v === null || v === undefined || v === '' ? 0 : Number(v));
const line = (label: string, value: string) => ({label, value});

export function toMatchAnalysis(raw: Raw): MatchAnalysis {
  const fx = raw.fixture;
  const sides: Side[] = ['home', 'away'];
  const teamId = (s: Side): number => fx.teams[s].id;

  // oyuncu istatistikleri: takım+id → satır (id'ler takımlar arası çakışmaz ama yine de ayrı tut)
  const stat = new Map<string, any>();
  for (const t of raw.players) for (const p of t.players) stat.set(`${t.team.id}:${p.player.id}`, p.statistics?.[0] ?? {});
  const st = (s: Side, id: number) => stat.get(`${teamId(s)}:${id}`) ?? {};
  const duels = (s: Side, id: number) => ({total: num(st(s, id).duels?.total), won: num(st(s, id).duels?.won)});
  const lost = (s: Side, id: number) => duels(s, id).total - duels(s, id).won;

  const lineups = {} as Record<Side, {formation: string; players: LineupPlayer[]}>;
  for (const s of sides) {
    const lu = raw.lineups.find((l) => l.team.id === teamId(s));
    if (!lu) throw new Error(`${fx.teams[s].name}: kadro verisi yok (maç henüz başlamamış olabilir).`);
    lineups[s] = {
      formation: lu.formation,
      players: lu.startXI.map(({player: p}: any) => ({
        id: p.id as number,
        name: cleanName(p.name),
        number: p.number as number,
        pos: POS[p.pos as keyof typeof POS] ?? 'MF',
        grid: p.grid as string,
        rating: st(s, p.id).games?.rating ? Number(st(s, p.id).games.rating) : undefined,
      })),
    };
  }
  const nameOf = (s: Side, id: number) => lineups[s].players.find((p) => p.id === id)?.name ?? 'oyuncu';

  // --- maçın adamı / hayal kırıklığı: her takımın ilk 11'i içinden
  const bestOf = {} as Record<Side, LineupPlayer>;
  const worstOf = {} as Record<Side, LineupPlayer>;
  for (const s of sides) {
    const rated = lineups[s].players.filter((p) => p.rating !== undefined);
    if (rated.length < 2) throw new Error(`${fx.teams[s].name}: oyuncu puanı bulunamadı (API-Football bu maç için rating vermemiş).`);
    bestOf[s] = rated.reduce((a, b) => (b.rating! > a.rating! ? b : a));
    worstOf[s] = rated.reduce((a, b) => (b.rating! < a.rating! ? b : a));
  }

  const mvpStats = (s: Side, id: number) => {
    const x = st(s, id);
    const d = duels(s, id);
    return [
      num(x.goals?.total) > 0 && line('Gol', String(num(x.goals.total))),
      num(x.goals?.assists) > 0 && line('Asist', String(num(x.goals.assists))),
      num(x.shots?.total) > 0 && line('Şut', String(num(x.shots.total))),
      num(x.passes?.key) > 0 && line('Kilit pas', String(num(x.passes.key))),
      d.total > 0 && line('İkili mücadele', `${d.won}/${d.total}`),
      num(x.passes?.accuracy) > 0 && line('Pas isabeti', `%${num(x.passes.accuracy)}`),
    ].filter(Boolean).slice(0, 3) as {label: string; value: string}[];
  };
  const flopStats = (s: Side, id: number) => {
    const x = st(s, id);
    const d = duels(s, id);
    return [
      d.total - d.won > 0 && line('Kaybedilen ikili', String(d.total - d.won)),
      d.total > 0 && line('İkili mücadele', `${d.won}/${d.total}`),
      num(x.passes?.accuracy) > 0 && line('Pas isabeti', `%${num(x.passes.accuracy)}`),
      num(x.dribbles?.past) > 0 && line('Geçilen', String(num(x.dribbles.past))),
      num(x.fouls?.committed) > 0 && line('Faul', String(num(x.fouls.committed))),
      num(x.cards?.yellow) > 0 && line('Sarı kart', String(num(x.cards.yellow))),
    ].filter(Boolean).slice(0, 3) as {label: string; value: string}[];
  };
  const pad = (list: {label: string; value: string}[], rating: number) => {
    const out = [...list];
    if (out.length < 2) out.push(line('Puan', rating.toFixed(1).replace('.', ',')));
    if (out.length < 2) out.push(line('Süre', 'tam maç'));
    return out;
  };

  // --- hücum: her takımda gol+şut katkısı en yüksek oyuncu
  const attack = {} as Record<Side, {topPlayerId: number; shots: Shot[]}>;
  for (const s of sides) {
    const impact = (id: number) => num(st(s, id).shots?.total) + 3 * num(st(s, id).goals?.total);
    const top = lineups[s].players.reduce((a, b) => (impact(b.id) > impact(a.id) ? b : a));
    const ts = st(s, top.id);
    const goalMinutes: number[] = raw.events
      .filter((e) => e.type === 'Goal' && e.team?.id === teamId(s) && e.player?.id === top.id && e.detail !== 'Own Goal' && e.detail !== 'Missed Penalty')
      .map((e) => e.time.elapsed as number);
    const total = num(ts.shots?.total);
    const onT = num(ts.shots?.on);
    const goals = Math.min(goalMinutes.length, onT);
    // API şut koordinatı/dakikası vermez: sadece sayılar ve gol dakikaları kesin.
    attack[s] = {
      topPlayerId: top.id,
      shots: [
        ...Array.from({length: Math.max(0, total - onT)}, (): Shot => ({playerId: top.id, outcome: 'miss'})),
        ...Array.from({length: Math.max(0, onT - goals)}, (): Shot => ({playerId: top.id, outcome: 'saved'})),
        ...goalMinutes.slice(0, goals).map((m): Shot => ({playerId: top.id, outcome: 'goal', minute: m})),
      ].slice(-8),
    };
  }

  // --- takım istatistikleri (iki takımda da değer olanlar, en fazla 6)
  const tv = (s: Side, type: string) => {
    const v = raw.statistics.find((x) => x.team.id === teamId(s))?.statistics?.find((x: any) => x.type === type)?.value;
    return v === null || v === undefined ? undefined : parseFloat(String(v));
  };
  const keyStats: MatchAnalysis['keyStats'] = [];
  const vs = (label: string, type: string, decimals = 0) => {
    const h = tv('home', type);
    const a = tv('away', type);
    if (h !== undefined && a !== undefined && keyStats.length < 6) keyStats.push({kind: 'versus', label, home: h, away: a, decimals});
  };
  vs('xG', 'expected_goals', 2);
  vs('İsabetli şut', 'Shots on Goal');
  vs('Toplam şut', 'Total Shots');
  vs('Topla oynama %', 'Ball Possession');
  vs('Pas sayısı', 'Total passes');
  vs('Korner', 'Corner Kicks');
  vs('Faul', 'Fouls');

  // --- oyuncu istatistikleri: her takımda 3 tane (en çok kaybedilen ikili, kilit pas, en çok pas)
  const avg = (s: Side, f: (id: number) => number) => Math.round(lineups[s].players.reduce((a, p) => a + f(p.id), 0) / 11);
  for (const s of sides) {
    const pick = (f: (id: number) => number) => lineups[s].players.reduce((a, b) => (f(b.id) > f(a.id) ? b : a));
    const defs: {label: string; f: (id: number) => number; tone: 'good' | 'bad'}[] = [
      {label: 'En çok kaybedilen ikili', f: (id) => lost(s, id), tone: 'bad'},
      {label: 'En çok pas', f: (id) => num(st(s, id).passes?.total), tone: 'good'},
      {label: 'Kilit pas', f: (id) => num(st(s, id).passes?.key), tone: 'good'},
    ];
    for (const d of defs) {
      const p = pick(d.f);
      if (d.f(p.id) > 0 && keyStats.length < 12) keyStats.push({kind: 'player', label: d.label, team: s, playerId: p.id, value: d.f(p.id), compare: avg(s, d.f), compareLabel: 'Takım ort.', tone: d.tone});
    }
  }
  if (keyStats.length === 0) throw new Error('Kritik istatistik üretilemedi (takım istatistikleri boş).');

  const home = findTeam(fx.teams.home.name);
  const away = findTeam(fx.teams.away.name);
  const gh = fx.goals.home as number;
  const ga = fx.goals.away as number;
  const headline = gh > ga ? `${home.name} sahadan galip ayrıldı` : gh < ga ? `${away.name} deplasmanda kazandı` : 'Puanlar paylaşıldı';
  const round = Number(String(fx.league.round).match(/(\d+)\s*$/)?.[1] ?? 0);
  const perf = (p: LineupPlayer, s: Side, f: (s: Side, id: number) => {label: string; value: string}[]) => ({playerId: p.id, rating: p.rating!, stats: pad(f(s, p.id), p.rating!)});
  const topSide: Side = bestOf.home.rating! >= bestOf.away.rating! ? 'home' : 'away';
  const mk = (t: ReturnType<typeof findTeam>, s: Side, score: number) => ({
    name: t.name, short: t.short, colors: {primary: t.primary, secondary: t.secondary}, score, formation: lineups[s].formation, lineup: lineups[s].players,
  });

  return MatchAnalysisSchema.parse({
    type: 'match_analysis',
    id: `${home.short}-${away.short}-${String(fx.fixture.date).slice(0, 10)}`.toLowerCase(),
    meta: {competition: fx.league.name, round, date: String(fx.fixture.date).slice(0, 10)},
    teams: {home: mk(home, 'home', gh), away: mk(away, 'away', ga)},
    headline,
    attack,
    keyStats,
    mvp: {side: topSide, ...perf(bestOf[topSide], topSide, mvpStats)},
    cta: `Maçın adamımız ${nameOf(topSide, bestOf[topSide].id)}. Sen katılıyor musun?`,
  });
}
