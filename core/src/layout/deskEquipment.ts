/**
 * Desk equipment: an employee's chair and workstation come with the employee.
 * A desk seat shows its chair and a workstation while an agent holds it, and
 * neither once it is given up; the desk stays. Chairs and sofas away from a work
 * desk (a lounge's) are never touched.
 *
 * A display-only overlay over the layout: placed pieces are only hidden, issued
 * ones are never added to it, so nothing is saved and the layout editor shows
 * the layout as it is. DOM-free.
 */

import { catalogEntry, type CatalogItem, type FurnitureCatalog } from './catalog.js';
import type { PlacedFurniture } from './types.js';
import { Direction } from './types.js';
import { pairWorkstations, type WorkstationSeat } from './workstations.js';

/** Uid prefixes of issued pieces, followed by their seat's uid. */
export const ISSUED_WORKSTATION_UID_PREFIX = 'auto-workstation:';
export const ISSUED_CHAIR_UID_PREFIX = 'auto-chair:';
/** Uid prefix of a chairless work desk's seat, followed by the desk's uid. */
export const DESK_SEAT_UID_PREFIX = 'auto-seat:';

/** A work desk is a desk at least three tiles long: coffee and side tables are not. */
export function isWorkDesk(entry: CatalogItem): boolean {
  const { footprintW: w, footprintH: h } = entry;
  return entry.isDesk && Math.max(w, h) >= 3 && w * h >= 4;
}

export interface DeskPlan {
  /** Seat uid → the uid of the piece that seat works at (placed or issued). */
  pairs: Map<string, string>;
  /** The seats facing a work desk. */
  deskSeats: Set<string>;
  /** The issued chairs and workstations, to draw beside the layout's furniture. */
  issued: PlacedFurniture[];
  /** The placed chairs and workstations nobody uses, not to be drawn. */
  hidden: Set<string>;
}

/** The orientations of a workstation whose screen a seat facing this way looks at. */
const WORKSTATION_ORIENTATIONS: Record<Direction, readonly string[]> = {
  [Direction.UP]: ['front'],
  [Direction.DOWN]: ['back'],
  [Direction.RIGHT]: ['side', 'right'],
  [Direction.LEFT]: ['left'],
};

/** The orientations of a chair whose sitter faces this way. */
const CHAIR_ORIENTATIONS: Record<Direction, readonly string[]> = {
  [Direction.UP]: ['back'],
  [Direction.DOWN]: ['front'],
  [Direction.RIGHT]: ['side', 'right'],
  [Direction.LEFT]: ['left'],
};

const key = (col: number, row: number): string => `${col},${row}`;

function facingTile(seat: WorkstationSeat): string {
  const dCol = seat.facingDir === Direction.RIGHT ? 1 : seat.facingDir === Direction.LEFT ? -1 : 0;
  const dRow = seat.facingDir === Direction.DOWN ? 1 : seat.facingDir === Direction.UP ? -1 : 0;
  return key(seat.seatCol + dCol, seat.seatRow + dRow);
}

/** The tiles of a footprint's bottom row: what the piece stands on. */
function baseTiles(col: number, row: number, entry: CatalogItem): string[] {
  return Array.from({ length: entry.footprintW }, (_, dc) =>
    key(col + dc, row + entry.footprintH - 1),
  );
}

/** The workstation to issue to a seat facing `facing`, at rest (not an "on" frame). */
function issuableWorkstation(catalog: FurnitureCatalog, facing: Direction): CatalogItem | null {
  const wanted = WORKSTATION_ORIENTATIONS[facing];
  for (const entry of catalog.entries.values()) {
    if (entry.interactive?.agentUse !== 'workstation' || !entry.canPlaceOnSurfaces) continue;
    if (!entry.orientation || !wanted.includes(entry.orientation)) continue;
    const variants = catalog.stateVariants.get(entry.type);
    if (variants && variants.get('off') !== entry.type) continue;
    return entry;
  }
  return null;
}

/** The chair to issue to a chairless desk seat: a one-seat one facing its way. */
function issuableChair(catalog: FurnitureCatalog, facing: Direction): CatalogItem | null {
  const wanted = CHAIR_ORIENTATIONS[facing];
  const chairs = [...catalog.entries.values()].filter(
    (e) => e.category === 'chairs' && e.footprintW === 1,
  );
  return (
    chairs.find((e) => e.orientation && wanted.includes(e.orientation)) ??
    chairs.find((e) => !e.orientation) ??
    null
  );
}

