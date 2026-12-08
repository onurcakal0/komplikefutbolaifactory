import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {MatchAnalysis} from '../../schemas/match';
import {Background} from '../components/Background';
import {leagueOf} from '../../shared/leagues';
import {springs, theme} from '../theme/tokens';

export const BRAND = {name: 'KOMPLİKE FUTBOL', handle: '@komplikefutbol'};

export const CtaScene: React.FC<{data: MatchAnalysis}> = ({data}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const q = spring({frame: frame - 6, fps, config: springs.bouncy});
  const bubble = spring({frame: frame - 40, fps, config: springs.bouncy});
  const brand = spring({frame: frame - 70, fps, config: springs.snappy});
  const pulse = 1 + 0.05 * Math.sin(frame / 7);

  return (
    <AbsoluteFill>
      <Background accent={leagueOf(data.meta)?.accent ?? theme.neon} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', fontFamily: theme.fontDisplay}}>
        <div style={{fontSize: 44, letterSpacing: 10, color: theme.muted, opacity: q}}>SIRA SENDE</div>
        <div style={{width: 900, marginTop: 30, textAlign: 'center', fontSize: 108, lineHeight: 1.12, color: theme.text, opacity: Math.min(1, q * 2), transform: `scale(${0.85 + 0.15 * q})`}}>
          {data.cta.toLocaleUpperCase('tr-TR')}
        </div>
        {/* yorum balonu */}
        <div style={{marginTop: 90, transform: `scale(${bubble * pulse})`, opacity: bubble}}>
          <svg width={300} height={260} viewBox="0 0 300 260">
            <path d="M40 20h220a30 30 0 0 1 30 30v110a30 30 0 0 1-30 30H150l-60 55v-55H40a30 30 0 0 1-30-30V50a30 30 0 0 1 30-30z" fill={theme.neon} />
            {[100, 150, 200].map((x) => (
              <circle key={x} cx={x} cy={105} r={14} fill="#07090F" />
            ))}
          </svg>
        </div>
        <div style={{marginTop: 30, fontSize: 52, letterSpacing: 6, color: theme.neon, opacity: bubble}}>YORUMLARDA TARTIŞ</div>
        <div style={{position: 'absolute', bottom: 150, textAlign: 'center', opacity: brand, transform: `translateY(${(1 - brand) * 40}px)`}}>
          <div style={{fontSize: 76, color: theme.text}}>{BRAND.name}</div>
          <div style={{fontSize: 44, color: theme.muted, marginTop: 6}}>{BRAND.handle} · TAKİP ET</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
