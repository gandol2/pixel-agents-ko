/**
 * The places the server gives agents (standalone): a seat, or a standing tile
 * when the agent's Area is full. OfficeState keeps its own seating for a host
 * that sends none (VS Code); these are the few steps it takes when told.
 */

import type { TilePos } from '../../../../core/src/layout/index.js';
import { parseStandingSpot } from '../../../../core/src/layout/standingSpot.js';
import { TILE_SIZE } from '../../constants.js';
import type { Character, Seat, TileType } from '../types.js';
import { CharacterState, Direction } from '../types.js';
import { updateVisit } from './characters.js';
import type { ExistingAgentMeta } from './existingAgents.js';

/** Make an agent stand on `spot`: it holds no seat until it is given one. */
export function standOn(ch: Character, spot: TilePos): void {
  const at = ch.standing?.stops[0];
  if (at && at.col === spot.col && at.row === spot.row) return;
  ch.standing = {
    stops: [{ col: spot.col, row: spot.row, dir: Direction.DOWN }],
    then: 'stay',
    arrived: false,
    lingerLeft: 0,
  };
}

/** One frame of a standing agent: walk to its tile, and stand there whether it
 *  works or not (its label says which). */
export function updateStanding(
  ch: Character,
  dt: number,
  tileMap: TileType[][],
  blockedTiles: Set<string>,
): void {
  const standing = ch.standing!;
  // Sent somewhere by hand (right-click), it stands there instead.
  const sentTo = standing.arrived ? ch.path[ch.path.length - 1] : undefined;
  if (sentTo) standing.stops[0] = { ...standing.stops[0], col: sentTo.col, row: sentTo.row };
  const stop = standing.stops[0];
  if (ch.tileCol !== stop.col || ch.tileRow !== stop.row) standing.arrived = false;
  if (ch.state === CharacterState.TYPE) ch.state = CharacterState.IDLE;
  if (updateVisit(ch, standing, dt, tileMap, blockedTiles) !== 'lost') return;
  // No way there on foot.
  ch.tileCol = stop.col;
  ch.tileRow = stop.row;
  ch.x = stop.col * TILE_SIZE + TILE_SIZE / 2;
  ch.y = stop.row * TILE_SIZE + TILE_SIZE / 2;
  ch.path = [];
  ch.moveProgress = 0;
}

/**
 * Before a snapshot's places are taken one agent at a time: agents about to
 * move leave their seats first, so two that swap don't block each other. The
 * snapshot's Directory names are taken too (a name can become known later).
 */
export function leaveSeatsForSnapshot(
  os: { characters: ReadonlyMap<number, Character>; seats: ReadonlyMap<string, Seat> },
  meta: Record<number, ExistingAgentMeta>,
  directoryNames: Record<number, string>,
): void {
  for (const ch of os.characters.values()) {
    if (directoryNames[ch.id]) ch.directoryName = directoryNames[ch.id];
    const next = meta[ch.id]?.seatId;
    if (!next || !ch.seatId || next === ch.seatId) continue;
    if (!os.seats.has(next) && !parseStandingSpot(next)) continue;
    const seat = os.seats.get(ch.seatId);
    if (seat) seat.assigned = false;
    ch.seatId = null;
  }
}