/** Where a workstation stands for a desk seat. */
function spotFor(
  seat: WorkstationSeat,
  entry: CatalogItem,
  deskTiles: ReadonlySet<string>,
): { col: number; row: number } {
  const { seatCol: c, seatRow: r, facingDir } = seat;
  const dCol = facingDir === Direction.RIGHT ? 1 : facingDir === Direction.LEFT ? -1 : 0;
  const dRow = facingDir === Direction.DOWN ? 1 : facingDir === Direction.UP ? -1 : 0;
  // Facing down, the piece stands a tile farther where the desk is deep enough,
  // so it covers less of the agent behind it.
  const depth = facingDir === Direction.DOWN && deskTiles.has(key(c, r + 2)) ? 2 : 1;
  const baseCol = c + dCol * depth - (facingDir === Direction.LEFT ? entry.footprintW - 1 : 0);
  const baseRow = r + dRow * depth;
  return { col: baseCol, row: baseRow - (entry.footprintH - 1) };
}

/** The seat uids of a chair item: its own, then `uid:N` (layoutToSeats). */
function seatsOfChair(uid: string, seats: ReadonlyMap<string, WorkstationSeat>): string[] {
  return [...seats.keys()].filter((id) => id === uid || id.startsWith(`${uid}:`));
}

/**
 * The desk equipment for the seats held now. `keep` = pieces to show whoever
 * sits there (a PC with a live shell).
 */
export function planDeskEquipment(
  catalog: FurnitureCatalog,
  seats: ReadonlyMap<string, WorkstationSeat>,
  furniture: PlacedFurniture[],
  occupied: ReadonlySet<string>,
  keep: ReadonlySet<string> = new Set(),
): DeskPlan {
  // Occupied seats pair with the placed workstations first, then the empty ones.
  const taken = new Map([...seats].filter(([uid]) => occupied.has(uid)));
  const empty = new Map([...seats].filter(([uid]) => !occupied.has(uid)));
  const pairs = pairWorkstations(catalog, taken, furniture);
  const used = new Set(pairs.values());
  const rest = pairWorkstations(
    catalog,
    empty,
    furniture.filter((f) => !used.has(f.uid)),
  );
  for (const [seat, piece] of rest) pairs.set(seat, piece);

  const deskTiles = new Set<string>();
  for (const item of furniture) {
    const entry = catalogEntry(catalog, item.type);
    if (!entry || !isWorkDesk(entry)) continue;
    for (let dr = 0; dr < entry.footprintH; dr++) {
      for (let dc = 0; dc < entry.footprintW; dc++) {
        deskTiles.add(key(item.col + dc, item.row + dr));
      }
    }
  }
  const deskSeats = new Set(
    [...seats].filter(([, seat]) => deskTiles.has(facingTile(seat))).map(([uid]) => uid),
  );

  const hidden = new Set<string>();
  const stoodOn = new Set<string>();
  for (const item of furniture) {
    const entry = catalogEntry(catalog, item.type);
    if (!entry) continue;
    if (entry.category === 'chairs') {
      const own = seatsOfChair(item.uid, seats);
      if (own.length > 0 && own.every((id) => deskSeats.has(id) && !occupied.has(id))) {
        hidden.add(item.uid);
      }
    }
    if (entry.interactive?.agentUse !== 'workstation') continue;
    const base = baseTiles(item.col, item.row, entry);
    if (!used.has(item.uid) && !keep.has(item.uid) && base.some((t) => deskTiles.has(t))) {
      hidden.add(item.uid);
    } else {
      for (const tile of base) stoodOn.add(tile);
    }
  }

  const issued: PlacedFurniture[] = [];
  for (const [seatUid, seat] of [...taken].sort(([a], [b]) => a.localeCompare(b))) {
    if (!deskSeats.has(seatUid)) continue;
    if (seatUid.startsWith(DESK_SEAT_UID_PREFIX)) {
      const chair = issuableChair(catalog, seat.facingDir);
      if (chair) {
        // In the colour of the office's other chairs of this kind.
        const color = furniture.find((f) => f.type === chair.type && f.color)?.color;
        issued.push({
          uid: `${ISSUED_CHAIR_UID_PREFIX}${seatUid}`,
          type: chair.type,
          col: seat.seatCol,
          row: seat.seatRow - (chair.footprintH - 1),
          ...(color ? { color } : {}),
        });
      }
    }
    if (pairs.has(seatUid)) continue;
    const entry = issuableWorkstation(catalog, seat.facingDir);
    if (!entry) continue;
    const spot = spotFor(seat, entry, deskTiles);
    // A workstation already standing there is not doubled.
    const base = baseTiles(spot.col, spot.row, entry);
    if (base.some((tile) => stoodOn.has(tile))) continue;
    for (const tile of base) stoodOn.add(tile);
    const uid = `${ISSUED_WORKSTATION_UID_PREFIX}${seatUid}`;
    issued.push({ uid, type: entry.type, col: spot.col, row: spot.row });
    pairs.set(seatUid, uid);
  }
  return { pairs, deskSeats, issued, hidden };
}
