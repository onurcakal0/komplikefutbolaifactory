import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {MatchAnalysis} from '../../schemas/match';
import {onDark} from '../../shared/teams';
import {Background} from '../components/Background';
import {PlayerCard} from '../components/PlayerCard';
import {RatingRing} from '../components/RatingRing';
import {StatRow} from '../components/StatRow';
import {findPlayer} from '../lib/players';
import {springs, theme} from '../theme/tokens';

export const PerformanceScene: React.FC<{data: MatchAnalysis}> = ({data}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const perf = data.mvp;
  const side = perf.side;
  const kicker = 'MAÇIN ADAMI';
  const color = theme.neon;
  const team = data.teams[side];
  const player = findPlayer(data, side, perf.playerId);
  const title = spring({frame: frame - 2, fps, config: springs.snappy});
  if (!player) return null;

  return (
    <AbsoluteFill>
      <Background accent={color} />
      <AbsoluteFill style={{alignItems: 'center'}}>
        <div style={{marginTop: 200, fontFamily: theme.fontDisplay, fontSize: 112, color, opacity: title, transform: `scale(${0.8 + 0.2 * title})`, textShadow: `0 0 40px ${color}88`}}>
          {kicker}
        </div>
        <div style={{marginTop: 6, fontFamily: theme.fontDisplay, fontSize: 46, letterSpacing: 8, color: onDark(team.colors.primary), opacity: title}}>{team.name.toLocaleUpperCase('tr-TR')}</div>
        <div style={{marginTop: 100}}>
          <PlayerCard player={player} team={team} accent={color} />
        </div>
        <div style={{marginTop: 100}}>
          <RatingRing rating={perf.rating} color={color} delay={20} />
        </div>
        <div style={{marginTop: 70, display: 'flex', flexDirection: 'column', gap: 22}}>
          {perf.stats.map((s, i) => (
            <StatRow key={s.label} label={s.label} value={s.value} color={color} delay={70 + i * 14} />
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
