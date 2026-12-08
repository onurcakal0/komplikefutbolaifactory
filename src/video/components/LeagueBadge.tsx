import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import type {MatchAnalysis} from '../../schemas/match';
import {leagueOf} from '../../shared/leagues';
import {theme} from '../theme/tokens';

/** Avrupa kupası logosu: koyu logolar koyu zeminde kaybolmasın diye beyaz plaka üstünde. */
export const LeagueBadge: React.FC<{data: MatchAnalysis; height?: number; style?: React.CSSProperties}> = ({data, height = 120, style}) => {
  const lg = leagueOf(data.meta);
  if (!lg) return null;
  return (
    <div style={{display: 'inline-flex', background: '#fff', borderRadius: height * 0.22, padding: `${height * 0.12}px ${height * 0.2}px`, boxShadow: `0 0 50px ${lg.accent}77`, ...style}}>
      <Img src={staticFile(lg.logo)} style={{height, width: 'auto', objectFit: 'contain'}} />
    </div>
  );
};

/** Maç boyunca lig rengiyle üst parıltı ve kenar çizgisi (Süper Lig'de çizilmez). */
export const LeagueFrame: React.FC<{data: MatchAnalysis}> = ({data}) => {
  const lg = leagueOf(data.meta);
  if (!lg) return null;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill style={{background: `radial-gradient(1000px 520px at 50% -4%, ${lg.accent}44, transparent 70%), radial-gradient(900px 420px at 50% 104%, ${lg.accent}33, transparent 70%)`, mixBlendMode: 'screen'}} />
      <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 10, background: lg.accent}} />
      <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: 10, background: lg.accent}} />
    </AbsoluteFill>
  );
};

/** "TEMSİLCİMİZ" rozeti. */
export const RepTag: React.FC<{color: string; size?: number}> = ({color, size = 34}) => (
  <div style={{display: 'inline-block', padding: `${size * 0.2}px ${size * 0.6}px`, borderRadius: 100, border: `${Math.max(3, size / 10)}px solid ${color}`, background: `${color}22`, color, fontFamily: theme.fontDisplay, fontSize: size, letterSpacing: size * 0.2, boxShadow: `0 0 30px ${color}66`}}>
    TEMSİLCİMİZ
  </div>
);
