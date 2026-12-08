import React from 'react';
import {AbsoluteFill} from 'remotion';
import type {MatchAnalysis, Team} from '../../schemas/match';
import type {Predictions} from '../../schemas/predictions';
import {displayTitle} from '../../shared/coupon';
import {findTeam, onDark} from '../../shared/teams';
import {Background} from '../components/Background';
import {Avatar, DisclaimerBar} from '../components/predictions';
import {leagueOf, roundLabel} from '../../shared/leagues';
import {LeagueBadge, RepTag} from '../components/LeagueBadge';
import {theme} from '../theme/tokens';

const F = theme.fontDisplay;

const Crest: React.FC<{team: Team; rep?: string}> = ({team, rep}) => (
  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', width: 440, fontFamily: F}}>
    <div style={{width: 270, height: 270, borderRadius: 135, background: team.colors.primary, border: `12px solid ${team.colors.secondary}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 120, color: team.colors.secondary, boxShadow: `0 0 80px ${team.colors.primary}`}}>
      {team.short}
    </div>
    <div style={{fontSize: 66, color: theme.text, marginTop: 28, textAlign: 'center', lineHeight: 1.05}}>{team.name.toLocaleUpperCase('tr-TR')}</div>
    {rep && <div style={{position: 'absolute', top: -84, left: 0, right: 0, textAlign: 'center'}}><RepTag color={rep} size={38} /></div>}
  </div>
);

/** Maç analizi kapağı: statik kare (video kapak fotoğrafı). */
export const MatchCover: React.FC<{data: MatchAnalysis}> = ({data}) => {
  const {home, away} = data.teams;
  const words = data.headline.split(' ');
  const lg = leagueOf(data.meta);
  return (
    <AbsoluteFill style={{background: theme.bg}}>
      <AbsoluteFill style={{background: `linear-gradient(115deg, ${home.colors.primary}cc 0%, ${home.colors.primary}33 49.6%, transparent 49.7%)`}} />
      <AbsoluteFill style={{background: `linear-gradient(115deg, transparent 50.3%, ${away.colors.primary}33 50.4%, ${away.colors.primary}cc 100%)`}} />
      <AbsoluteFill style={{background: 'radial-gradient(800px 900px at 50% 50%, transparent 30%, rgba(7,9,15,0.75) 100%)'}} />
      <div style={{position: 'absolute', top: 110, width: '100%', textAlign: 'center', fontFamily: F}}>
        <div style={{fontSize: 52, letterSpacing: 12, color: theme.gold}}>KOMPLİKE FUTBOL</div>
        <div style={{fontSize: 40, letterSpacing: 8, color: theme.muted, marginTop: 14}}>
          {lg ? roundLabel(data.meta) : `${data.meta.competition.toLocaleUpperCase('tr-TR')} · ${data.meta.round}. HAFTA`}
        </div>
        {lg && <div style={{marginTop: 22}}><LeagueBadge data={data} height={120} /></div>}
      </div>
      <div style={{position: 'absolute', top: 360, width: '100%', display: 'flex', justifyContent: 'space-between', padding: '0 50px'}}>
        <Crest team={home} rep={data.meta.represent === 'home' ? lg?.accent : undefined} />
        <Crest team={away} rep={data.meta.represent === 'away' ? lg?.accent : undefined} />
      </div>
      <div style={{position: 'absolute', top: 800, width: '100%', textAlign: 'center', fontFamily: F, fontSize: 380, lineHeight: 1, color: theme.text, textShadow: `0 0 90px ${theme.gold}99`}}>
        {home.score}<span style={{color: theme.gold}}>-</span>{away.score}
      </div>
      <div style={{position: 'absolute', top: 1240, width: '100%', padding: '0 70px', textAlign: 'center', fontFamily: F, fontSize: 104, lineHeight: 1.1}}>
        {words.map((w, i) => (
          <span key={i} style={{display: 'inline-block', marginRight: 24, color: i === words.length - 1 ? theme.gold : theme.text}}>{w.toLocaleUpperCase('tr-TR')}</span>
        ))}
      </div>
      <div style={{position: 'absolute', bottom: 110, width: '100%', textAlign: 'center', fontFamily: F, fontSize: 56, letterSpacing: 10, color: theme.neon}}>MAÇ ANALİZİ</div>
    </AbsoluteFill>
  );
};

/** Haftalık tahmin kapağı. */
export const PredictionsCover: React.FC<{data: Predictions}> = ({data}) => {
  const seen = new Set<string>();
  const matches = data.picks.filter((p) => {
    const k = `${p.match.home}-${p.match.away}`;
    return seen.has(k) ? false : (seen.add(k), true);
  }).slice(0, 7);
  const size = data.predictors.length > 4 ? 170 : data.predictors.length > 3 ? 200 : 230;
  return (
    <AbsoluteFill>
      <Background accent={theme.neon} />
      <AbsoluteFill style={{alignItems: 'center', fontFamily: F}}>
        <div style={{marginTop: 130, fontSize: 52, letterSpacing: 12, color: theme.gold}}>KOMPLİKE FUTBOL</div>
        <div style={{marginTop: 24, width: 960, textAlign: 'center', fontSize: 170, lineHeight: 1.02, color: theme.text, textShadow: `0 0 80px ${theme.neon}66`}}>
          {displayTitle(data)}
        </div>
        <div style={{marginTop: 70, display: 'flex', gap: data.predictors.length > 4 ? 26 : 40}}>
          {data.predictors.map((p) => (
            <div key={p.id} style={{textAlign: 'center'}}>
              <Avatar p={p} size={size} />
              <div style={{fontSize: data.predictors.length > 4 ? 38 : 50, color: theme.text, marginTop: 16}}>{p.name.toLocaleUpperCase('tr-TR')}</div>
            </div>
          ))}
        </div>
        <div style={{marginTop: 80, display: 'flex', flexDirection: 'column', gap: 16}}>
          {matches.map((p, i) => {
            const h = findTeam(p.match.home);
            const a = findTeam(p.match.away);
            return (
              <div key={i} style={{width: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 28, fontSize: 58, color: theme.text, background: 'rgba(255,255,255,0.07)', borderRadius: 24, padding: '14px 0'}}>
                <span style={{color: onDark(h.primary)}}>{h.name.toLocaleUpperCase('tr-TR')}</span>
                <span style={{color: theme.muted, fontSize: 44}}>-</span>
                <span style={{color: onDark(a.primary)}}>{a.name.toLocaleUpperCase('tr-TR')}</span>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      <DisclaimerBar text={data.disclaimer} />
    </AbsoluteFill>
  );
};
