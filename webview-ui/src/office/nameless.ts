/**
 * The nameless (유령): an agent with no Nickname, as the office shows it. Its
 * label says so (agentLabelView `noNicknameName`) and it is drawn bald, in its
 * underwear (`NAMELESS_PROFILE`). Display only: the character it was assigned is
 * untouched and returns with a Nickname. Teammates (named by their team),
 * Sub-agents and the Intro's greeter are never one.
 */

import {
  CHARACTER_PROFILE_VERSION,
  type CharacterProfile,
} from '../../../core/src/characterProfiles.js';
import { UNDERWEAR } from '../../../core/src/characters/slots.js';
import type { Character } from './types.js';

/** Built from the bundled wardrobe alone, so every machine draws it alike. */
export const NAMELESS_PROFILE: CharacterProfile = {
  v: CHARACTER_PROFILE_VERSION,
  id: 'nameless',
  body: 'flat',
  eyeShape: 'plain',
  under: UNDERWEAR,
};

export function isNameless(
  ch: Pick<Character, 'nickname' | 'isSubagent' | 'leadAgentId' | 'agentName' | 'isGreeter'>,
): boolean {
  return (
    !ch.nickname && !ch.isSubagent && !ch.isGreeter && ch.leadAgentId === undefined && !ch.agentName
  );
}

let namelessAgents: (agentId: number) => boolean = () => false;

/** Let rows that know an agent by id alone (the conversation and Worktree lists) ask. */
export function registerNamelessAgents(lookup: (agentId: number) => boolean): void {
  namelessAgents = lookup;
}

export const isNamelessAgent = (agentId: number | undefined): boolean =>
  agentId !== undefined && namelessAgents(agentId);
