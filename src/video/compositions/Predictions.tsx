import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useVideoConfig} from 'remotion';
import type {Predictions as PredData} from '../../schemas/predictions';
import type {SceneTiming, Timeline} from '../../schemas/timeline';
import {Captions} from '../components/Captions';
import {DisclaimerBar} from '../components/predictions';
import {CouponScene, PredCtaScene, PredIntroScene} from '../scenes/predictionScenes';

/** Sahne listesi: intro (tahmincileri sırayla say) + her tahmincinin kuponu (yalnız en yüksek oran okunur) + kapanış. */
export const predScenes = (d: PredData) => [
  {id: 'intro', frames: 240, render: (t?: SceneTiming) => <PredIntroScene data={d} timing={t} />},
  ...d.predictors.filter((p) => d.picks.some((k) => k.predictorId === p.id)).map((p) => ({id: `kupon-${p.id}`, frames: 360, render: (t?: SceneTiming) => <CouponScene data={d} predictorId={p.id} timing={t} />})),
  {id: 'cta', frames: 240, render: () => <PredCtaScene data={d} />},
];

export const predTotalFrames = (d: PredData, tl?: Timeline) =>
  predScenes(d).reduce((a, s) => a + (tl?.scenes.find((t) => t.id === s.id)?.frames ?? s.frames), 0);

export const PredictionsVideo: React.FC<{data: PredData; timeline?: Timeline}> = ({data, timeline}) => {
  const {fps, durationInFrames} = useVideoConfig();
  let from = 0;
  return (
    <AbsoluteFill>
      {/* fon müziği: konuşmanın altında hafif, başta açılır sonda kısılır */}
      <Audio src={staticFile('sfx/bed.mp3')} loop volume={(f) => 0.13 * interpolate(f, [0, fps, durationInFrames - 2 * fps, durationInFrames], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
      {predScenes(data).map((s) => {
        const t = timeline?.scenes.find((x) => x.id === s.id);
        const frames = t?.frames ?? s.frames;
        const start = from;
        from += frames;
        return (
          <Sequence key={s.id} from={start} durationInFrames={frames}>
            {s.render(t)}
            {t && t.words.length > 0 && <Captions words={t.words} bottom={300} />}
            {t?.audio && <Audio src={staticFile(t.audio)} />}
          </Sequence>
        );
      })}
      <DisclaimerBar text={data.disclaimer} />
    </AbsoluteFill>
  );
};
