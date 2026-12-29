/**
 * The ghost: the original character an agent with no Nickname is drawn as
 * (nameless.ts), made here from shapes so every machine draws it alike: a round
 * head over straight sides, big eyes, rosy cheeks, a smile, two small hands and
 * a wavy hem, floating. Its body takes its Area's colour (white with none).
 * Frames follow a character sheet's row: walk 0-2, type 3-4, read 5-6, seated 7.
 */

import { SHEET_FRAMES } from '../../../core/src/assets/seatedFrame.js';
import {
  GHOST_BLUSH,
  GHOST_EYE,
  GHOST_MIX_DARK,
  GHOST_MIX_LIGHT,
  GHOST_PAGE,
  GHOST_PAGE_LINE,
  GHOST_WHITE,
} from '../constants.js';
import type { LoadedCharacterData } from './sprites/spriteData.js';
import type { SpriteData } from './types.js';

const W = 16;
const H = 32;
const FRAMES = 8;
/** The head's top row before the float. */
const TOP = 11;
/** The body's outline, row by row from the top: [left, right] columns. The hem
 *  is cut out of its last two rows. */
const BODY: ReadonlyArray<readonly [number, number]> = [
  [5, 10],
  [3, 12],
  [2, 13],
  [2, 13],
  ...Array.from({ length: 12 }, () => [1, 14] as const),
];
/** How high it floats in each frame (walking bobs most). */
const FLOAT = [0, 1, 2, 0, 1, 1, 0, 0];

type Facing = 'down' | 'up' | 'right';

/** `a` moved `t` (0-1) of the way to `b`, both '#rrggbb'. */
function mix(a: string, b: string, t: number): string {
  const at = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  const channel = (i: number) =>
    Math.round(at(a, i) + (at(b, i) - at(a, i)) * t)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

function frame(facing: Facing, f: number, color: string, shut: boolean): SpriteData {
  const px: string[][] = Array.from({ length: H }, () => new Array<string>(W).fill(''));
  const set = (x: number, y: number, c: string) => {
    if (x >= 0 && x < W && y >= 0 && y < H) px[y][x] = c;
  };
  const shade = mix(color, GHOST_MIX_DARK, 0.16);
  const light = mix(color, GHOST_MIX_LIGHT, 0.6);
  const edge = mix(color, GHOST_MIX_DARK, 0.68);
  const typing = (SHEET_FRAMES.type as readonly number[]).includes(f);
  const reading = (SHEET_FRAMES.read as readonly number[]).includes(f);
  const seated = f === SHEET_FRAMES.seated;
  const side = facing === 'right';
  const top = TOP - FLOAT[f];
  const bottom = top + BODY.length - 1;

  BODY.forEach(([left, right], i) => {
    const y = top + i;
    for (let x = left; x <= right; x++) {
      // A hem of three big waves, swaying.
      const wave = (x - 1 + (f % 3) + (side ? 2 : 0)) % 5;
      if (y === bottom && (wave === 0 || wave === 4)) continue;
      if (y === bottom - 1 && wave === 4) continue;
      const dim = side ? x <= left + 2 : x >= right - 1;
      set(x, y, dim ? shade : color);
    }
  });
  // The shine on the head.
  for (const [x, y] of [
    [4, 3],
    [4, 4],
    [5, 2],
  ]) {
    set(x, top + y, light);
  }

  // Small hands, raised in turn as it types.
  const handY = top + (reading ? 11 : 10);
  const raise = (hand: number) => (typing && (f === SHEET_FRAMES.type[0]) === (hand === 0) ? 2 : 0);
  const [left, right] = BODY[handY - top];
  const hands = side
    ? [[right + 1, raise(0)]]
    : [
        [left - 1, raise(0)],
        [right + 1, raise(1)],
      ];
  for (const [x, lift] of hands) {
    const column = Math.max(0, Math.min(W - 1, x));
    set(column, handY - lift, color);
    set(column, handY + 1 - lift, shade);
  }

  // The outline.
  const ring: Array<[number, number]> = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const near = [px[y - 1]?.[x], px[y + 1]?.[x], px[y][x - 1], px[y][x + 1]];
      if (!px[y][x] && near.some(Boolean)) ring.push([x, y]);
    }
  }
  for (const [x, y] of ring) set(x, y, edge);

  // The face: none from behind.
  if (facing === 'up') return px;
  const eyeY = top + (reading ? 6 : 5);
  for (const x of side ? [8, 12] : [4, 10]) {
    if (shut || seated) {
      set(x, eyeY + 2, GHOST_EYE);
      set(x + 1, eyeY + 2, GHOST_EYE);
      continue;
    }
    for (let dy = 0; dy < 4; dy++) {
      set(x, eyeY + dy, GHOST_EYE);
      set(x + 1, eyeY + dy, GHOST_EYE);
    }
    set(x, eyeY, GHOST_MIX_LIGHT);
  }
  const faceY = eyeY + 4;
  for (const x of side ? [13] : [2, 3, 12, 13]) set(x, faceY, GHOST_BLUSH);
  const mouth = side ? 11 : 7;
  set(mouth - 1, faceY, GHOST_EYE);
  set(mouth, faceY + 1, GHOST_EYE);
  set(mouth + 1, faceY + 1, GHOST_EYE);
  set(mouth + 2, faceY, GHOST_EYE);

  // The page it reads.
  if (reading) {
    const from = side ? 10 : 4;
    const width = side ? 6 : 8;
    const pageY = top + (f === SHEET_FRAMES.read[1] ? 10 : 11);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < width; x++) {
        const line = y % 2 === 1 && x > 0 && x < width - 1;
        set(from + x, pageY + y, line ? GHOST_PAGE_LINE : GHOST_PAGE);
      }
    }
  }
  return px;
}

/** The ghost's sheet in `color` (an Area's '#rrggbb'; null = white), eyes shut when `shut`. */
export function ghostSheet(color: string | null, shut = false): LoadedCharacterData {
  const body = color && /^#[0-9a-f]{6}$/i.test(color) ? color : GHOST_WHITE;
  const row = (facing: Facing) =>
    Array.from({ length: FRAMES }, (_, f) => frame(facing, f, body, shut));
  return { down: row('down'), up: row('up'), right: row('right') };
}
