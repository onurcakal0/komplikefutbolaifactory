import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {theme} from '../theme/tokens';

/** Puan halkası: 0 → rating/10 dolar, ortadaki sayı aynı anda sayar. */
export const RatingRing: React.FC<{rating: number; color: string; delay?: number; size?: number}> = ({
  rating,
  color,
  delay = 0,
  size = 420,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - delay, fps, config: {damping: 22, stiffness: 60, mass: 1}});
  const r = size / 2 - 24;
  const circ = 2 * Math.PI * r;
  return (
    <div style={{position: 'relative', width: size, height: size}}>
      <svg width={size} height={size} style={{transform: 'rotate(-90deg)', overflow: 'visible'}}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={26} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={26}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - (rating / 10) * p)}
          style={{filter: `drop-shadow(0 0 18px ${color})`}}
        />
      </svg>
      <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: theme.fontDisplay}}>
        <div style={{fontSize: size * 0.4, color: theme.text, lineHeight: 1}}>{(rating * p).toFixed(1)}</div>
        <div style={{fontSize: 32, letterSpacing: 6, color: theme.muted}}>PUAN</div>
      </div>
    </div>
  );
};
