import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {springs, theme} from '../theme/tokens';
import {iconFor, StatIcon} from './StatIcon';

/** Tek oyuncu istatistiği: büyük sayaç + ortalamaya karşı bar ve işaretçi. */
export const PlayerStatCard: React.FC<{
  label: string;
  playerName: string;
  value: number;
  compare?: number;
  compareLabel: string;
  color: string;
  delay: number;
}> = ({label, playerName, value, compare, compareLabel, color, delay}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame: frame - delay, fps, config: springs.bouncy});
  const p = spring({frame: frame - delay - 8, fps, config: springs.smooth, durationInFrames: 45});
  const max = Math.max(value, compare ?? 0) * 1.15;
  const barW = 800;

  return (
    <div
      style={{
        width: 940,
        padding: '34px 50px 40px',
        borderRadius: 32,
        background: 'rgba(255,255,255,0.06)',
        borderLeft: `12px solid ${color}`,
        opacity: Math.min(1, enter * 2),
        transform: `scale(${0.85 + 0.15 * enter}) translateY(${(1 - enter) * 60}px)`,
        fontFamily: theme.fontDisplay,
      }}
    >
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <div style={{marginRight: 24}}><StatIcon kind={iconFor(label)} color={color} size={96} /></div>
        <div style={{flex: 1}}>
          <div style={{fontSize: 38, letterSpacing: 5, color: theme.muted}}>{label.toLocaleUpperCase('tr-TR')}</div>
          <div style={{fontSize: 64, color: theme.text, lineHeight: 1.1}}>{playerName.toLocaleUpperCase('tr-TR')}</div>
        </div>
        <div style={{fontSize: 170, color, lineHeight: 1, textShadow: `0 0 40px ${color}77`}}>{Math.round(value * p)}</div>
      </div>
      <div style={{position: 'relative', marginTop: 26, height: 28, width: barW, background: 'rgba(255,255,255,0.1)', borderRadius: 14}}>
        <div style={{width: (value / max) * barW * p, height: '100%', background: color, borderRadius: 14, boxShadow: `0 0 24px ${color}`}} />
        {compare !== undefined && (
          <>
            <div style={{position: 'absolute', left: (compare / max) * barW, top: -12, width: 6, height: 52, background: theme.text, borderRadius: 3, opacity: p}} />
            <div style={{position: 'absolute', left: (compare / max) * barW - 120, top: 48, width: 246, textAlign: 'center', fontSize: 32, color: theme.muted, opacity: p}}>
              {compareLabel} {compare}
            </div>
          </>
        )}
      </div>
      {compare !== undefined && <div style={{height: 34}} />}
    </div>
  );
};
