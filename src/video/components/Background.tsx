import React from 'react';
import {AbsoluteFill} from 'remotion';
import {theme} from '../theme/tokens';

export const Background: React.FC<{accent?: string}> = ({accent = theme.neon}) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(900px 700px at 50% 8%, ${accent}22, transparent 70%), linear-gradient(180deg, ${theme.bgSoft}, ${theme.bg})`,
    }}
  />
);
