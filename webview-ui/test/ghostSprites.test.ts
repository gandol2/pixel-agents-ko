import { describe, expect, it } from 'vitest';

import { AREA_DEFAULT_COLORS, GHOST_WHITE } from '../src/constants.js';
import { ghostSheet } from '../src/office/ghostSprites.js';

describe('ghostSheet', () => {
  it('has a row of eight 16x32 frames for each facing', () => {
    const sheet = ghostSheet(null);
    for (const row of [sheet.down, sheet.up, sheet.right]) {
      expect(row).toHaveLength(8);
      for (const frame of row) {
        expect(frame).toHaveLength(32);
        expect(frame.every((line: string[]) => line.length === 16)).toBe(true);
      }
    }
  });

  it("takes its Area's colour, white with none", () => {
    const colors = (color: string | null) => new Set(ghostSheet(color).down[0].flat());
    expect(colors(AREA_DEFAULT_COLORS[0]).has(AREA_DEFAULT_COLORS[0])).toBe(true);
    expect(colors(null).has(GHOST_WHITE)).toBe(true);
  });
});
