import React from 'react';

import {iconFor, type IconKind} from '../lib/statKind';
export {iconFor};
export type {IconKind};

/** 64x64 çizgi ikon seti (stroke = verilen renk). */
export const StatIcon: React.FC<{kind: IconKind; color: string; size?: number}> = ({kind, color, size = 64}) => {
  const p = {fill: 'none', stroke: color, strokeWidth: 4.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  let g: React.ReactNode;
  switch (kind) {
    case 'xg': // hedef + merkez
      g = <><circle cx="32" cy="32" r="24" {...p} /><circle cx="32" cy="32" r="14" {...p} /><circle cx="32" cy="32" r="3" fill={color} /></>; break;
    case 'shotOn': // kale + top
      g = <><path d="M8 52V16h48v36" {...p} /><path d="M8 28h48M8 40h48M24 16v36M40 16v36" {...p} opacity={0.4} /><circle cx="32" cy="34" r="8" fill={color} /></>; break;
    case 'shot': // top + hareket çizgileri
      g = <><circle cx="40" cy="32" r="14" {...p} /><path d="M6 22h14M2 32h18M6 42h14" {...p} /></>; break;
    case 'possession': // pasta dilimi
      g = <><circle cx="32" cy="32" r="24" {...p} /><path d="M32 32V8M32 32l20 12" {...p} /></>; break;
    case 'pass': // iki ok
      g = <><path d="M8 24h42M40 14l10 10-10 10" {...p} /><path d="M56 42H14M24 32L14 42l10 10" {...p} /></>; break;
    case 'accuracy': // onay işareti çember içinde
      g = <><circle cx="32" cy="32" r="24" {...p} /><path d="M20 33l9 9 16-18" {...p} /></>; break;
    case 'corner': // köşe bayrağı
      g = <><path d="M18 58V8" {...p} /><path d="M18 10l30 10-30 12" fill={color} stroke={color} strokeWidth={3} strokeLinejoin="round" /><path d="M8 58h20" {...p} /></>; break;
    case 'foul': // düdük
      g = <><circle cx="24" cy="38" r="16" {...p} /><path d="M38 28l20-10M24 22V12" {...p} /><circle cx="24" cy="38" r="4" fill={color} /></>; break;
    case 'offside': // yan hakem bayrağı
      g = <><path d="M20 58V10" {...p} /><path d="M20 10h34v24H20" fill={color} opacity={0.85} stroke={color} strokeWidth={3} /><path d="M20 10l34 24M54 10L20 34" stroke="#0a0a0a" strokeWidth={3} opacity={0.5} /></>; break;
    case 'chance': // yıldız
      g = <path d="M32 6l7.5 17 18.5 1.8-14 12.3 4.2 18.2L32 45.6 15.8 55.3 20 37.1 6 24.8 24.5 23z" {...p} fill={color} fillOpacity={0.25} />; break;
    case 'save': // eldiven / kalkan
      g = <><path d="M32 6l22 8v16c0 14-9 24-22 28C19 54 10 44 10 30V14z" {...p} /><path d="M22 32l8 8 14-16" {...p} /></>; break;
    case 'loss': // aşağı ok + top
      g = <><circle cx="32" cy="18" r="10" {...p} /><path d="M32 34v22M20 46l12 12 12-12" {...p} /></>; break;
    case 'cross': // kıvrımlı orta
      g = <><path d="M8 54C8 24 28 12 52 14" {...p} /><path d="M42 4l12 10-12 10" {...p} /><circle cx="10" cy="54" r="4" fill={color} /></>; break;
    case 'card': // sarı kart
      g = <rect x="16" y="6" width="32" height="50" rx="5" fill="#FFD23F" stroke="#fff" strokeWidth={3} transform="rotate(8 32 32)" />; break;
    case 'tackle': // kayarak müdahale: iki ters ok
      g = <><path d="M6 44h30l10-12" {...p} /><path d="M58 20H28L18 32" {...p} /><circle cx="50" cy="46" r="6" fill={color} /></>; break;
    case 'steal': // el + top
      g = <><circle cx="32" cy="24" r="12" {...p} /><path d="M12 56c0-12 8-18 20-18s20 6 20 18" {...p} /></>; break;
    case 'duelWon': // kupa/yukarı ok
      g = <><path d="M32 56V12M16 28L32 10l16 18" {...p} /></>; break;
    case 'duelLost': // çarpışma
      g = <><path d="M10 10l44 44M54 10L10 54" {...p} /></>; break;
    case 'dribble': // zigzag çalım
      g = <><path d="M6 52l14-24 12 20 14-32 12 18" {...p} /><circle cx="52" cy="34" r="5" fill={color} /></>; break;
    case 'keypass': // anahtar
      g = <><circle cx="20" cy="32" r="12" {...p} /><path d="M32 32h26M48 32v10M56 32v8" {...p} /></>; break;
    default:
      g = <><circle cx="32" cy="32" r="24" {...p} /><circle cx="32" cy="32" r="6" fill={color} /></>;
  }
  return <svg width={size} height={size} viewBox="0 0 64 64">{g}</svg>;
};
