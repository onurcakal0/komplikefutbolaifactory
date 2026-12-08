import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {springs, theme} from '../theme/tokens';
import {iconFor, StatIcon} from './StatIcon';

/** İki takımlı bar: merkezden dışa doğru büyür, değerler sayar. */
export const BarCompare: React.FC<{
  label: string;
  home: number;
  away: number;
  decimals?: number;
  homeColor: string;
  awayColor: string;
  delay: number;
}> = ({label, home, away, decimals = 0, homeColor, awayColor, delay}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - delay, fps, config: springs.smooth, durationInFrames: 45});
  const enter = spring({frame: frame - delay, fps, config: springs.snappy});
  const total = home + away || 1;
  const half = 430; // her yön için maksimum bar genişliği
  const hw = (home / total) * 2 * half * 0.5 * p;
  const aw = (away / total) * 2 * half * 0.5 * p;
  const homeWins = home >= away;
  const isPct = /%|isabeti|topla oynama/i.test(label);

  if (isPct) {
    const R = 56;
    const C = 2 * Math.PI * R;
    const ring = (v: number, color: string, win: boolean) => (
      <div style={{position: 'relative', width: 148, height: 148}}>
        <svg width={148} height={148} viewBox="0 0 148 148" style={{transform: 'rotate(-90deg)'}}>
          <circle cx={74} cy={74} r={R} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={16} />
          <circle cx={74} cy={74} r={R} fill="none" stroke={color} strokeWidth={16} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, v / 100) * p)} style={{filter: win ? `drop-shadow(0 0 12px ${color})` : 'none', opacity: win ? 1 : 0.6}} />
        </svg>
        <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48, color: win ? theme.text : theme.muted}}>
          {(v * p).toFixed(decimals)}%
        </div>
      </div>
    );
    return (
      <div style={{width: 940, opacity: Math.min(1, enter * 2), transform: `translateY(${(1 - enter) * 50}px)`, fontFamily: theme.fontDisplay, display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
        {ring(home, homeColor, homeWins)}
        <span style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, fontSize: 38, letterSpacing: 5, color: theme.muted, textAlign: 'center'}}>
          <StatIcon kind={iconFor(label)} color={theme.gold} size={48} />
          {label.replace('%', '').trim().toLocaleUpperCase('tr-TR')}
        </span>
        {ring(away, awayColor, !homeWins)}
      </div>
    );
  }

  return (
    <div style={{width: 940, opacity: Math.min(1, enter * 2), transform: `translateY(${(1 - enter) * 50}px)`, fontFamily: theme.fontDisplay}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
        <span style={{fontSize: 84, color: homeWins ? theme.text : theme.muted, lineHeight: 1}}>{(home * p).toFixed(decimals)}</span>
        <span style={{display: 'flex', alignItems: 'center', gap: 14, fontSize: 40, letterSpacing: 6, color: theme.muted}}>
          <StatIcon kind={iconFor(label)} color={theme.gold} size={52} />
          {label.toLocaleUpperCase('tr-TR')}
        </span>
        <span style={{fontSize: 84, color: !homeWins ? theme.text : theme.muted, lineHeight: 1}}>{(away * p).toFixed(decimals)}</span>
      </div>
      <div style={{display: 'flex', gap: 10, marginTop: 14, height: 30}}>
        <div style={{flex: 1, display: 'flex', justifyContent: 'flex-end'}}>
          <div style={{height: '100%', width: hw, background: homeColor, borderRadius: 15, boxShadow: homeWins ? `0 0 28px ${homeColor}` : 'none', opacity: homeWins ? 1 : 0.55}} />
        </div>
        <div style={{flex: 1}}>
          <div style={{height: '100%', width: aw, background: awayColor, borderRadius: 15, boxShadow: !homeWins ? `0 0 28px ${awayColor}` : 'none', opacity: !homeWins ? 1 : 0.55}} />
        </div>
      </div>
    </div>
  );
};
