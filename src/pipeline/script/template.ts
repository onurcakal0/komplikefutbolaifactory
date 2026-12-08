import type {MatchAnalysis, Side} from '../../schemas/match';
import {leagueOf} from '../../shared/leagues';
import {keyStatPages, pitchStats, PLAYER_PER_PAGE, playerStats, rakamSides, VERSUS_PER_PAGE, yorumVar, versusStats} from '../../video/lib/players';

export type SceneScript = {id: string; text: string};

const TR_DIGITS = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
/** "4-2-3-1" → "dört iki üç bir": TTS tireyi "eksi" diye okuyabilir. */
const spokenFormation = (f: string) => f.split('-').map((c) => TR_DIGITS[Number(c)]).join(' ');
const n = (x: number, d = 0) => x.toFixed(d).replace('.', ',');
const pct = (l: string) => /%|yüzde/i.test(l);
const spokenVal = (l: string, v: number, d: number) => (pct(l) ? `yüzde ${n(v, d)}` : n(v, d));
const label = (l: string) => (l.trim().toLowerCase() === 'xg' ? 'Beklenen gol' : l.replace(/\s*%/g, '').trim());

function pitchPhrase(icon: string, l: string, v: number, d: number): string {
  const x = n(v, d);
  switch (icon) {
    case 'possession': return `Topla oynamada yüzde ${x}.`;
    case 'shotOn': return `${x} isabetli şut.`;
    case 'shot': return `${x} şut.`;
    case 'corner': return `${x} korner.`;
    case 'foul': return `${x} faul.`;
    case 'offside': return `${x} ofsayt.`;
    case 'chance': return `${x} büyük fırsat.`;
    case 'xg': return `Beklenen gol ${x}.`;
    default: return `${label(l)} ${x}.`;
  }
}

/**
 * Deterministik senaryo: her sayı doğrudan JSON'dan gelir, uydurma riski yok.
 * Sahne id'leri sceneList() ile birebir aynı olmalı.
 */
export function templateScript(d: MatchAnalysis): SceneScript[] {
  const {home, away} = d.teams;
  const nameOf = (side: Side, id: number) => (d.teams[side].lineup.find((p) => p.id === id) ?? d.teams[side].bench.find((p) => p.id === id))?.name ?? 'oyuncu';
  const statsText = (s: {label: string; value: string}[]) => s.map((x) => `${x.label} ${x.value}`).join(', ');

  const cumle = (t: string) => t.replace(/[.!?…\s]+$/, '');
  // Avrupa kupası: lig adı ve "temsilcimiz" ifadesi. Süper Lig metni aynen kalır.
  const lg = leagueOf(d.meta);
  const rep = lg ? d.meta.represent : undefined;
  const giris = lg ? `${lg.spoken}'nde ${rep ? `temsilcimiz ${d.teams[rep].name}!` : 'dev maç!'} ` : '';
  const out: SceneScript[] = [{id: 'hook', text: `[shouting] ${home.name} ${home.score}, ${away.name} ${away.score}! [excited] ${giris}${cumle(d.headline)}, gelin bu maçın hikayesine hemen bakalım!`}];

  for (const side of ['home', 'away'] as const) {
    const t = d.teams[side];
    out.push({id: `lineup-${side}`, text: side === 'home'
      ? `[excited] Önce ev sahibi ${rep === side ? 'temsilcimiz ' : ''}${t.name}, sahaya ${spokenFormation(t.formation)} dizilişiyle çıktı, işte ilk onbir!`
      : `[excited] Karşıda ${rep === side ? 'temsilcimiz ' : ''}${t.name}, ${spokenFormation(t.formation)} dizilişiyle sahada, işte konuk ekibin ilk onbiri!`});
  }
  for (const side of ['home', 'away'] as const) {
    const t = d.teams[side];
    const a = d.attack[side];
    const onTarget = a.shots.filter((s) => s.outcome === 'goal' || s.outcome === 'saved').length;
    const goals = a.shots.filter((s) => s.outcome === 'goal').length;
    const son = goals > 0 ? `${goals} gol, kaleyi resmen bombaladı!` : onTarget > 0 ? `${goals} gol, ama kaleci o gün çok iyiydi!` : `${goals} gol, bir türlü hedefi bulamadı!`;
    out.push({id: `attack-${side}`, text: `[shouting] ${t.name} hücumunda en tehlikeli isim ${nameOf(side, a.topPlayerId)}! [excited] ${a.shots.length} şut, ${onTarget} isabet, ${son}`});
  }
  // Yorum yoksa: tablo sayfaları rakamları okur, ardından her takımın saha görseli kendi rakamlarını okur.
  // Yorum varsa: tablolar sessiz döner (rakam-<takım> sahnesinin içinde) ve yorum okunur; yorumsuz taraf kendi rakamlarını okur.
  const ps = pitchStats(d);
  const sideText = (side: Side) => {
    const yorum = d.statComments?.[side]?.trim();
    return `[excited] ${yorum ? `${cumle(yorum)}!` : `Şimdi sahada ${d.teams[side].name}! ${ps.map((k) => pitchPhrase(k.icon, k.label, k[side], k.decimals)).join(' ')}`}`;
  };
  if (!yorumVar(d)) {
    for (let i = 0; i < keyStatPages(d); i++) {
      const parts: string[] = [];
      for (const k of versusStats(d).slice(i * VERSUS_PER_PAGE, (i + 1) * VERSUS_PER_PAGE)) {
        parts.push(`${label(k.label)}: ${home.name} ${spokenVal(k.label, k.home, k.decimals)}, ${away.name} ${spokenVal(k.label, k.away, k.decimals)}.`);
      }
      for (const k of playerStats(d).slice(i * PLAYER_PER_PAGE, (i + 1) * PLAYER_PER_PAGE)) {
        parts.push(`${k.label}: ${nameOf(k.team, k.playerId)}, ${d.teams[k.team].name}, ${n(k.value)}.`);
      }
      out.push({id: `keystats-${i}`, text: `[excited] ${parts.join(' ')}`});
    }
    for (const side of rakamSides(d)) out.push({id: `pitchstats-${side}`, text: sideText(side)});
  } else {
    for (const side of rakamSides(d)) out.push({id: `rakam-${side}`, text: sideText(side)});
  }
  {
    const m = d.mvp;
    out.push({id: 'mvp', text: `[excited] Maçın adamı ${d.teams[m.side].name} oyuncusu ${nameOf(m.side, m.playerId)}! ${n(m.rating, 1)} puan. ${statsText(m.stats)}!`});
  }
  out.push({id: 'cta', text: `[excited] ${d.cta}`});
  return out;
}
