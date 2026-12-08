import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {MatchAnalysis, Side} from '../../schemas/match';
import {Background} from '../components/Background';
import {CountUp} from '../components/CountUp';
import {Pitch} from '../components/pitch/Pitch';
import {PlayerDot} from '../components/pitch/PlayerDot';
import {ShotArrow} from '../components/pitch/ShotArrow';
import {placeLineup} from '../lib/formations';
import {dataToSvg} from '../lib/pitchCoords';
import {springs, theme} from '../theme/tokens';

const SHOT_GAP = 48; // kare

export const AttackScene: React.FC<{data: MatchAnalysis; side: Side}> = ({data, side}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const team = data.teams[side];
  const atk = data.attack[side];
  const placed = placeLineup(team.formation, team.lineup);
  const top = placed.find((p) => p.player.id === atk.topPlayerId);
  const shots = atk.shots;
  const goals = shots.filter((s) => s.outcome === 'goal').length;
  const onTarget = shots.filter((s) => s.outcome === 'goal' || s.outcome === 'saved').length;
  const title = spring({frame: frame - 4, fps, config: springs.snappy});

  return (
    <AbsoluteFill>
      <Background accent={theme.neon} />
      <div style={{position: 'absolute', top: 90, left: 0, right: 0, textAlign: 'center', fontFamily: theme.fontDisplay, opacity: title, transform: `translateY(${(1 - title) * -60}px)`}}>
        <div style={{fontSize: 40, letterSpacing: 8, color: theme.muted}}>HÜCUMUN YÜZÜ · {team.short}</div>
        <div style={{fontSize: 110, color: theme.neon, lineHeight: 1}}>{top?.player.name.toLocaleUpperCase('tr-TR')}</div>
      </div>
      <div style={{position: 'absolute', top: 380, left: 30, right: 30, height: 1250}}>
        <Pitch drawLines={false} dim={0.25}>
          {placed.map(({player, px, py}) => (
            <PlayerDot
              key={player.id}
              px={px}
              py={py}
              number={player.number}
              name={player.name}
              color={team.colors.primary}
              textColor={team.colors.secondary}
              highlight={player.id === atk.topPlayerId}
              faded={player.id !== atk.topPlayerId}
              delay={0}
            />
          ))}
          {shots.map((shot, i) => {
            const shooter = placed.find((p) => p.player.id === shot.playerId);
            const from =
              shot.x !== undefined && shot.y !== undefined
                ? {px: dataToSvg(shot.x, shot.y).px, py: dataToSvg(shot.x, shot.y).py}
                : {px: shooter?.px ?? 340, py: shooter?.py ?? 500};
            return <ShotArrow key={i} shot={shot} index={i} fromX={from.px} fromY={from.py} startFrame={40 + i * SHOT_GAP} />;
          })}
        </Pitch>
      </div>
      <div style={{position: 'absolute', bottom: 70, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 70, fontFamily: theme.fontDisplay}}>
        {[
          {label: 'ŞUT', v: shots.length, c: theme.text},
          {label: 'İSABET', v: onTarget, c: theme.gold},
          {label: 'GOL', v: goals, c: theme.neon},
        ].map((s, i) => (
          <div key={s.label} style={{textAlign: 'center', opacity: interpolate(frame, [20 + i * 8, 34 + i * 8], [0, 1], {extrapolateRight: 'clamp'})}}>
            <div style={{fontSize: 110, color: s.c, lineHeight: 1}}>
              <CountUp to={s.v} delay={40 + i * 10} />
            </div>
            <div style={{fontSize: 34, letterSpacing: 6, color: theme.muted}}>{s.label}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
