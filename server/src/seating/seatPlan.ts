/**
 * Who sits where: one pure pass over the layout and the agents.
 *
 * An agent of a project with an Area sits only in that Area; when its seats are
 * all taken it stands on a tile there, so a full Area shows. An agent of any
 * other project takes a seat in no Area, else a lounge one (at no work desk),
 * else a desk of an Area no project has, else stands outside the projects' Areas.
 * A seat the user picked by hand is kept wherever it is.
 */

import { planDeskEquipment } from '../../../core/src/layout/deskEquipment.js';
import {
  type FurnitureCatalog,
  getWalkableTiles,
  layoutToSeats,
  type OfficeLayout,
  pairWorkstations,
  type TilePos,
  walkGrid,
} from '../../../core/src/layout/index.js';
import { areaAt } from '../mcp/seatPlace.js';

interface FloorSeat {
  tile: TilePos;
  area: string | null;
  /** Faces a work desk. */
  desk: boolean;
  /** Has a workstation (or gets one, at a work desk). */
  equipped: boolean;
  /** The user has a PC shell open at its workstation. */
  shell: boolean;
}

/** The layout as seating sees it. */
export interface Floor {
  seats: Map<string, FloorSeat>;
  standing: Array<{ tile: TilePos; area: string | null }>;
  /** The labels of the Areas painted on it. */
  areas: Set<string>;
}

export function floorOf(
  layout: OfficeLayout,
  catalog: FurnitureCatalog,
  shellPieces: Iterable<string> = [],
): Floor {
  const shells = new Set(shellPieces);
  const places = layoutToSeats(catalog, layout.furniture, layout);
  const pairs = pairWorkstations(catalog, places, layout.furniture);
  const { deskSeats } = planDeskEquipment(catalog, places, layout.furniture, new Set());
  const seats: Floor['seats'] = new Map();
  const seatTiles = new Set<string>();
  for (const [id, seat] of places) {
    const tile = { col: seat.seatCol, row: seat.seatRow };
    const piece = pairs.get(id);
    seatTiles.add(`${tile.col},${tile.row}`);
    seats.set(id, {
      tile,
      area: areaAt(layout, tile),
      desk: deskSeats.has(id),
      equipped: piece !== undefined || deskSeats.has(id),
      shell: piece !== undefined && shells.has(piece),
    });
  }
  const { tileMap, blockedTiles } = walkGrid(catalog, layout);
  const standing = getWalkableTiles(tileMap, blockedTiles)
    .filter((tile) => !seatTiles.has(`${tile.col},${tile.row}`))
    .map((tile) => ({ tile, area: areaAt(layout, tile) }));
  const areas = new Set((layout.areaTiles ?? []).filter((a): a is string => typeof a === 'string'));
  return { seats, standing, areas };
}

/** Where an agent is: in a seat, or standing for want of one. */
export type Placement = { seatId: string; byHand?: boolean } | { stand: TilePos };

export interface Person {
  id: number;
  /** The Areas of its project (a Teammate's: its Lead's); none = it has no Area. */
  areas: readonly string[];
  leadId?: number;
  /** Where it is now, if it was placed. */
  at?: Placement;
  /** Seats it asks for, best first; `byHand` ones are given in any Area. */
  wants?: ReadonlyArray<{ seatId: string; byHand?: boolean }>;
}

/**
 * Place everyone. Whoever has a seat that still suits keeps it; the rest are
 * seated in the order given, and `reserved` seats (of agents about to come
 * back) are left free. `projectAreas` = the Areas that are some project's.
 */
