import React from 'react';
import {Composition} from 'remotion';
import {z} from 'zod';
import {MatchAnalysisSchema} from '../schemas/match';
import {TimelineSchema} from '../schemas/timeline';
import {LineupShots, totalFrames} from './compositions/LineupShots';
import {PredictionsSchema} from '../schemas/predictions';
import {PredictionsVideo, predTotalFrames} from './compositions/Predictions';
import {MatchCover, PredictionsCover} from './scenes/Covers';
import sample from '../../data/matches/sample.json';
import predSample from '../../data/predictions/sample.json';

const matchDefault = MatchAnalysisSchema.parse(sample);
const PredPropsSchema = z.object({data: PredictionsSchema, timeline: TimelineSchema.optional()});
const predDefault = PredictionsSchema.parse(predSample);

const PropsSchema = z.object({data: MatchAnalysisSchema, timeline: TimelineSchema.optional()});

export const Root: React.FC = () => (
  <>
  <Composition
    id="LineupShots"
    component={LineupShots}
    schema={PropsSchema}
    width={1080}
    height={1920}
    fps={60}
    durationInFrames={totalFrames(matchDefault)}
    defaultProps={{data: matchDefault} as z.infer<typeof PropsSchema>}
    calculateMetadata={({props}) => ({durationInFrames: totalFrames(props.data, props.timeline)})}
  />
  <Composition
    id="Predictions"
    component={PredictionsVideo}
    schema={PredPropsSchema}
    width={1080}
    height={1920}
    fps={60}
    durationInFrames={predTotalFrames(predDefault)}
    defaultProps={{data: predDefault} as z.infer<typeof PredPropsSchema>}
    calculateMetadata={({props}) => ({durationInFrames: predTotalFrames(props.data, props.timeline)})}
  />
  <Composition id="CoverMatch" component={MatchCover} schema={z.object({data: MatchAnalysisSchema})} width={1080} height={1920} fps={60} durationInFrames={1} defaultProps={{data: matchDefault}} />
  <Composition id="CoverPredictions" component={PredictionsCover} schema={z.object({data: PredictionsSchema})} width={1080} height={1920} fps={60} durationInFrames={1} defaultProps={{data: predDefault}} />
  </>
);
