import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {theme} from '../../theme/tokens';
import {GOAL} from './Pitch';
import type {Shot} from '../../../schemas/match';

const outcomeColor: Record<Shot['outcome'], string> = {
  goal: theme.neon,
  saved: theme.gold,
  post: theme.gold,
  miss: theme.danger,
  blocked: theme.muted,
};

/** Hedef: gol → ağın içi, kurtarış → kale ağzı, auta → direk dışı. Deterministik sapma (index). */
function targetFor(shot: Shot, index: number) {
  const side = index % 2 === 0 ? -1 : 1;
  const hw = GOAL.halfWidth;
  switch (shot.outcome) {
    case 'goal':
      return {x: GOAL.x + side * hw * 0.55, y: -8};
    case 'saved':
      return {x: GOAL.x + side * hw * 0.25, y: 0};
    case 'post':
      return {x: GOAL.x + side * hw, y: 0};
    case 'miss':
      return {x: GOAL.x + side * (hw + 70), y: -30};
    default:
      return {x: GOAL.x + side * hw * 0.3, y: 120};
  }
}

const quad = (a: number, c: number, b: number, t: number) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;

export const ShotArrow: React.FC<{
  shot: Shot;
  index: number;
  fromX: number;
  fromY: number;
  startFrame: number;
  duration?: number;
}> = ({shot, index, fromX, fromY, startFrame, duration = 22}) => {
  const frame = useCurrentFrame();
  const color = outcomeColor[shot.outcome];
  const to = targetFor(shot, index);
  const cxp = (fromX + to.x) / 2 + (index % 2 === 0 ? 40 : -40);
  const cyp = (fromY + to.y) / 2;

  const t = interpolate(frame - startFrame, [0, duration], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  if (frame < startFrame) return null;

  const d = `M${fromX} ${fromY} Q${cxp} ${cyp} ${to.x} ${to.y}`;
  const bx = quad(fromX, cxp, to.x, t);
  const by = quad(fromY, cyp, to.y, t);
  const sinceHit = frame - startFrame - duration;
  const burst = shot.outcome === 'goal' && sinceHit >= 0;
  const burstR = interpolate(sinceHit, [0, 28], [10, 150], {extrapolateRight: 'clamp'});
  const burstO = interpolate(sinceHit, [0, 28], [0.9, 0], {extrapolateRight: 'clamp'});
  const fade = interpolate(sinceHit, [40, 70], [1, 0.22], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <g opacity={fade}>
      {/* parlama katmanı + keskin çizgi */}
      <path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t} fill="none" stroke={color} strokeWidth={16} opacity={0.35} filter="url(#glow)" strokeLinecap="round" />
      <path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" />
      <circle cx={bx} cy={by} r={13} fill="#fff" stroke={color} strokeWidth={4} />
      {burst && (
        <>
          <circle cx={to.x} cy={to.y} r={burstR} fill="none" stroke={color} strokeWidth={8} opacity={burstO} />
          <circle cx={to.x} cy={to.y} r={burstR * 0.5} fill={color} opacity={burstO * 0.5} filter="url(#glow)" />
        </>
      )}
      {sinceHit >= 0 && shot.minute !== undefined && (
        <text x={fromX + (fromX < 340 ? -60 : 60)} y={fromY + 12} textAnchor="middle" fontSize={34} fontWeight={900} fill={color} fontFamily={theme.fontDisplay}>
          {shot.minute}'
        </text>
      )}
    </g>
  );
};
