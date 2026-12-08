export const theme = {
  bg: '#07090F',
  bgSoft: '#0E1320',
  text: '#F5F7FA',
  muted: '#8A93A6',
  neon: '#00F5A0',
  danger: '#FF3D71',
  gold: '#FFD23F',
  pitchA: '#0B6B3A',
  pitchB: '#0E7A43',
  line: 'rgba(255,255,255,0.75)',
  font: '"Helvetica Neue", "Inter", Arial, sans-serif',
  fontDisplay: '"Impact", "Arial Narrow Bold", "Helvetica Neue", sans-serif',
} as const;

export const springs = {
  snappy: {damping: 14, stiffness: 180, mass: 0.7},
  bouncy: {damping: 9, stiffness: 150, mass: 0.8},
  smooth: {damping: 200},
} as const;
