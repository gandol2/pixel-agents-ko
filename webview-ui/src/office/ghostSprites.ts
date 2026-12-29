/**
 * The ghost: the original character an agent with no Nickname is drawn as
 * (nameless.ts), made here from shapes so every machine draws it alike. A
 * floating sheet with a flame tuft, two orbiting wisps and a glow, so it stands
 * out in the office. Its body takes its Area's colour (white with none).
 * Frames follow a character sheet's row: walk 0-2, type 3-4, read 5-6, seated 7.
 */

import { SHEET_FRAMES } from '../../../core/src/assets/seatedFrame.js';
import {
  GHOST_EYE,
  GHOST_GLOW_ALPHA,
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
/** The head's top row and the sheet's lowest hem row, before the float. */
const TOP = 9;
const HEM = 28;
/** Half the body's width, row by row from TOP; the last repeats to the hem. */
const HALF_WIDTHS = [2, 3, 4, 5, 5, 6];
/** How high it floats in each frame (walking bobs most). */
const FLOAT = [0, 1, 2, 0, 1, 0, 1, 0];
/** Where the two wisps are in each frame: [x, y] of each. */
const WISPS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [
    [1, 9],
    [14, 22],
  ],
  [
    [0, 12],
    [15, 19],
  ],
  [
    [1, 15],
    [14, 16],
  ],
  [
    [1, 11],
    [14, 20],
  ],
  [
    [0, 13],
    [15, 18],
  ],
  [
    [1, 9],
    [14, 22],
  ],
  [
    [0, 11],
    [15, 20],
  ],
  [
    [1, 13],
    [14, 18],
  ],
];

type Facing = 'down' | 'up' | 'right';

interface Tones {
  body: string;
  shade: string;
  light: string;
  edge: string;
  glow: string;
}

