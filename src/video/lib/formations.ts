import type {LineupPlayer} from '../../schemas/match';
import {pctToSvg} from './pitchCoords';

export type Placed = {player: LineupPlayer; px: number; py: number};

/**
 * Diziliş stringi ("4-2-3-1") + oyuncu grid ("satır:sütun") → SVG konumu.
 * Satır 1 = kaleci (altta), son satır = forvet (üstte).
 * Grid yoksa/uyumsuzsa o satır oyuncuları sırayla yerleştirilir.
 */
export function placeLineup(formation: string, players: LineupPlayer[]): Placed[] {
  const lines = formation.split('-').map(Number);
  const rows = [1, ...lines]; // GK + hatlar
  const rowCount = rows.length;
  const yTop = 17; // forvet hattı (ekran %)
  const yBottom = 90; // kaleci

  return players.map((player) => {
    const [r, c] = player.grid.split(':').map(Number);
    const n = rows[r - 1] ?? 1;
    const yp = yBottom - ((r - 1) / (rowCount - 1)) * (yBottom - yTop);
    const spread = n <= 1 ? 0 : n === 2 ? 40 : n === 3 ? 62 : n === 4 ? 76 : 84;
    const xp = n <= 1 ? 50 : 50 - spread / 2 + ((c - 1) / (n - 1)) * spread;
    return {player, ...pctToSvg(xp, yp)};
  });
}