export function planSeats(
  floor: Floor,
  people: readonly Person[],
  opts: { projectAreas: ReadonlySet<string>; reserved?: ReadonlySet<string> },
): Map<number, Placement> {
  const placed = new Map<number, Placement>();
  const taken = new Set<string>();
  const suits = (person: Person, seat: FloorSeat): boolean =>
    person.areas.length > 0
      ? seat.area !== null && person.areas.includes(seat.area)
      : seat.area === null || !seat.desk || !opts.projectAreas.has(seat.area);
  const sit = (person: Person, seatId: string, byHand?: boolean): void => {
    taken.add(seatId);
    placed.set(person.id, { seatId, ...(byHand ? { byHand } : {}) });
  };
  const free = (person: Person, want: { seatId: string; byHand?: boolean }): boolean => {
    const seat = floor.seats.get(want.seatId);
    return !!seat && !taken.has(want.seatId) && (want.byHand === true || suits(person, seat));
  };

  for (const person of people) {
    if (person.at && 'seatId' in person.at && free(person, person.at)) {
      sit(person, person.at.seatId, person.at.byHand);
    }
  }
  for (const person of people) {
    if (placed.has(person.id)) continue;
    const want = person.wants?.find((w) => free(person, w));
    if (want) sit(person, want.seatId, want.byHand);
  }
  for (const person of people) {
    if (placed.has(person.id)) continue;
    const seatId = pickSeat(person);
    if (seatId !== undefined) sit(person, seatId);
  }
  for (const person of people) {
    if (placed.has(person.id)) continue;
    const spot = standingSpot(person);
    if (spot) placed.set(person.id, { stand: spot });
  }
  return placed;

  function pickSeat(person: Person): string | undefined {
    const open = [...floor.seats].filter(
      ([id, seat]) => !taken.has(id) && !opts.reserved?.has(id) && suits(person, seat),
    );
    const tiers =
      person.areas.length > 0
        ? [open]
        : [
            open.filter(([, s]) => s.area === null),
            open.filter(([, s]) => !s.desk),
            open.filter(([, s]) => s.desk),
          ];
    const tier = tiers.find((t) => t.length > 0) ?? [];
    const quiet = orAll(tier, (s) => !s.shell);
    const lead = tileOf(person.leadId);
    if (lead) {
      return [...quiet].sort(([, a], [, b]) => steps(a.tile, lead) - steps(b.tile, lead))[0]?.[0];
    }
    return orAll(quiet, (s) => s.equipped)[0]?.[0];
  }

  function tileOf(id: number | undefined): TilePos | undefined {
    const at = id === undefined ? undefined : placed.get(id);
    if (!at) return undefined;
    return 'seatId' in at ? floor.seats.get(at.seatId)?.tile : at.stand;
  }

  function standingSpot(person: Person): TilePos | undefined {
    const own = floor.standing.filter(({ area }) =>
      person.areas.length > 0
        ? area !== null && person.areas.includes(area)
        : area === null || !opts.projectAreas.has(area),
    );
    const tiles = (own.length > 0 ? own : floor.standing).map((s) => s.tile);
    const others = [...placed.values()].flatMap((p) => ('stand' in p ? [p.stand] : []));
    const isFree = (t: TilePos): boolean => others.every((o) => apart(o, t) > 0);
    const now = person.at && 'stand' in person.at ? person.at.stand : undefined;
    if (now && isFree(now) && tiles.some((t) => apart(t, now) === 0)) return now;
    // From the middle outwards, away from the others and the seats while there is room.
    const mid = {
      col: tiles.reduce((sum, t) => sum + t.col, 0) / tiles.length,
      row: tiles.reduce((sum, t) => sum + t.row, 0) / tiles.length,
    };
    const byMiddle = [...tiles].sort((a, b) => steps(a, mid) - steps(b, mid));
    const roomy = byMiddle.filter((t) => others.every((o) => apart(o, t) >= 2));
    const seats = [...floor.seats.values()].map((s) => s.tile);
    return (
      roomy.find((t) => seats.every((s) => apart(s, t) >= 2)) ??
      roomy[0] ??
      byMiddle.find(isFree) ??
      byMiddle[0]
    );
  }
}

/** The entries that pass, or all of them when none does. */
function orAll(
  entries: Array<[string, FloorSeat]>,
  test: (seat: FloorSeat) => boolean,
): Array<[string, FloorSeat]> {
  const passing = entries.filter(([, seat]) => test(seat));
  return passing.length > 0 ? passing : entries;
}

const steps = (a: TilePos, b: TilePos): number => Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
const apart = (a: TilePos, b: TilePos): number =>
  Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row));