/** `a` moved `t` (0-1) of the way to `b`, both '#rrggbb'. */
function mix(a: string, b: string, t: number): string {
  const at = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  const channel = (i: number) =>
    Math.round(at(a, i) + (at(b, i) - at(a, i)) * t)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

function tonesOf(color: string | null): Tones {
  const body = color && /^#[0-9a-f]{6}$/i.test(color) ? color : GHOST_WHITE;
  const light = mix(body, GHOST_MIX_LIGHT, 0.55);
  return {
    body,
    shade: mix(body, GHOST_MIX_DARK, 0.2),
    light,
    edge: mix(body, GHOST_MIX_DARK, 0.6),
    glow: `${light}${GHOST_GLOW_ALPHA}`,
  };
}

function frame(facing: Facing, f: number, tones: Tones, shut: boolean): SpriteData {
  const px: string[][] = Array.from({ length: H }, () => new Array<string>(W).fill(''));
  const set = (x: number, y: number, c: string) => {
    if (x >= 0 && x < W && y >= 0 && y < H) px[y][x] = c;
  };
  const typing = (SHEET_FRAMES.type as readonly number[]).includes(f);
  const reading = (SHEET_FRAMES.read as readonly number[]).includes(f);
  const seated = f === SHEET_FRAMES.seated;
  const top = TOP - FLOAT[f];
  const hem = HEM - FLOAT[f];

  // The sheet: a dome, straight sides, and a hem of three points that sway.
  for (let y = top; y <= hem; y++) {
    const half = HALF_WIDTHS[Math.min(y - top, HALF_WIDTHS.length - 1)];
    for (let x = 8 - half; x < 8 + half; x++) {
      const fromHem = hem - y;
      const wave = (x + (f % 3) + (facing === 'right' ? 2 : 0)) % 5;
      if (fromHem === 0 && wave > 1) continue;
      if (fromHem === 1 && wave === 4) continue;
      const side = facing === 'right' ? x < 8 - half + 3 : x >= 8 + half - 2;
      set(x, y, side ? tones.shade : tones.body);
    }
  }
  // A sideways ghost trails its sheet behind it.
  if (facing === 'right') {
    for (const [dx, dy] of [
      [0, 2],
      [0, 3],
      [1, 3],
    ])
      set(dx, hem - dy - (f % 2), tones.shade);
  }
  // The shine on the dome.
  for (const [x, y] of [
    [4, 3],
    [4, 4],
    [5, 2],
    [6, 1],
  ])
    set(x, top + y, tones.light);

  // Arms: stubs that reach out past the sheet, up and down as it types.
  const reach = typing || reading;
  const step = typing && f === SHEET_FRAMES.type[1] ? 2 : 0;
  const armY = top + (reach ? 14 : 15);
  if (facing === 'right') {
    for (let x = 10; x < (reach ? 16 : 13); x++) {
      const y = armY - (typing && x > 12 ? step : 0);
      set(x, y - 1, tones.edge);
      set(x, y, tones.light);
      set(x, y + 1, tones.edge);
    }
  } else {
    for (const [x, raise] of [
      [0, step],
      [1, step],
      [14, 2 - step],
      [15, 2 - step],
    ]) {
      const y = armY - (typing ? raise : reach ? 0 : -1);
      set(x, y, tones.light);
      set(x, y + 1, tones.shade);
    }
    for (const x of [2, 13]) {
      set(x, armY, tones.light);
      set(x, armY + 1, tones.shade);
    }
  }

  // The face: none from behind.
  if (facing !== 'up') {
    const eyes = facing === 'right' ? [8, 12] : [5, 9];
    const eyeY = top + (reading ? 7 : 6);
    for (const x of eyes) {
      if (shut || seated) {
        set(x, eyeY + 1, GHOST_EYE);
        set(x + 1, eyeY + 1, GHOST_EYE);
        continue;
      }
      for (let dy = 0; dy < 3; dy++) {
        set(x, eyeY + dy, GHOST_EYE);
        set(x + 1, eyeY + dy, GHOST_EYE);
      }
      set(x, eyeY, GHOST_MIX_LIGHT);
    }
    const mouth = facing === 'right' ? 10 : 7;
    set(mouth, eyeY + 5, GHOST_EYE);
    set(mouth + 1, eyeY + 5, GHOST_EYE);
    if (!seated && !reading) {
      set(mouth, eyeY + 4, GHOST_EYE);
      set(mouth + 1, eyeY + 4, GHOST_EYE);
    }
  }
  if (reading && facing !== 'up') {
    const left = facing === 'right' ? 11 : 4;
    const width = facing === 'right' ? 5 : 8;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < width; x++) {
        const line = y % 2 === 1 && x > 0 && x < width - 1;
        set(
          left + x,
          top + 14 + y - (f === SHEET_FRAMES.read[1] ? 1 : 0),
          line ? GHOST_PAGE_LINE : GHOST_PAGE,
        );
      }
    }
  }

  // The flame tuft, flickering.
  const sway = f % 2;
  for (const [x, y] of [
    [7, -1],
    [8, -1],
    [8, -2],
    [9 - sway, -3],
    [9, -4 - sway],
  ]) {
    set(x, top + y, tones.light);
  }

  // An outline, then a glow around it.
  const ring = (color: string, of: (c: string) => boolean) => {
    const at: Array<[number, number]> = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (px[y][x]) continue;
        const near = [px[y - 1]?.[x], px[y + 1]?.[x], px[y][x - 1], px[y][x + 1]];
        if (near.some((c) => !!c && of(c))) at.push([x, y]);
      }
    }
    for (const [x, y] of at) set(x, y, color);
  };
  ring(tones.edge, () => true);
  ring(tones.glow, (c) => c === tones.edge);

  for (const [x, y] of WISPS[f]) {
    set(x, y, tones.light);
    set(x, y + 1, tones.body);
  }
  return px;
}

/** The ghost's sheet in `color` (an Area's '#rrggbb'; null = white), eyes shut when `shut`. */
export function ghostSheet(color: string | null, shut = false): LoadedCharacterData {
  const tones = tonesOf(color);
  const row = (facing: Facing) =>
    Array.from({ length: FRAMES }, (_, f) => frame(facing, f, tones, shut));
  return { down: row('down'), up: row('up'), right: row('right') };
}
