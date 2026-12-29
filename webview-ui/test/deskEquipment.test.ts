/**
 * A desk seat shows its chair and a PC only while an agent holds it; the desk and
 * the lounge stay, and the layout itself never changes.
 */

import assert from 'node:assert/strict';

import { beforeAll, describe, test } from 'vitest';

import { OfficeState } from '../src/office/engine/officeState.js';
import type { LoadedAssetData } from '../src/office/layout/furnitureCatalog.js';
import { buildDynamicCatalog } from '../src/office/layout/furnitureCatalog.js';
import type { OfficeLayout, PlacedFurniture, SpriteData } from '../src/office/types.js';
import { TileType } from '../src/office/types.js';

type CatalogAsset = LoadedAssetData['catalog'][number];

const ON: SpriteData = [['on']];
const OFF: SpriteData = [['off']];
const PLAIN: SpriteData = [['plain']];

function asset(
  id: string,
  category: string,
  w: number,
  h: number,
  extra: Partial<CatalogAsset> = {},
): CatalogAsset {
  return {
    id,
    label: id,
    category,
    width: w * 16,
    height: h * 16,
    footprintW: w,
    footprintH: h,
    isDesk: category === 'desks',
    ...extra,
  };
}

beforeAll(() => {
  const pc = {
    groupId: 'PC',
    canPlaceOnSurfaces: true,
    backgroundTiles: 1,
    interactive: {
      agentUse: 'workstation' as const,
      states: [{ state: 'on', when: ['agentWorking' as const] }],
    },
  };
  const catalog = [
    asset('TABLE', 'desks', 3, 2),
    asset('LOW_TABLE', 'desks', 2, 2),
    asset('PC_ON', 'misc', 1, 2, { ...pc, orientation: 'front', state: 'on' }),
    asset('PC_OFF', 'misc', 1, 2, { ...pc, orientation: 'front', state: 'off' }),
    asset('PC_BACK', 'misc', 1, 2, { ...pc, orientation: 'back' }),
    asset('CHAIR_BACK', 'chairs', 1, 1, { groupId: 'CHAIR', orientation: 'back' }),
    asset('CHAIR_FRONT', 'chairs', 1, 1, { groupId: 'CHAIR', orientation: 'front' }),
  ];
  const sprites = Object.fromEntries(
    catalog.map((a) => [a.id, a.id === 'PC_ON' ? ON : a.id === 'PC_OFF' ? OFF : PLAIN]),
  );
  assert.ok(buildDynamicCatalog({ catalog, sprites }));
});

const DESK: PlacedFurniture = { uid: 'table', type: 'TABLE', col: 4, row: 3 };
const CHAIR: PlacedFurniture = { uid: 'chair', type: 'CHAIR_BACK', col: 5, row: 5 };

function office(furniture: PlacedFurniture[]): OfficeState {
  const layout: OfficeLayout = {
    version: 1,
    cols: 10,
    rows: 10,
    tiles: new Array(100).fill(TileType.FLOOR_1),
    furniture,
  };
  return new OfficeState(layout);
}

/** The uids drawn, desks aside. */
const drawn = (os: OfficeState): string[] =>
  os.furniture
    .map((f) => f.uid ?? '')
    .filter((uid) => uid !== 'table')
    .sort();

describe('desk equipment', () => {
  test('comes with the agent, lights while working, and goes with it', () => {
    const os = office([DESK, CHAIR, { uid: 'own', type: 'PC_OFF', col: 5, row: 3 }]);
    os.rebuildFromLayout(os.getLayout());
    assert.deepEqual(drawn(os), []);
    os.addAgent(1, 0, 0, 'chair', true);
    assert.deepEqual(drawn(os), ['chair', 'own']);
    os.setAgentActive(1, true);
    assert.ok(os.furniture.some((f) => f.sprite === ON));
    os.removeAgent(1);
    assert.deepEqual(drawn(os), []);
    assert.equal(os.getLayout().furniture.length, 3);
  });

  test('is issued to a chairless desk, which has a seat', () => {
    const os = office([DESK]);
    os.addAgent(1, 0, 0, undefined, true);
    assert.deepEqual(drawn(os), ['auto-chair:auto-seat:table', 'auto-workstation:auto-seat:table']);
    os.removeAgent(1);
    assert.deepEqual(drawn(os), []);
  });

  test('stays while its agent is away from the seat', () => {
    const os = office([DESK, CHAIR]);
    os.addAgent(1, 0, 0, 'chair', true);
    os.setAgentActive(1, false);
    for (let i = 0; i < 100; i++) os.update(1);
    assert.equal(drawn(os).length, 2);
  });

  test('leaves a lounge alone', () => {
    const lounge: PlacedFurniture[] = [
      { uid: 'low', type: 'LOW_TABLE', col: 4, row: 3 },
      CHAIR,
      { uid: 'sofa', type: 'CHAIR_BACK', col: 4, row: 5 },
    ];
    const os = office(lounge);
    os.rebuildFromLayout(os.getLayout());
    assert.equal(os.seats.size, 2);
    os.addAgent(1, 0, 0, 'sofa', true);
    assert.deepEqual(drawn(os), ['chair', 'low', 'sofa']);
  });

  test('keeps a PC with a live shell, and the layout editor sees everything', () => {
    const os = office([DESK, CHAIR, { uid: 'own', type: 'PC_OFF', col: 5, row: 3 }]);
    os.pieces.setPanelsInUse(['own']);
    assert.deepEqual(drawn(os), ['own']);
    os.layoutEditorOpen = true;
    os.update(0);
    assert.deepEqual(drawn(os), ['chair', 'own']);
  });
});
