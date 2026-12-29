/**
 * Server-side look assignment.
 *
 * Gives agents their look (palette + repeat, core chooseLook) when they're
 * created, so every connected client draws the same character.
 */

import { characterForNickname } from '../../core/src/characters/dressCode.js';
import type { Directory } from '../../core/src/messages.js';
import { chooseLook, rosterPick } from '../../core/src/paletteUtils.js';
import type { AgentStateStore } from './agentStateStore.js';
import { getCharacterProfiles } from './characterProfilesStore.js';
import { readConfig } from './configPersistence.js';
import { conversationLook } from './conversations.js';
import { sameFolder } from './pathKey.js';
import type { AgentState } from './types.js';

/**
 * Palettes are the character profiles (characters.json, owned by
 * characterProfilesStore) followed by any char_N.png sprites from external asset
 * directories, so the count moves when either changes. The external count mirrors the
 * setHookProvider / setTeamSwitch module-level setter pattern in transcriptParser.ts.
 */
let externalCount = 0;

/** Set after the external assets are scanned for character sprites. */
export function setExternalCharacterCount(count: number): void {
  externalCount = Math.max(0, Math.floor(count));
}

/** Palettes an agent can wear (at least one: the profile list is never empty). */
export function getPaletteCount(): number {
  return getCharacterProfiles().length + externalCount;
}

/** Every character some Directory claims as a default: left for its own
 *  launches when another agent needs a character (see pickRandomPalette). */
function directoryDefaults(): Set<number> {
  const reserved = new Set<number>();
  const cfg = readConfig();
  for (const directory of [...cfg.directories, ...(cfg.hostDirectoryDefaults ?? [])]) {
    for (const palette of directory.characters ?? []) reserved.add(palette);
  }
  return reserved;
}

/**
 * Give a session the office did not start (adopted) its look and Nickname:
 * those stay the same when the office restarts or the session is adopted again.
 * First match wins: the character its Nickname names (the dress code), the one
 * it wore before when that is one of its Directory's defaults, a Directory default no one wears, the character it wore
 * before, a random one. A character someone else wears by now is not taken back.
 */
export function assignAdoptedLook(
  agent: AgentState,
  store: AgentStateStore,
  directoryPath: string | undefined,
): void {
  const remembered = conversationLook(agent.sessionId);
  agent.nickname ??= remembered?.nickname;
  const cfg = readConfig();
  const directory =
    directoryPath === undefined
      ? undefined
      : [...cfg.directories, ...(cfg.hostDirectoryDefaults ?? [])].find((d) =>
          sameFolder(d.path, directoryPath),
        );
  const worn = new Set([...store.values()].map((existing) => existing.palette));
  const free = (palette: number) => palette < getPaletteCount() && !worn.has(palette);
  const defaults = directory?.characters ?? [];
  const before = remembered && free(remembered.palette) ? remembered.palette : undefined;
  const keep = before !== undefined && (defaults.includes(before) || !defaults.some(free));
  assignPaletteIfNeeded(agent, store, { remembered: keep ? before : undefined, directory });
}

/** What a launch asks of a new agent's look. */
export interface LaunchLook {
  /** A character picked from the roster (a palette index): wins over the dress code. */
  picked?: number;
  /** The character it wore before, when it should have that one back. */
  remembered?: number;
  /** The Directory launched into: its default characters. */
  directory?: Pick<Directory, 'characters' | 'characterOrder'>;
}

/**
 * Dress an agent by its Nickname (core dressCode.ts): the same Nickname wears
 * the same character however often its agent leaves and returns, and whoever
 * else wears it. Not one whose character was picked for it. Returns whether
 * the dress code names its character.
 */
export function dressByNickname(agent: AgentState): boolean {
  if (!agent.nickname || agent.lookPicked || conversationLook(agent.sessionId)?.picked) {
    return false;
  }
  const palette = characterForNickname(getCharacterProfiles(), agent.nickname);
  if (palette === undefined) return false;
  agent.palette = palette;
  agent.repeat = 0;
  return true;
}

/**
 * Give an agent its look: the character its Nickname names (dressByNickname,
 * also for one restored with a look), else core chooseLook's (the roster pick,
 * else the character it wore before, else a Directory
 * default no one wears, else a random character no one wears; a character
 * already in the office as its next repeat). Otherwise a no-op for an agent
 * that already has one (restored, or a teammate that copied its lead's).
 */
export function assignPaletteIfNeeded(
  agent: AgentState,
  store: AgentStateStore,
  launch: LaunchLook = {},
): void {
  if (rosterPick(launch.picked, getPaletteCount()) !== undefined) agent.lookPicked = true;
  if (dressByNickname(agent) || agent.palette !== undefined) return;
  const look = chooseLook({
    paletteCount: getPaletteCount(),
    worn: [...store.values()].filter((existing) => existing.id !== agent.id),
    picked: launch.picked ?? launch.remembered,
    directory: launch.directory,
    reserved: directoryDefaults(),
  });
  agent.palette = look.palette;
  agent.repeat = look.repeat;
}
