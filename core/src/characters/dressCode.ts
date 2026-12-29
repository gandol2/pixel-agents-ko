/**
 * The dress code: which character an agent with a Nickname wears, and the
 * colours it is drawn in, so its look says who it is.
 *
 * - The **character** comes from the Nickname alone, so the same Nickname is
 *   the same character every time: one named like it (비서, 경비; 김비서 is 비서), else its
 *   rank's sample (팀장, 알바, everyone else 팀원). The server picks it
 *   (server/src/paletteAssigner.ts).
 * - The **colours** are drawn over it, never saved: the body in its Area's
 *   colour, and on a rank sample the hat in its model's, outlined in black. The
 *   office draws them (webview office/guise.ts).
 *
 * On only while the cast has a rank sample: any other cast is left as it is.
 */

import { luminance } from '../assets/colorUtils.js';
import { CHAR_FRAME_H, CHAR_FRAME_W } from '../assets/constants.js';
import type { CharacterColor, CharacterProfile } from '../characterProfiles.js';
import { HAT_OUTLINE, MODEL_HATS } from './art/artColors.js';
import { hexToRgb } from './color.js';
import type { CharacterRenderer } from './renderer.js';
import { isOpaque, SHEET_H, SHEET_W } from './sheet.js';
import { colorArt, type RenderProfile } from './slots.js';

/** The ranks, named as the user's sample characters are (their emoji aside). */
export const RANKS = { lead: '팀장', member: '팀원', temp: '알바' } as const;
export type Rank = keyof typeof RANKS;

/** A role that is a lead without saying 팀장: the 비서, whatever its surname
 *  ('김비서'). */
const LEAD_ROLE = '비서';

/** What a character is drawn in; null leaves the character's own. */
export interface Dress {
  skin: string | null;
  hat: string | null;
}

/** A name without its emoji, punctuation and spaces: '⭐팀장' is '팀장'. */
const bareName = (name: string | undefined): string =>
  (name ?? '').normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '');

/** The part of a Nickname that says who it is: what its leading brackets hold
 *  ('(👤알바) 사무실>복장'), else all of it. */
function roleOf(nickname: string): string {
  return bareName(/^\s*[([]([^)\]]*)[)\]]/.exec(nickname)?.[1]) || bareName(nickname);
}

/** The rank a Nickname names; 팀원 when it names none. */
export function rankOf(nickname: string): Rank {
  const role = roleOf(nickname);
  if (role.includes(RANKS.lead) || role.endsWith(LEAD_ROLE)) return 'lead';
  return role.startsWith(RANKS.temp) || role.endsWith(RANKS.temp) ? 'temp' : 'member';
}

type Named = Pick<CharacterProfile, 'name'>;

/** Whether a character is a rank's sample. */
export const isRankSample = (profile: Named): boolean =>
  (Object.values(RANKS) as string[]).includes(bareName(profile.name));

/** Whether the dress code is on for this cast. */
export const hasDressCode = (profiles: readonly Named[]): boolean => profiles.some(isRankSample);

/** The character a role ends with the name of, the longest such name: '김비서'
 *  is 비서. A rank's sample is no one's own, and one letter says too little. */
function surnamed(profiles: readonly Named[], role: string): number | undefined {
  let best: { index: number; length: number } | undefined;
  profiles.forEach((profile, index) => {
    const { length } = bareName(profile.name);
    if (length < 2 || length <= (best?.length ?? 0) || isRankSample(profile)) return;
    if (role.endsWith(bareName(profile.name))) best = { index, length };
  });
  return best?.index;
}

/** The character (its index) an agent with this Nickname wears, or undefined
 *  when the dress code is off or its rank has no sample. */
export function characterForNickname(
  profiles: readonly Named[],
  nickname: string,
): number | undefined {
  if (!hasDressCode(profiles)) return undefined;
  const role = roleOf(nickname);
  const named = (name: string) => profiles.findIndex((p) => bareName(p.name) === name);
  const own = role ? named(role) : -1;
  const index = own >= 0 ? own : (surnamed(profiles, role) ?? named(RANKS[rankOf(nickname)]));
  return index >= 0 ? index : undefined;
}

