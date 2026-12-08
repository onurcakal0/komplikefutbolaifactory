import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {springs} from '../theme/tokens';

export const CountUp: React.FC<{to: number; delay?: number; decimals?: number}> = ({to, delay = 0, decimals = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - delay, fps, config: springs.smooth, durationInFrames: 40});
  return <>{(to * p).toFixed(decimals)}</>;
};
