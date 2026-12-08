import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {MatchAnalysis, Side} from '../../schemas/match';
import {onDark} from '../../shared/teams';
import {Background} from '../components/Background';
import {Pitch} from '../components/pitch/Pitch';
import {PlayerDot} from '../components/pitch/PlayerDot';
import {placeLineup} from '../lib/formations';
import {leagueOf, roundLabel} from '../../shared/leagues';
import {LeagueBadge} from '../components/LeagueBadge';
import {springs, theme} from '../theme/tokens';

export const LineupScene: React.FC<{data: MatchAnalysis; side: Side}> = ({data, side}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const team = data.teams[side];
  const placed = placeLineup(team.formation, team.lineup);
  const lg = leagueOf(data.meta);
  const rep = data.meta.represent === side;
  const title = spring({frame: frame - 6, fps, config: springs.snappy});

  return (
    <AbsoluteFill>
      <Background accent={onDark(team.colors.primary)} />
      <div style={{position: 'absolute', top: 90, left: 0, right: 0, textAlign: 'center', fontFamily: theme.fontDisplay, transform: `translateY(${(1 - title) * -60}px)`, opacity: title}}>
        <div style={{fontSize: 40, letterSpacing: 8, color: rep && lg ? lg.accent : theme.muted}}>{rep ? 'TEMSİLCİMİZ · İLK 11' : 'İLK 11'}</div>
        <div style={{fontSize: 120, color: theme.text, lineHeight: 1}}>{team.name.toLocaleUpperCase('tr-TR')}</div>
        <div style={{fontSize: 64, color: theme.neon, marginTop: 8}}>{team.formation}</div>
      </div>
      <div style={{position: 'absolute', top: 400, left: 30, right: 30, height: 1460}}>
        <Pitch>
          {placed.map(({player, px, py}, i) => (
            <PlayerDot
              key={player.id}
              px={px}
              py={py}
              number={player.number}
              name={player.name}
              color={team.colors.primary}
              textColor={team.colors.secondary}
              delay={30 + i * 5}
            />
          ))}
        </Pitch>
      </div>
      <div style={{position: 'absolute', bottom: 40, width: '100%', textAlign: 'center', color: theme.muted, fontFamily: theme.font, fontSize: 30, opacity: interpolate(frame, [60, 90], [0, 1], {extrapolateRight: 'clamp'})}}>
        {data.meta.competition} · {lg ? roundLabel(data.meta, false) : `${data.meta.round}. Hafta`}
      </div>
      {lg && <div style={{position: 'absolute', top: 40, right: 36}}><LeagueBadge data={data} height={78} /></div>}
    </AbsoluteFill>
  );
};
