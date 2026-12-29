/**
 * The seat id of an agent that has no seat: its Area is full, so it stands on a
 * tile there. Sent where a seat id goes (`agentCreated.seatId`,
 * `existingAgents.agentMeta.seatId`), so every office stands it on the same tile.
 */

import type { TilePos } from './types.js';

export const STANDING_SPOT_PREFIX = 'stand:';

export function standingSpotId(tile: TilePos): string {
  return `${STANDING_SPOT_PREFIX}${tile.col},${tile.row}`;
}

/** The tile a standing agent stands on, or null when `seatId` is a seat (or nothing). */
export function parseStandingSpot(seatId: string | null | undefined): TilePos | null {
  if (!seatId?.startsWith(STANDING_SPOT_PREFIX)) return null;
  const match = /^(\d+),(\d+)$/.exec(seatId.slice(STANDING_SPOT_PREFIX.length));
  return match ? { col: Number(match[1]), row: Number(match[2]) } : null;
}

/** The seat `seatId` names, or undefined for a standing agent's tile. */
export function heldSeat(seatId: string | undefined): string | undefined {
  return seatId?.startsWith(STANDING_SPOT_PREFIX) ? undefined : seatId;
}
