import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {LineupPlayer, Team} from '../../schemas/match';
import {springs, theme} from '../theme/tokens';

const posLabel = {GK: 'KALECİ', DF: 'DEFANS', MF: 'ORTA SAHA', FW: 'FORVET'} as const;

/** Oyuncu kimlik kartı. Foto yoksa forma numaralı rozet gösterir. */
export const PlayerCard: React.FC<{player: LineupPlayer; team: Team; accent: string}> = ({player, team, accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame, fps, config: springs.bouncy});
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 36,
        padding: '28px 44px',
        borderRadius: 36,
        background: 'rgba(255,255,255,0.06)',
        border: `3px solid ${accent}`,
        boxShadow: `0 0 60px ${accent}44`,
        transform: `scale(${0.6 + 0.4 * s}) translateY(${(1 - s) * 80}px)`,
        opacity: Math.min(1, s * 2),
        fontFamily: theme.fontDisplay,
      }}
    >
      <div style={{width: 140, height: 140, borderRadius: 70, background: team.colors.primary, border: `6px solid ${team.colors.secondary}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 80, color: team.colors.secondary}}>
        {player.number}
      </div>
      <div>
        <div style={{fontSize: 84, color: theme.text, lineHeight: 1}}>{player.name.toLocaleUpperCase('tr-TR')}</div>
        <div style={{fontSize: 36, letterSpacing: 6, color: theme.muted, marginTop: 8}}>
          {team.short} · {posLabel[player.pos]}
        </div>
      </div>
    </div>
  );
};
