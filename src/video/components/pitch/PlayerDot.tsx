import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {springs, theme} from '../../theme/tokens';

export const PlayerDot: React.FC<{
  px: number;
  py: number;
  number: number;
  name: string;
  color: string;
  textColor: string;
  delay?: number;
  highlight?: boolean;
  faded?: boolean;
  rating?: number;
}> = ({px, py, number, name, color, textColor, delay = 0, highlight, faded, rating}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - delay, fps, config: springs.bouncy});
  const pulse = highlight ? 1 + 0.06 * Math.sin(frame / 6) : 1;
  const scale = s * pulse;

  return (
    <g transform={`translate(${px} ${py})`} opacity={(faded ? 0.35 : 1) * Math.min(1, s * 2)}>
      <g transform={`scale(${scale})`}>
        {highlight && <circle r={52} fill={theme.neon} opacity={0.25} filter="url(#glow)" />}
        <circle r={36} fill={color} stroke={highlight ? theme.neon : '#fff'} strokeWidth={highlight ? 6 : 4} />
        <text textAnchor="middle" y={13} fontSize={38} fontWeight={900} fill={textColor} fontFamily={theme.fontDisplay}>
          {number}
        </text>
        <g transform="translate(0 66)">
          <rect x={-72} y={-24} width={144} height={36} rx={8} fill="rgba(7,9,15,0.82)" />
          <text textAnchor="middle" y={3} fontSize={26} fontWeight={700} fill={theme.text} fontFamily={theme.font}>
            {name.length > 11 ? name.slice(0, 10) + '.' : name}
          </text>
        </g>
        {rating !== undefined && (
          <g transform="translate(34 -34)">
            <rect x={-26} y={-18} width={52} height={32} rx={10} fill={theme.neon} />
            <text textAnchor="middle" y={8} fontSize={24} fontWeight={900} fill="#07090F" fontFamily={theme.font}>
              {rating.toFixed(1)}
            </text>
          </g>
        )}
      </g>
    </g>
  );
};
