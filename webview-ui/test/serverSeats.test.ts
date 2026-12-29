/**
 * The server's places in the office (engine/serverSeats.ts): two offices told the
 * same places show the same ones, and an agent with no seat stands on its tile,
 * working or not, instead of taking a chair in another Area.
 */

import assert from 'node:assert/strict';

import { beforeAll, test } from 'vitest';

import type { ExistingAgentMeta } from '../src/office/engine/existingAgents.js';
import { reconcileExistingAgents } from '../src/office/engine/existingAgents.js';
import { OfficeState } from '../src/office/engine/officeState.js';
import { leaveSeatsForSnapshot } from '../src/office/engine/serverSeats.js';
import { buildDynamicCatalog } from '../src/office/layout/furnitureCatalog.js';
import type { OfficeLayout } from '../src/office/types.js';
import { CharacterState, TILE_SIZE, TileType } from '../src/office/types.js';

const COLS = 12;
const ROWS = 8;

beforeAll(() => {
  const chair = {
    id: 'CHAIR',
    label: 'CHAIR',
    category: 'chairs',
    width: TILE_SIZE,
    height: TILE_SIZE,
    footprintW: 1,
    footprintH: 1,
    isDesk: false,
  };
  assert.ok(buildDynamicCatalog({ catalog: [chair], sprites: { CHAIR: [['x']] } }));
});

const layout = (): OfficeLayout => ({
  version: 1,
  cols: COLS,
  rows: ROWS,
  tiles: new Array(COLS * ROWS).fill(TileType.FLOOR_1),
  furniture: [1, 3, 8, 10].map((col) => ({ uid: `s${col}`, type: 'CHAIR', col, row: 5 })),
  areaTiles: Array.from({ length: COLS * ROWS }, (_, i) => (i % COLS < 6 ? 'Red' : 'Blue')),
});

function told(os: OfficeState, seats: Record<number, string>): void {
  const meta = Object.fromEntries(
    Object.entries(seats).map(([id, seatId]) => [id, { palette: 0, repeat: 0, seatId }]),
  ) as Record<number, ExistingAgentMeta>;
  const directoryNames = Object.fromEntries(Object.keys(seats).map((id) => [id, 'red']));
  leaveSeatsForSnapshot(os, meta, directoryNames);
  reconcileExistingAgents(os, Object.keys(seats).map(Number), meta, { directoryNames }, true, []);
}

const seatsOf = (os: OfficeState) =>
  [...os.characters.values()].map((c) => [c.id, c.seatId, c.standing?.stops[0].col ?? null]);

function run(os: OfficeState, seconds: number): void {
  for (let t = 0; t < seconds; t += 0.05) os.update(0.05);
}

test('two offices show the places they are told, a swap included', () => {
  const [a, b] = [new OfficeState(layout()), new OfficeState(layout())];
  for (const os of [a, b]) told(os, { 1: 's1', 2: 's3', 3: 'stand:2,2' });
  assert.deepEqual(seatsOf(a), [
    [1, 's1', null],
    [2, 's3', null],
    [3, null, 2],
  ]);
  for (const os of [a, b]) told(os, { 1: 's3', 2: 's1', 3: 'stand:2,2' });
  assert.deepEqual(seatsOf(a), [
    [1, 's3', null],
    [2, 's1', null],
    [3, null, 2],
  ]);
  assert.deepEqual(seatsOf(a), seatsOf(b));
});

test('an agent with no seat stands on its tile, at rest and at work', () => {
  const os = new OfficeState(layout());
  os.addAgent(3, 0, 0, 'stand:2,2', true, 'red');
  const ch = os.characters.get(3)!;
  for (const active of [true, false]) {
    os.setAgentActive(3, active);
    run(os, 60);
    assert.deepEqual([ch.tileCol, ch.tileRow, ch.state], [2, 2, CharacterState.IDLE]);
    assert.equal(ch.isActive, active);
  }
  // The chairs of the other Area stay free, through a layout change too.
  os.rebuildFromLayout(layout());
  assert.equal(ch.seatId, null);
  assert.equal(
    [...os.seats.values()].some((s) => s.assigned),
    false,
  );
});

test('it walks to a seat once given one, and back to a tile when it loses it', () => {
  const os = new OfficeState(layout());
  told(os, { 3: 'stand:2,2' });
  told(os, { 3: 's3' });
  os.setAgentActive(3, true);
  run(os, 5);
  const ch = os.characters.get(3)!;
  assert.deepEqual([ch.tileCol, ch.tileRow, ch.state], [3, 5, CharacterState.TYPE]);
  told(os, { 3: 'stand:4,1' });
  assert.equal(os.seats.get('s3')!.assigned, false);
  run(os, 5);
  assert.deepEqual([ch.tileCol, ch.tileRow, ch.state], [4, 1, CharacterState.IDLE]);
});

test('sent somewhere by hand, it stands there', () => {
  const os = new OfficeState(layout());
  told(os, { 3: 'stand:2,2' });
  run(os, 1);
  assert.ok(os.walkToTile(3, 5, 3));
  run(os, 5);
  const ch = os.characters.get(3)!;
  assert.deepEqual([ch.tileCol, ch.tileRow, ch.state], [5, 3, CharacterState.IDLE]);
});

test('only the agent the user moved is marked in the saved seats', () => {
  const os = new OfficeState(layout());
  told(os, { 1: 's1', 2: 's3' });
  assert.equal(os.getPersistableSeats()[1].moved, undefined);
  const saved = os.getPersistableSeats(2);
  assert.deepEqual([saved[1].moved, saved[2].moved], [undefined, true]);
});
