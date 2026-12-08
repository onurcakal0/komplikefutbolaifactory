import React from 'react';
import {AbsoluteFill, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {MatchAnalysis, Side} from '../../schemas/match';
import {onDark} from '../../shared/teams';
import {Background} from '../components/Background';
import {Pitch} from '../components/pitch/Pitch';
import {StatIcon} from '../components/StatIcon';
import type {IconKind} from '../lib/statKind';
import {PITCH_H as H, PITCH_W as W} from '../lib/pitchCoords';
import {pitchStats} from '../lib/players';
import {springs, theme} from '../theme/tokens';

/** Deterministik sahte rastgele (render'lar arası aynı konumlar). */
const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const pop = (f: number, at: number, fps: number) => spring({frame: f - at, fps, config: springs.bouncy});
const cap = (v: number, max = 30) => Math.max(0, Math.min(max, Math.round(v)));
const CX = W / 2;

type VizProps = {value: number; color: string; f: number; fps: number};

/** Topla oynama: takımın hâkim olduğu bölge sahanın kendi yarısından yukarı doğru dolar. */
const Possession: React.FC<VizProps> = ({value, color, f, fps}) => {
  const p = spring({frame: f - 6, fps, config: springs.smooth, durationInFrames: 50});
  const h = (value / 100) * H * p;
  const y = H - h;
  return (
    <g>
      <rect x={0} y={y} width={W} height={h} fill={color} opacity={0.38} />
      <path d={`M0 ${y}H${W}`} stroke={color} strokeWidth={10} filter="url(#glow)" />
      {Array.from({length: 7}).map((_, i) => {
        const x1 = 70 + rnd(i + 1) * 540;
        const x2 = 70 + rnd(i + 20) * 540;
        const yy1 = H - 60 - rnd(i + 40) * Math.max(40, h - 90);
        const yy2 = H - 60 - rnd(i + 60) * Math.max(40, h - 90);
        const t = interpolate(f, [20 + i * 6, 40 + i * 6], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return (
          <g key={i} opacity={h > 120 ? 0.9 : 0}>
            <path d={`M${x1} ${yy1}L${x2} ${yy2}`} pathLength={1} strokeDasharray={1} strokeDashoffset={t} stroke="#fff" strokeWidth={5} strokeLinecap="round" />
            <circle cx={x1} cy={yy1} r={11} fill="#fff" />
            <circle cx={x2} cy={yy2} r={11} fill="#fff" opacity={1 - t} />
          </g>
        );
      })}
      <text x={CX} y={H / 2 + 30} textAnchor="middle" fontSize={190} fontWeight={900} fill="#fff" fontFamily={theme.fontDisplay} stroke="#000" strokeWidth={8} paintOrder="stroke" opacity={0.95}>
        %{Math.round(value * p)}
      </text>
    </g>
  );
};

/** Şut / isabetli şut: ceza sahası önünden kaleye giden toplar. */
const Shots: React.FC<VizProps & {onTarget?: boolean}> = ({value, color, f, fps, onTarget}) => {
  const n = cap(value);
  return (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const x = 90 + rnd(i + 3) * 500;
        const y = 150 + rnd(i + 11) * 430;
        const at = 10 + (i * 55) / Math.max(n, 1);
        const t = interpolate(f, [at, at + 14], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        const tx = CX + (rnd(i + 31) - 0.5) * 120;
        const bx = x + (tx - x) * t;
        const by = y + (-8 - y) * t;
        return (
          <g key={i}>
            <path d={`M${x} ${y}L${bx} ${by}`} stroke={color} strokeWidth={onTarget ? 6 : 4} opacity={onTarget ? 0.8 : 0.45} strokeLinecap="round" />
            <circle cx={t < 1 ? bx : tx} cy={t < 1 ? by : -4} r={t < 1 ? 15 : 11} fill="#fff" stroke={color} strokeWidth={5} />
          </g>
        );
      })}
    </g>
  );
};

