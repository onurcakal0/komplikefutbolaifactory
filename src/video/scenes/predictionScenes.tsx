import React from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Pick, Predictions} from '../../schemas/predictions';
import type {SceneTiming} from '../../schemas/timeline';
import {displayTitle, fmtOdds, fmtTl, picksOf, STAKE, topPick, totalOdds, winnings} from '../../shared/coupon';
import {findTeam} from '../../shared/teams';
import {Background} from '../components/Background';
import {Avatar, badgeFont, MatchBanner, PickBadge, PredictorHeader, ReasonCard} from '../components/predictions';
import {springs, theme} from '../theme/tokens';
import {BRAND} from './CtaScene';

const norm = (w: string) => w.toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}]/gu, '');

/** Konuşmada `name` kelimesinin başladığı kare (aramaya `from` kelimesinden sonra başlar); yoksa null. */
const spokenFrame = (timing: SceneTiming | undefined, name: string, fps: number, after = -1): number | null => {
  const ws = timing?.words ?? [];
  const key = norm(name.split(/\s+/)[0]);
  for (let i = Math.max(0, after + 1); i < ws.length; i++) if (norm(ws[i].w) === key) return Math.round(ws[i].start * fps);
  return null;
};

export const PredIntroScene: React.FC<{data: Predictions; timing?: SceneTiming}> = ({data, timing}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const shown = data.predictors.filter((p) => data.picks.some((k) => k.predictorId === p.id));
  const ws = timing?.words ?? [];
  const tAt = ws.findIndex((w) => norm(w.w).startsWith('tahmincilerimiz'));
  let cursor = tAt;
  const at = shown.map((p, i) => {
    const f = tAt >= 0 ? spokenFrame(timing, p.name, fps, cursor) : null;
    if (f !== null) cursor = ws.findIndex((w) => Math.round(w.start * fps) === f);
    return f ?? 120 + i * 24;
  });
  const t = spring({frame: frame - 2, fps, config: springs.bouncy});
  return (
    <AbsoluteFill>
      <Background accent={theme.neon} />
      <AbsoluteFill style={{alignItems: 'center', fontFamily: theme.fontDisplay}}>
        <div style={{marginTop: 230, fontSize: 44, letterSpacing: 10, color: theme.muted, opacity: t}}>KOMPLİKE FUTBOL</div>
        <div style={{marginTop: 20, width: 940, textAlign: 'center', fontSize: 150, lineHeight: 1.02, color: theme.text, transform: `scale(${0.8 + 0.2 * t})`, opacity: Math.min(1, t * 2)}}>
          {displayTitle(data)}
        </div>
        <div style={{marginTop: 120, display: 'flex', gap: shown.length > 4 ? 26 : shown.length > 3 ? 36 : 50}}>
          {shown.map((p, i) => {
            const s = spring({frame: frame - at[i], fps, config: springs.bouncy});
            return (
              <div key={p.id} style={{textAlign: 'center', transform: `translateY(${(1 - s) * 120}px) scale(${s})`, opacity: Math.min(1, s * 2)}}>
                <Avatar p={p} size={shown.length > 4 ? 170 : shown.length > 3 ? 200 : 240} />
                <div style={{fontSize: shown.length > 4 ? 38 : shown.length > 3 ? 46 : 60, color: theme.text, marginTop: 20}}>{p.name.toLocaleUpperCase('tr-TR')}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const PickScene: React.FC<{data: Predictions; pick: Pick}> = ({data, pick}) => {
  const p = data.predictors.find((x) => x.id === pick.predictorId) ?? data.predictors[0];
  return (
    <AbsoluteFill>
      <Background accent={p.color} />
      <AbsoluteFill style={{alignItems: 'center'}}>
        <div style={{marginTop: 130}}><PredictorHeader p={p} /></div>
        <div style={{marginTop: 70}}><MatchBanner match={pick.match} /></div>
        <div style={{marginTop: 70, display: 'flex', gap: 22, flexWrap: 'wrap', justifyContent: 'center', width: 980}}>
          {pick.badges.map((b, i) => <PickBadge key={b.label} type={b.type} label={b.label} delay={45 + i * 12} font={badgeFont(pick.badges.length)} />)}
        </div>
        <div style={{marginTop: 70}}><ReasonCard text={pick.reason} color={p.color} delay={85} /></div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const PredCtaScene: React.FC<{data: Predictions}> = ({data}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const q = spring({frame: frame - 4, fps, config: springs.bouncy});
  return (
    <AbsoluteFill>
      <Background accent={theme.gold} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', fontFamily: theme.fontDisplay}}>
        <div style={{marginBottom: 60, width: 900, textAlign: 'center', fontSize: 84, lineHeight: 1.1, color: theme.neon, textShadow: `0 0 40px ${theme.neon}88`, opacity: Math.min(1, q * 2)}}>PEKİ SİZİN TAHMİNLERİNİZ NELER?</div>
        <div style={{width: 900, textAlign: 'center', fontSize: 116, lineHeight: 1.1, color: theme.text, transform: `scale(${0.85 + 0.15 * q})`, opacity: Math.min(1, q * 2)}}>
          {data.cta.toLocaleUpperCase('tr-TR')}
        </div>
        <div style={{marginTop: 90, fontSize: 70, color: theme.text}}>{BRAND.name}</div>
        <div style={{fontSize: 42, color: theme.muted}}>{BRAND.handle} · TAKİP ET</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const PAPER = '#F7F2E6';
const INK = '#16181F';
const MONO = '"SF Mono", Menlo, "Courier New", monospace';

/** Kâğıdın alt ve üst kenarı için testere dişi. */
const zigzag = (w: number, h: number, teeth = 34, d = 14) => {
  const step = w / teeth;
  const top = Array.from({length: teeth * 2 + 1}, (_, i) => `${(i * step) / 2}px ${i % 2 ? d : 0}px`);
  const bottom = Array.from({length: teeth * 2 + 1}, (_, i) => `${w - (i * step) / 2}px ${h - (i % 2 ? d : 0)}px`);
  return `polygon(${[...top, ...bottom].join(',')})`;
};

/** Her tahmincinin kuponu aynı görünümde: maçlar, tahmin, oran; altta toplam oran ve 100 TL kazanç. */
export const CouponScene: React.FC<{data: Predictions; predictorId: string; timing?: SceneTiming}> = ({data, predictorId, timing}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = data.predictors.find((x) => x.id === predictorId) ?? data.predictors[0];
  const picks = picksOf(data, p.id);
  const n = picks.length;
  const W = 940;
  const rowH = Math.max(120, Math.min(200, Math.floor(1000 / Math.max(n, 1))));
  const small = rowH < 140;
  const reasonLines = rowH >= 160 ? 3 : rowH >= 135 ? 2 : 1;
  const H = 150 + n * rowH + 330;
  const enter = spring({frame: frame - 4, fps, config: springs.snappy});
  const foot = spring({frame: frame - (30 + n * 14 + 20), fps, config: {damping: 9, stiffness: 150, mass: 0.8}});
  const total = totalOdds(picks);
  // Yalnız en yüksek oranlı maç okunur: oran söylenirken kutusu neon yanar (ses yoksa satırlar dizildikten sonra).
  const top = topPick(picks);
  const oranWord = (timing?.words ?? []).find((w) => norm(w.w) === 'oran');
  const glowAt = oranWord ? Math.round(oranWord.start * fps) : 26 + n * 14 + 10;
  const g = spring({frame: frame - glowAt, fps, config: {damping: 8, stiffness: 160, mass: 0.7}});
  // Oran söylenip bitince rastgele (sabit tohumlu) bir efekt: düdük, gol ya da tribün.
  const words = timing?.words ?? [];
  const speechEnd = words.length ? Math.round(words[words.length - 1].end * fps) : glowAt + 90;
  const SFX = ['sfx/whistle.mp3', 'sfx/goal.mp3', 'sfx/crowd.mp3'];
  const seed = [...predictorId].reduce((a, c) => a + c.charCodeAt(0), 0);
  const sfx = SFX[seed % SFX.length];
  const pulse = 0.65 + 0.35 * Math.sin((frame - glowAt) / 5);
  return (
    <AbsoluteFill>
      <Background accent={p.color} />
      <Sequence from={Math.max(0, speechEnd - 6)}><Audio src={staticFile(sfx)} volume={0.55} /></Sequence>
      <AbsoluteFill style={{alignItems: 'center'}}>
        <div style={{marginTop: 70, display: 'flex', alignItems: 'center', gap: 28, opacity: enter, fontFamily: theme.fontDisplay}}>
          <Avatar p={p} size={120} />
          <div style={{fontSize: 84, color: theme.text, lineHeight: 1}}>{p.name.toLocaleUpperCase('tr-TR')} · KUPON</div>
        </div>
        <div style={{marginTop: 34, width: W, height: H, transform: `translateY(${(1 - enter) * 160}px) rotate(${(1 - enter) * -3}deg)`, opacity: Math.min(1, enter * 2), filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.55))'}}>
          <div style={{width: W, height: H, background: PAPER, clipPath: zigzag(W, H), color: INK, fontFamily: MONO, fontWeight: 800, padding: '44px 46px 0', boxSizing: 'border-box'}}>
            <div style={{textAlign: 'center', fontSize: 58, letterSpacing: 10, borderBottom: `4px dashed ${INK}55`, paddingBottom: 18, height: 106, boxSizing: 'border-box'}}>İDDİA KUPONU</div>
            {picks.map((k, i) => {
              const s = spring({frame: frame - (26 + i * 14), fps, config: springs.snappy});
              const h = findTeam(k.match.home).name;
              const a = findTeam(k.match.away).name;
              return (
                <div key={i} style={{height: rowH, display: 'flex', alignItems: 'center', gap: 18, borderBottom: `3px dashed ${INK}33`, transform: `translateX(${(1 - s) * 90}px)`, opacity: Math.min(1, s * 2)}}>
                  <div style={{flex: 1, minWidth: 0}}>
                    <div style={{fontSize: small ? 28 : 34, lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{h.toLocaleUpperCase('tr-TR')} - {a.toLocaleUpperCase('tr-TR')}</div>
                    <div style={{marginTop: 6, fontSize: small ? 26 : 32, color: '#1F6F4A', lineHeight: 1.1}}>{k.badges.map((b) => b.label).join(' · ')}</div>
                    {k.reason && <div style={{marginTop: 6, fontSize: 22, lineHeight: 1.15, color: '#4A4F5C', fontWeight: 700, display: '-webkit-box', WebkitLineClamp: reasonLines, WebkitBoxOrient: 'vertical', overflow: 'hidden'}}>{k.reason}</div>}
                  </div>
                  {k === top ? (
                    <div style={{fontSize: small ? 42 : 52, minWidth: 150, textAlign: 'center', padding: '6px 14px', borderRadius: 14, background: INK, color: theme.neon, border: `5px solid ${theme.neon}`, boxShadow: `0 0 ${14 + 26 * pulse * g}px ${theme.neon}, 0 0 ${30 + 50 * pulse * g}px ${theme.neon}99`, textShadow: `0 0 ${16 * g}px ${theme.neon}`, transform: `scale(${1 + 0.12 * g})`, opacity: 0.4 + 0.6 * g}}>{fmtOdds(k.odds)}</div>
                  ) : (
                    <div style={{fontSize: small ? 42 : 52, minWidth: 150, textAlign: 'right', opacity: 1 - 0.55 * g}}>{fmtOdds(k.odds)}</div>
                  )}
                </div>
              );
            })}
            <div style={{marginTop: 22, opacity: Math.min(1, foot * 2), transform: `scale(${0.9 + 0.1 * foot})`, transformOrigin: 'center top'}}>
              <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 40}}><span>TOPLAM ORAN</span><span>{fmtOdds(total)}</span></div>
              <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 40, marginTop: 10}}><span>YATIRILAN</span><span>{STAKE} TL</span></div>
              <div style={{marginTop: 18, padding: '16px 22px', background: INK, color: '#FFD23F', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 46, borderRadius: 10}}><span>TOPLAM KAZANÇ</span><span>{fmtTl(winnings(picks))}</span></div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
