import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {MatchAnalysis} from '../../schemas/match';
import {onDark} from '../../shared/teams';
import {Background} from '../components/Background';
import {BarCompare} from '../components/BarCompare';
import {PlayerStatCard} from '../components/PlayerStatCard';
import {findPlayer, keyStatPages, PLAYER_PER_PAGE, playerStats, VERSUS_PER_PAGE, versusStats} from '../lib/players';
import {springs, theme} from '../theme/tokens';

export const KeyStatsScene: React.FC<{data: MatchAnalysis; page: number}> = ({data, page}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {home, away} = data.teams;
  const title = spring({frame: frame - 2, fps, config: springs.snappy});
  const pages = keyStatPages(data);
  const versus = versusStats(data).slice(page * VERSUS_PER_PAGE, (page + 1) * VERSUS_PER_PAGE);
  const players = playerStats(data).slice(page * PLAYER_PER_PAGE, (page + 1) * PLAYER_PER_PAGE);
  const homeColor = onDark(home.colors.primary);
  const sameColor = home.colors.primary.toLowerCase() === away.colors.primary.toLowerCase();
  const awayColor = onDark(sameColor ? away.colors.secondary : away.colors.primary);

  return (
    <AbsoluteFill>
      <Background accent={theme.gold} />
      <AbsoluteFill style={{alignItems: 'center'}}>
        <div style={{marginTop: 70, textAlign: 'center', fontFamily: theme.fontDisplay, opacity: title, transform: `translateY(${(1 - title) * -50}px)`}}>
          <div style={{fontSize: 40, letterSpacing: 8, color: theme.muted}}>MAÇIN RAKAMLARI{pages > 1 ? ` · ${page + 1}/${pages}` : ''}</div>
          <div style={{fontSize: 96, color: theme.text, lineHeight: 1.1}}>
            {home.short} <span style={{color: theme.gold}}>{home.score}-{away.score}</span> {away.short}
          </div>
        </div>
        <div style={{marginTop: 40, display: 'flex', flexDirection: 'column', gap: 30}}>
          {versus.map((k, i) => (
            <BarCompare key={k.label} label={k.label} home={k.home} away={k.away} decimals={k.decimals} homeColor={homeColor} awayColor={awayColor} delay={20 + i * 16} />
          ))}
        </div>
        <div style={{marginTop: 50, display: 'flex', flexDirection: 'column', gap: 34}}>
          {players.map((k, i) => {
            const pl = findPlayer(data, k.team, k.playerId);
            return (
              <PlayerStatCard
                key={`${k.team}-${k.label}-${k.playerId}`}
                label={`${k.label} · ${data.teams[k.team].short}`}
                playerName={pl?.name ?? '?'}
                value={k.value}
                compare={k.compare}
                compareLabel={k.compareLabel}
                color={k.tone === 'bad' ? theme.danger : theme.neon}
                delay={90 + i * 40}
              />
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