/** Korner: üst köşe bayraklarından ceza sahasına kavisli ortalar. */
const Corners: React.FC<VizProps> = ({value, color, f, fps}) => {
  const n = cap(value, 16);
  const flag = (x: number, dir: number) => (
    <g transform={`translate(${x} 8)`}>
      <path d="M0 0V-70" stroke="#fff" strokeWidth={6} />
      <path d={`M0 -70l${44 * dir} 16l${-44 * dir} 18z`} fill={color} stroke="#fff" strokeWidth={3} />
    </g>
  );
  return (
    <g>
      {flag(12, 1)}
      {flag(W - 12, -1)}
      {Array.from({length: n}).map((_, i) => {
        const left = i % 2 === 0;
        const sx = left ? 22 : W - 22;
        const ex = CX + (rnd(i + 5) - 0.5) * 260;
        const ey = 90 + rnd(i + 9) * 90;
        const at = 12 + (i * 60) / Math.max(n, 1);
        const t = interpolate(f, [at, at + 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        const cxp = left ? 120 : W - 120;
        const qx = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cxp + t * t * ex;
        const qy = (1 - t) * (1 - t) * 20 + 2 * (1 - t) * t * 360 + t * t * ey;
        return (
          <g key={i}>
            <path d={`M${sx} 20Q${cxp} 360 ${ex} ${ey}`} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t} stroke={color} strokeWidth={5} fill="none" opacity={0.75} strokeLinecap="round" />
            <circle cx={qx} cy={qy} r={13} fill="#fff" stroke={color} strokeWidth={4} />
          </g>
        );
      })}
    </g>
  );
};

/** Faul: sahanın her yerinde yanıp sönen sarı ünlemler. */
const Fouls: React.FC<VizProps> = ({value, f, fps}) => {
  const n = cap(value, 28);
  return (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const x = 70 + rnd(i + 2) * 540;
        const y = 90 + rnd(i + 17) * 870;
        const s = pop(f, 8 + (i * 55) / Math.max(n, 1), fps);
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            <circle r={30} fill={theme.gold} stroke="#fff" strokeWidth={4} />
            <text y={14} textAnchor="middle" fontSize={44} fontWeight={900} fill="#111" fontFamily={theme.fontDisplay}>!</text>
          </g>
        );
      })}
    </g>
  );
};

/** Ofsayt: ofsayt çizgisi + çizgiyi aşan bayraklı oyuncular. */
const Offsides: React.FC<VizProps> = ({value, color, f, fps}) => {
  const n = cap(value, 14);
  const lineY = 250;
  const t = interpolate(f, [4, 26], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <g>
      <path d={`M0 ${lineY}H${W * t}`} stroke="#fff" strokeWidth={6} strokeDasharray="22 14" filter="url(#glow)" />
      {Array.from({length: 5}).map((_, i) => (
        <circle key={i} cx={70 + i * 135} cy={lineY + 70} r={16} fill="#8A93A6" opacity={0.8} />
      ))}
      {Array.from({length: n}).map((_, i) => {
        const x = 50 + ((i + 0.5) / n) * (W - 100);
        const y = lineY - 50 - rnd(i + 4) * 130;
        const s = pop(f, 18 + (i * 50) / Math.max(n, 1), fps);
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            <circle r={18} fill={color} stroke="#fff" strokeWidth={4} />
            <path d="M0 -18V-62" stroke="#fff" strokeWidth={5} />
            <path d="M0 -62l34 11l-34 11z" fill={theme.gold} />
          </g>
        );
      })}
    </g>
  );
};

