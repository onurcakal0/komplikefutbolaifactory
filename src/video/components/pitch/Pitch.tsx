import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {theme} from '../../theme/tokens';
import {PITCH_H, PITCH_W} from '../../lib/pitchCoords';

const W = PITCH_W;
const H = PITCH_H;
const cx = W / 2;

/** Çizgi yolları. pathLength=1 ile "çizilerek açılma" animasyonu yapılır. */
const paths: string[] = [
  `M0 0H${W}V${H}H0Z`, // dış çizgi
  `M0 ${H / 2}H${W}`, // orta çizgi
  `M${cx - 91.5} ${H / 2}a91.5 91.5 0 1 0 183 0a91.5 91.5 0 1 0 -183 0`, // orta yuvarlak
  `M${cx - 201.5} 0V165H${cx + 201.5}V0`, // üst ceza sahası
  `M${cx - 201.5} ${H}V${H - 165}H${cx + 201.5}V${H}`, // alt ceza sahası
  `M${cx - 91.5} 0V55H${cx + 91.5}V0`, // üst 6 pas
  `M${cx - 91.5} ${H}V${H - 55}H${cx + 91.5}V${H}`, // alt 6 pas
  `M${cx - 73} 165a91.5 91.5 0 0 0 146 0`, // üst ceza yayı
  `M${cx - 73} ${H - 165}a91.5 91.5 0 0 1 146 0`, // alt ceza yayı
];

export const GOAL = {x: cx, y: 0, halfWidth: 36.6};

export const Pitch: React.FC<{children?: React.ReactNode; drawLines?: boolean; dim?: number}> = ({
  children,
  drawLines = true,
  dim = 0,
}) => {
  const frame = useCurrentFrame();
  const draw = drawLines ? interpolate(frame, [0, 40], [1, 0], {extrapolateRight: 'clamp'}) : 0;
  const stripes = 10;

  return (
    <svg viewBox={`-30 -50 ${W + 60} ${H + 100}`} width="100%" height="100%" style={{overflow: 'visible'}}>
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect x={0} y={0} width={W} height={H} rx={6} fill={theme.pitchA} />
      {Array.from({length: stripes}).map((_, i) =>
        i % 2 === 0 ? (
          <rect key={i} x={0} y={(H / stripes) * i} width={W} height={H / stripes} fill={theme.pitchB} />
        ) : null,
      )}
      {dim > 0 && <rect x={0} y={0} width={W} height={H} fill="#000" opacity={dim} />}
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={draw}
          fill="none"
          stroke={theme.line}
          strokeWidth={4}
        />
      ))}
      {/* üst kale */}
      <rect x={cx - GOAL.halfWidth} y={-22} width={GOAL.halfWidth * 2} height={22} fill="none" stroke={theme.text} strokeWidth={4} />
      <circle cx={cx} cy={H / 2} r={5} fill={theme.line} />
      {children}
    </svg>
  );
};
