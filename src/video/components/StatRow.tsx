import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {springs, theme} from '../theme/tokens';

export const StatRow: React.FC<{label: string; value: string; color: string; delay: number}> = ({label, value, color, delay}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - delay, fps, config: springs.snappy});
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: 880,
        padding: '26px 44px',
        borderRadius: 24,
        background: 'rgba(255,255,255,0.07)',
        borderLeft: `10px solid ${color}`,
        transform: `translateX(${(1 - s) * 700}px)`,
        opacity: Math.min(1, s * 2),
        fontFamily: theme.fontDisplay,
      }}
    >
      <span style={{fontSize: 48, color: theme.muted, letterSpacing: 2}}>{label.toLocaleUpperCase('tr-TR')}</span>
      <span style={{fontSize: 84, color, lineHeight: 1}}>{value}</span>
    </div>
  );
};