/** Büyük fırsat: ceza sahası içinde patlayan yıldızlar. */
const Chances: React.FC<VizProps> = ({value, f, fps}) => {
  const n = cap(value, 14);
  return (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const x = CX + (rnd(i + 8) - 0.5) * 340;
        const y = 50 + rnd(i + 21) * 220;
        const s = pop(f, 10 + (i * 55) / Math.max(n, 1), fps);
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${s * 1.5})`}>
            <path d="M0 -26l8 18 20 2-15 13 5 20-18-10-18 10 5-20-15-13 20-2z" fill={theme.gold} stroke="#fff" strokeWidth={3} filter="url(#glow)" />
          </g>
        );
      })}
    </g>
  );
};

/** xG: ceza sahasında kızaran tehlike bölgesi. */
const Xg: React.FC<VizProps> = ({value, color, f, fps}) => {
  const k = Math.min(1, value / 3) * spring({frame: f - 6, fps, config: springs.smooth, durationInFrames: 50});
  return (
    <g>
      <defs>
        <radialGradient id="xgHeat" cx="50%" cy="0%" r="75%">
          <stop offset="0%" stopColor={theme.danger} stopOpacity={0.95} />
          <stop offset="55%" stopColor={theme.gold} stopOpacity={0.55} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={CX} cy={40} rx={120 + k * 300} ry={120 + k * 330} fill="url(#xgHeat)" />
    </g>
  );
};

const VIZ: Partial<Record<IconKind, React.FC<VizProps>>> = {
  possession: Possession,
  shot: Shots,
  shotOn: (p) => <Shots {...p} onTarget />,
  corner: Corners,
  foul: Fouls,
  offside: Offsides,
  chance: Chances,
  xg: Xg,
};

const TITLE: Partial<Record<IconKind, string>> = {
  possession: 'TOPLA OYNAMA',
  shot: 'TOPLAM ŞUT',
  shotOn: 'İSABETLİ ŞUT',
  corner: 'KORNER',
  foul: 'FAUL',
  offside: 'OFSAYT',
  chance: 'BÜYÜK FIRSAT',
  xg: 'BEKLENEN GOL',
};

export const PitchStatsScene: React.FC<{data: MatchAnalysis; side: Side; only?: ReturnType<typeof pitchStats>}> = ({data, side, only}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const team = data.teams[side];
  const other = data.teams[side === 'home' ? 'away' : 'home'];
  const same = team.colors.primary.toLowerCase() === other.colors.primary.toLowerCase();
  const color = onDark(side === 'away' && same ? team.colors.secondary : team.colors.primary);
  const stats = only ?? pitchStats(data);
  const seg = durationInFrames / stats.length;
  const idx = Math.min(stats.length - 1, Math.floor(frame / seg));
  const head = spring({frame: frame - 3, fps, config: springs.snappy});

  return (
    <AbsoluteFill>
      <Background accent={color} />
      <div style={{position: 'absolute', top: 80, left: 0, right: 0, textAlign: 'center', fontFamily: theme.fontDisplay, opacity: head, transform: `translateY(${(1 - head) * -50}px)`}}>
        <div style={{fontSize: 40, letterSpacing: 8, color: theme.muted}}>{data.statComments?.[side]?.trim() ? 'ANALİST YORUMU' : 'SAHADA'} · {team.short}</div>
        {stats.map((k, i) => {
          const v = k[side];
          return (
            <Sequence key={i} from={Math.round(i * seg)} durationInFrames={Math.round(seg)} layout="none">
              <StatHead label={TITLE[k.icon] ?? k.label.toLocaleUpperCase('tr-TR')} icon={k.icon} value={v} decimals={k.decimals} pct={k.icon === 'possession'} color={color} hidden={i !== idx} />
            </Sequence>
          );
        })}
      </div>
      <div style={{position: 'absolute', top: 430, left: 30, right: 30, height: 1250}}>
        <Pitch drawLines={false} dim={0.15}>
          {stats.map((k, i) => {
            const Viz = VIZ[k.icon];
            if (!Viz) return null;
            return (
              <Sequence key={i} from={Math.round(i * seg)} durationInFrames={Math.round(seg)} layout="none">
                <VizFrame Viz={Viz} value={k[side]} color={color} />
              </Sequence>
            );
          })}
        </Pitch>
      </div>
    </AbsoluteFill>
  );
};

const VizFrame: React.FC<{Viz: React.FC<VizProps>; value: number; color: string}> = ({Viz, value, color}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <Viz value={value} color={color} f={f} fps={fps} />;
};

const StatHead: React.FC<{label: string; icon: IconKind; value: number; decimals: number; pct: boolean; color: string; hidden: boolean}> = ({label, icon, value, decimals, pct, color}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: f - 2, fps, config: springs.smooth, durationInFrames: 40});
  const e = spring({frame: f, fps, config: springs.snappy});
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 56, opacity: Math.min(1, e * 2), transform: `scale(${0.9 + 0.1 * e})`}}>
      <div style={{display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 24}}>
        <StatIcon kind={icon} color={theme.gold} size={72} />
        <span style={{fontSize: 56, letterSpacing: 6, color: theme.text}}>{label}</span>
      </div>
      <div style={{fontSize: 170, color, lineHeight: 1.05, textShadow: `0 0 40px ${color}88`}}>
        {pct ? '%' : ''}
        {(value * p).toFixed(decimals)}
      </div>
    </div>
  );
};
