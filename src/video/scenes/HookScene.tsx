import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {MatchAnalysis, Team} from '../../schemas/match';
import {leagueOf, roundLabel} from '../../shared/leagues';
import {LeagueBadge, RepTag} from '../components/LeagueBadge';
import {springs, theme} from '../theme/tokens';

const Side: React.FC<{team: Team; side: 'left' | 'right'; delay: number; rep?: string}> = ({team, side, delay, rep}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - delay, fps, config: springs.bouncy});
  const dir = side === 'left' ? -1 : 1;
  return (
    <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', width: 440, transform: `translateX(${(1 - s) * 500 * dir}px)`, opacity: Math.min(1, s * 2), fontFamily: theme.fontDisplay}}>
      <div style={{width: 250, height: 250, borderRadius: 125, background: team.colors.primary, border: `10px solid ${team.colors.secondary}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 110, color: team.colors.secondary, boxShadow: `0 0 70px ${team.colors.primary}`}}>
        {team.short}
      </div>
      <div style={{fontSize: 62, color: theme.text, marginTop: 26, textAlign: 'center', lineHeight: 1.05}}>{team.name.toLocaleUpperCase('tr-TR')}</div>
      {rep && <div style={{position: 'absolute', top: -78, left: 0, right: 0, textAlign: 'center'}}><RepTag color={rep} size={36} /></div>}
    </div>
  );
};

export const HookScene: React.FC<{data: MatchAnalysis}> = ({data}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {home, away} = data.teams;
  const lg = leagueOf(data.meta);
  const scoreS = spring({frame: frame - 24, fps, config: {damping: 8, stiffness: 160, mass: 0.7}});
  const flash = interpolate(frame, [0, 10], [0.9, 0], {extrapolateRight: 'clamp'});
  const head = spring({frame: frame - 70, fps, config: springs.snappy});
  const words = data.headline.split(' ');

  return (
    <AbsoluteFill style={{background: theme.bg}}>
      {/* çapraz bölünmüş takım renkleri */}
      <AbsoluteFill style={{background: `linear-gradient(115deg, ${home.colors.primary}cc 0%, ${home.colors.primary}33 49.6%, transparent 49.7%)`}} />
      <AbsoluteFill style={{background: `linear-gradient(115deg, transparent 50.3%, ${away.colors.primary}33 50.4%, ${away.colors.primary}cc 100%)`}} />
      <AbsoluteFill style={{background: 'radial-gradient(800px 900px at 50% 50%, transparent 30%, rgba(7,9,15,0.75) 100%)'}} />

      {lg && <div style={{position: 'absolute', top: 30, width: '100%', textAlign: 'center'}}><LeagueBadge data={data} height={125} /></div>}
      <div style={{position: 'absolute', top: lg ? 235 : 150, width: '100%', textAlign: 'center', fontFamily: theme.fontDisplay, fontSize: 40, letterSpacing: 8, color: theme.muted}}>
        {lg ? roundLabel(data.meta) : `${data.meta.competition.toLocaleUpperCase('tr-TR')} · ${data.meta.round}. HAFTA`}
      </div>

      <div style={{position: 'absolute', top: 420, width: '100%', display: 'flex', justifyContent: 'space-between', padding: '0 50px'}}>
        <Side team={home} side="left" delay={4} rep={data.meta.represent === 'home' ? lg?.accent : undefined} />
        <Side team={away} side="right" delay={8} rep={data.meta.represent === 'away' ? lg?.accent : undefined} />
      </div>

      <div style={{position: 'absolute', top: 820, width: '100%', textAlign: 'center', fontFamily: theme.fontDisplay, fontSize: 330, lineHeight: 1, color: theme.text, transform: `scale(${scoreS})`, textShadow: `0 0 80px ${theme.gold}88`}}>
        {home.score}<span style={{color: theme.gold}}>-</span>{away.score}
      </div>

      <div style={{position: 'absolute', top: 1260, width: '100%', padding: '0 70px', textAlign: 'center', fontFamily: theme.fontDisplay, fontSize: 96, lineHeight: 1.1, color: theme.text, opacity: Math.min(1, head * 2), transform: `translateY(${(1 - head) * 60}px)`}}>
        {words.map((w, i) => {
          const ws = spring({frame: frame - 76 - i * 4, fps, config: springs.snappy});
          return (
            <span key={i} style={{display: 'inline-block', marginRight: 22, opacity: ws, transform: `translateY(${(1 - ws) * 30}px)`, color: i === words.length - 1 ? theme.gold : theme.text}}>
              {w.toLocaleUpperCase('tr-TR')}
            </span>
          );
        })}
      </div>
      <AbsoluteFill style={{background: '#fff', opacity: flash}} />
    </AbsoluteFill>
  );
};
