import { characters } from './characters.js';
import { intro } from './intro.js';
import { office } from './office.js';
import { panels } from './panels.js';
import { server } from './server.js';
import { settings } from './settings.js';

/** Every translation. The same key may not differ between files (scripts/ko/check.mjs). */
export const messages: Readonly<Record<string, string>> = {
  ...server,
  ...characters,
  ...intro,
  ...office,
  ...panels,
  ...settings,
};
