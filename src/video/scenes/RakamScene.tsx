import React from 'react';
import {AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {MatchAnalysis, Side} from '../../schemas/match';
import {Background} from '../components/Background';
import {commentStats, keyStatPages, rakamFirstSide, TABLE_PAGE_FRAMES} from '../lib/players';
import {springs, theme} from '../theme/tokens';
import {KeyStatsScene} from './KeyStatsScene';
import {PitchStatsScene} from './PitchStatsScene';

/**
 * Analist yorumu okunurken: ilk rakam sahnesinde tablo sayfaları ~5,5 sn'şer döner,
 * ardından yorumla ilgili saha görselleri gelir; yorum bitince video kalan sahnelerle sürer.
 */
export const RakamScene: React.FC<{data: MatchAnalysis; side: Side}> = ({data, side}) => {
  const {durationInFrames} = useVideoConfig();
  const pages = keyStatPages(data);
  const tableFrames = rakamFirstSide(data) === side ? Math.min(pages * TABLE_PAGE_FRAMES, durationInFrames - 120) : 0;
  const stats = commentStats(data, side);
  const rest = durationInFrames - tableFrames;
  return (
    <AbsoluteFill>
      {Array.from({length: tableFrames > 0 ? pages : 0}).map((_, i) => (
        <Sequence key={i} from={i * TABLE_PAGE_FRAMES} durationInFrames={Math.min(TABLE_PAGE_FRAMES, tableFrames - i * TABLE_PAGE_FRAMES)} layout="none">
          <KeyStatsScene data={data} page={i} />
        </Sequence>
      ))}
      {rest > 0 && (
        <Sequence from={tableFrames} durationInFrames={rest} layout="none">
          {stats.length > 0 ? <PitchStatsScene data={data} side={side} only={stats} /> : <CommentCard data={data} side={side} />}
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

const CommentCard: React.FC<{data: MatchAnalysis; side: Side}> = ({data, side}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - 3, fps, config: springs.bouncy});
  return (
    <AbsoluteFill>
      <Background accent={theme.gold} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', fontFamily: theme.fontDisplay, transform: `scale(${0.85 + 0.15 * s})`, opacity: s}}>
        <div style={{fontSize: 52, letterSpacing: 10, color: theme.muted}}>ANALİST YORUMU</div>
        <div style={{fontSize: 150, color: theme.text, textAlign: 'center', lineHeight: 1.05, marginTop: 20}}>{data.teams[side].name.toLocaleUpperCase('tr-TR')}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
