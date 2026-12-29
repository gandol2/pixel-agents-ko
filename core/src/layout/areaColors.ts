/** Telling Areas apart by colour: an agent's body wears its Area's colour, so
 *  two Areas in nearly the same one can't be told from their agents. */

import type { AreaDefinition } from './types.js';

/** Colours at most this far apart (CIE76) look alike on a 16 px body. */
const SIMILAR_DISTANCE = 25;

/** '#rrggbb' in CIE L*a*b* (D65), where distance follows what the eye sees. */
function lab(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** The other Area whose colour is closest to `area`'s, when it looks like it. */
export function similarArea(
  area: AreaDefinition,
  areas: readonly AreaDefinition[],
): AreaDefinition | undefined {
  const own = lab(area.color);
  return areas
    .filter((other) => other.label !== area.label)
    .map((other) => ({ other, at: Math.hypot(...lab(other.color).map((v, i) => v - own[i])) }))
    .filter(({ at }) => at <= SIMILAR_DISTANCE)
    .sort((a, b) => a.at - b.at)[0]?.other;
}