/** The hat colour of a model id or alias, or null for one that has none. */
export function hatColorOf(model: string | undefined): string | null {
  const id = model?.toLowerCase();
  return (id && MODEL_HATS.find((m) => id.includes(m.model))?.color) || null;
}

/** Fitting a hex to a part tries hundreds of tints, so each fit is kept. */
const fits = new WeakMap<CharacterRenderer, Map<string, CharacterColor>>();

/** `profile` with its body in `hex`, its shading kept. */
function withSkin(renderer: CharacterRenderer, profile: RenderProfile, hex: string): RenderProfile {
  const art = colorArt(profile, 'skin');
  const contrast = profile.colors?.skin?.c ?? 0;
  const id = `${art?.path}|${hex}|${contrast}`;
  let known = fits.get(renderer);
  if (!known) fits.set(renderer, (known = new Map()));
  let skin = known.get(id);
  if (!skin) known.set(id, (skin = renderer.hexValue(art, hex, contrast)));
  return { ...profile, colors: { ...profile.colors, skin } };
}

/** A character's sheet in its dress: the body in the Area's colour, and a rank
 *  sample's hat in the model's, outlined. */
export function dressedSheet(
  renderer: CharacterRenderer,
  profile: RenderProfile,
  dress: Dress,
): Uint8ClampedArray {
  const p = dress.skin ? withSkin(renderer, profile, dress.skin) : profile;
  const sheet = renderer.sheet(p);
  return p.hat && isRankSample(p) ? withRankHat(renderer, p, sheet, dress.hat) : sheet;
}

/**
 * `sheet` with its hat's edge (the pixels beside one that isn't hat, within
 * their frame) in HAT_OUTLINE, and the rest in `color`, the hat's main tone
 * exactly it and the others as much lighter or darker as they were.
 */
function withRankHat(
  renderer: CharacterRenderer,
  p: RenderProfile,
  sheet: Uint8ClampedArray,
  color: string | null,
): Uint8ClampedArray {
  const hat = renderer.buildSheet(p, { only: 'hat' });
  const isHat = (x: number, y: number): boolean => {
    const o = (y * SHEET_W + x) * 4;
    // Not where the paper or the glasses are drawn over it.
    return isOpaque(hat[o + 3]) && [0, 1, 2].every((c) => hat[o + c] === sheet[o + c]);
  };
  const out = new Uint8ClampedArray(sheet);
  const outline = hexToRgb(HAT_OUTLINE);
  const inside: number[] = [];
  const tones = new Map<number, number>();
  for (let y = 0; y < SHEET_H; y++) {
    for (let x = 0; x < SHEET_W; x++) {
      if (!isHat(x, y)) continue;
      const o = (y * SHEET_W + x) * 4;
      const fx = x % CHAR_FRAME_W;
      const fy = y % CHAR_FRAME_H;
      const framed = fx > 0 && fx < CHAR_FRAME_W - 1 && fy > 0 && fy < CHAR_FRAME_H - 1;
      if (framed && isHat(x - 1, y) && isHat(x + 1, y) && isHat(x, y - 1) && isHat(x, y + 1)) {
        const tone = luminance(hat[o], hat[o + 1], hat[o + 2]);
        inside.push(o);
        tones.set(tone, (tones.get(tone) ?? 0) + 1);
      } else {
        out.set(outline, o);
      }
    }
  }
  if (!color) return out;
  const main = [...tones].reduce((a, b) => (b[1] > a[1] ? b : a), [1, 0])[0];
  const rgb = hexToRgb(color);
  for (const o of inside) {
    const share = luminance(hat[o], hat[o + 1], hat[o + 2]) / main;
    for (let c = 0; c < 3; c++) out[o + c] = Math.round(rgb[c] * share);
  }
  return out;
}
