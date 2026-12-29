import { useEffect, useRef, useSyncExternalStore } from 'react';

import {
  GHOST_MUGSHOT_DROP_ROWS,
  MUGSHOT_CROP_LEFT_COL,
  MUGSHOT_CROP_SIDE_PX,
  MUGSHOT_CROP_TOP_ROW,
  MUGSHOT_RENDER_ZOOM,
} from '../constants.js';
import type { Ghost } from '../office/nameless.js';
import { getCachedSprite } from '../office/sprites/spriteCache.js';
import {
  getCharacterSprites,
  getCharacterTemplatesVersion,
  subscribeCharacterTemplates,
} from '../office/sprites/spriteData.js';
import { Direction } from '../office/types.js';

interface CharacterMugShotProps {
  palette: number;
  repeat: number;
  /** The agent has no Nickname: draw it as this ghost (office/nameless.ts). */
  ghost?: Ghost;
  /** Sprite pixels to CSS pixels, a whole number. Defaults to MUGSHOT_RENDER_ZOOM. */
  zoom?: number;
  /** First sprite row of the crop. Defaults to MUGSHOT_CROP_TOP_ROW. */
  cropTop?: number;
  /** Which way the head looks: at the viewer (default) or to the right, along a
   *  row's text, as a Worktree row draws it. */
  facing?: 'front' | 'right';
}

/**
 * A square "mug shot" — the head region of an agent's front-facing sprite,
 * scaled up crisply. Used as the terminal tab's identity in place of a label.
 *
 * Reuses the office sprite cache: the full front sprite is rendered once per
 * palette:repeat, and we blit just the head square out of it — again whenever
 * the character sprites are replaced, so a mounted mug shot never goes stale.
 */
export function CharacterMugShot({
  palette,
  repeat,
  ghost,
  zoom = MUGSHOT_RENDER_ZOOM,
  cropTop = MUGSHOT_CROP_TOP_ROW,
  facing = 'front',
}: CharacterMugShotProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Redraw when the character sprites change (the cast arrives or is edited).
  const sprites = useSyncExternalStore(subscribeCharacterTemplates, getCharacterTemplatesVersion);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pose = getCharacterSprites(palette, repeat, false, ghost).walk[
      facing === 'right' ? Direction.RIGHT : Direction.DOWN
    ][0];
    const full = getCachedSprite(pose, zoom);

    const side = MUGSHOT_CROP_SIDE_PX * zoom;
    canvas.width = side;
    canvas.height = side;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, side, side);
    const top = cropTop + (ghost ? GHOST_MUGSHOT_DROP_ROWS : 0);
    ctx.drawImage(full, MUGSHOT_CROP_LEFT_COL * zoom, top * zoom, side, side, 0, 0, side, side);
  }, [palette, repeat, ghost, zoom, cropTop, facing, sprites]);

  return (
    <canvas
      ref={canvasRef}
      width={MUGSHOT_CROP_SIDE_PX * zoom}
      height={MUGSHOT_CROP_SIDE_PX * zoom}
      style={{
        width: MUGSHOT_CROP_SIDE_PX * zoom,
        height: MUGSHOT_CROP_SIDE_PX * zoom,
        imageRendering: 'pixelated',
      }}
    />
  );
}
