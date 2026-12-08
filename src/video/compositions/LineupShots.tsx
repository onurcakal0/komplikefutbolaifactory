import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import type {MatchAnalysis} from '../../schemas/match';
import type {Timeline} from '../../schemas/timeline';
import {LeagueFrame} from '../components/LeagueBadge';
import {Captions} from '../components/Captions';
import {keyStatPages, rakamSides, yorumVar} from '../lib/players';
import {RakamScene} from '../scenes/RakamScene';
import {PitchStatsScene} from '../scenes/PitchStatsScene';
import {AttackScene} from '../scenes/AttackScene';
import {CtaScene} from '../scenes/CtaScene';
import {HookScene} from '../scenes/HookScene';
import {KeyStatsScene} from '../scenes/KeyStatsScene';
import {LineupScene} from '../scenes/LineupScene';
import {PerformanceScene} from '../scenes/PerformanceScene';

export type SceneDef = {id: string; frames: number; render: () => React.ReactNode};

/** Sahne sırası veriden türer. `frames` timeline yoksa varsayılan süre. */
export function sceneList(d: MatchAnalysis): SceneDef[] {
  return [
    {id: 'hook', frames: 180, render: () => <HookScene data={d} />},
    {id: 'lineup-home', frames: 300, render: () => <LineupScene data={d} side="home" />},
    {id: 'lineup-away', frames: 300, render: () => <LineupScene data={d} side="away" />},
    {id: 'attack-home', frames: 480, render: () => <AttackScene data={d} side="home" />},
    {id: 'attack-away', frames: 480, render: () => <AttackScene data={d} side="away" />},
    ...(yorumVar(d)
      ? rakamSides(d).map((side) => ({id: `rakam-${side}`, frames: 900, render: () => <RakamScene data={d} side={side} />}))
      : [
          ...Array.from({length: keyStatPages(d)}, (_, i) => ({id: `keystats-${i}`, frames: 420, render: () => <KeyStatsScene data={d} page={i} />})),
          ...rakamSides(d).map((side) => ({id: `pitchstats-${side}`, frames: 480, render: () => <PitchStatsScene data={d} side={side} />})),
        ]),
    {id: 'mvp', frames: 360, render: () => <PerformanceScene data={d} />},
    {id: 'cta', frames: 240, render: () => <CtaScene data={d} />},
  ];
}

const framesOf = (d: MatchAnalysis, tl?: Timeline) => sceneList(d).map((s) => tl?.scenes.find((t) => t.id === s.id)?.frames ?? s.frames);
export const totalFrames = (d: MatchAnalysis, tl?: Timeline) => framesOf(d, tl).reduce((a, b) => a + b, 0);

export const LineupShots: React.FC<{data: MatchAnalysis; timeline?: Timeline}> = ({data, timeline}) => {
  const scenes = sceneList(data);
  const frames = framesOf(data, timeline);
  let from = 0;
  return (
    <AbsoluteFill>
      {scenes.map((s, i) => {
        const start = from;
        from += frames[i];
        const t = timeline?.scenes.find((x) => x.id === s.id);
        return (
          <Sequence key={s.id} from={start} durationInFrames={frames[i]}>
            {s.render()}
            {t && t.words.length > 0 && <Captions words={t.words} />}
            {t?.audio && <Audio src={staticFile(t.audio)} />}
          </Sequence>
        );
      })}
      <LeagueFrame data={data} />
    </AbsoluteFill>
  );
};
