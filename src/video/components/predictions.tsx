import React from 'react';
import {Img, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Pick, Predictor} from '../../schemas/predictions';
import {betColor} from '../../shared/bets';
import {findTeam, onDark} from '../../shared/teams';
import {springs, theme} from '../theme/tokens';

export const Avatar: React.FC<{p: Predictor; size: number}> = ({p, size}) => (
  <div style={{width: size, height: size, borderRadius: size / 2, border: `${Math.max(5, size / 22)}px solid ${p.color}`, background: '#141A2A', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 50px ${p.color}66`, fontFamily: theme.fontDisplay, fontSize: size * 0.5, color: p.color}}>
    {p.avatar ? <Img src={staticFile(p.avatar)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /> : p.name.charAt(0).toLocaleUpperCase('tr-TR')}
  </div>
);

export const PredictorHeader: React.FC<{p: Predictor}> = ({p}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame, fps, config: springs.bouncy});
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 36, transform: `translateX(${(1 - s) * -600}px)`, opacity: Math.min(1, s * 2), fontFamily: theme.fontDisplay}}>
      <Avatar p={p} size={200} />
      <div>
        <div style={{fontSize: 110, color: theme.text, lineHeight: 1}}>{p.name.toLocaleUpperCase('tr-TR')}</div>
        {p.record && <div style={{fontSize: 44, letterSpacing: 6, color: p.color, marginTop: 8}}>SON 10 MAÇ · {p.record}</div>}
      </div>
    </div>
  );
};

const fmtKickoff = (iso: string) =>
  new Intl.DateTimeFormat('tr-TR', {day: 'numeric', month: 'long', weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul'}).format(new Date(iso));

const nameFont = (n: string) => (n.length > 16 ? 40 : n.length > 11 ? 48 : 56);

export const MatchBanner: React.FC<{match: Pick['match']}> = ({match}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - 12, fps, config: springs.snappy});
  const h = findTeam(match.home);
  const a = findTeam(match.away);
  const Team: React.FC<{code: string; c: {primary: string; secondary: string}}> = ({code, c}) => (
    <div style={{width: 200, height: 200, borderRadius: 100, background: c.primary, border: `8px solid ${c.secondary}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: code.length > 3 ? 60 : 84, color: c.secondary, boxShadow: `0 0 50px ${onDark(c.primary)}77`}}>{code}</div>
  );
  return (
    <div style={{width: 940, padding: '40px 30px 34px', borderRadius: 36, background: 'rgba(255,255,255,0.06)', textAlign: 'center', transform: `scale(${0.8 + 0.2 * s})`, opacity: Math.min(1, s * 2), fontFamily: theme.fontDisplay}}>
      <div style={{display: 'flex', alignItems: 'flex-start', justifyContent: 'space-around'}}>
        <div style={{width: 340, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22}}>
          <Team code={h.short} c={h} />
          <div style={{fontSize: nameFont(h.name), lineHeight: 1.05, color: theme.text}}>{h.name.toLocaleUpperCase('tr-TR')}</div>
        </div>
        <div style={{fontSize: 100, color: theme.muted, marginTop: 40}}>-</div>
        <div style={{width: 340, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22}}>
          <Team code={a.short} c={a} />
          <div style={{fontSize: nameFont(a.name), lineHeight: 1.05, color: theme.text}}>{a.name.toLocaleUpperCase('tr-TR')}</div>
        </div>
      </div>
      {match.kickoff && <div style={{fontSize: 42, letterSpacing: 4, color: theme.muted, marginTop: 26}}>{fmtKickoff(match.kickoff).toLocaleUpperCase('tr-TR')}</div>}
    </div>
  );
};

/** Rozet sayısı arttıkça yazı küçülür: 1-2 → 110, 3-4 → 78, 5-6 → 58. */
export const badgeFont = (count: number) => (count <= 2 ? 110 : count <= 4 ? 78 : 58);

export const PickBadge: React.FC<{type: string; label: string; delay: number; font: number}> = ({type, label, delay, font}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - delay, fps, config: {damping: 8, stiffness: 170, mass: 0.7}});
  const c = betColor(type);
  return (
    <div style={{padding: `${font * 0.2}px ${font * 0.5}px`, borderRadius: 100, border: `${Math.max(4, font / 18)}px solid ${c}`, background: `${c}22`, color: c, fontFamily: theme.fontDisplay, fontSize: font, lineHeight: 1, transform: `scale(${s})`, opacity: Math.min(1, s * 2), boxShadow: `0 0 50px ${c}55`, textShadow: `0 0 24px ${c}88`}}>
      {label.toLocaleUpperCase('tr-TR')}
    </div>
  );
};

export const ReasonCard: React.FC<{text: string; color: string; delay: number}> = ({text, color, delay}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - delay, fps, config: springs.snappy});
  return (
    <div style={{width: 940, padding: '34px 44px', borderRadius: 28, background: 'rgba(255,255,255,0.07)', borderLeft: `12px solid ${color}`, color: theme.text, fontFamily: theme.font, fontWeight: 700, fontSize: 52, lineHeight: 1.25, transform: `translateY(${(1 - s) * 80}px)`, opacity: Math.min(1, s * 2)}}>
      <div style={{fontFamily: theme.fontDisplay, fontSize: 36, letterSpacing: 6, color, marginBottom: 10}}>GEREKÇE</div>
      {text}
    </div>
  );
};

/** Tüm video boyunca sabit yasal bant. */
export const DisclaimerBar: React.FC<{text: string}> = ({text}) => (
  <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, padding: '26px 40px 48px', background: 'rgba(7,9,15,0.92)', borderTop: '2px solid rgba(255,255,255,0.15)', textAlign: 'center', color: theme.muted, fontFamily: theme.font, fontWeight: 700, fontSize: 34}}>
    {text}
  </div>
);
