/**
 * What an agent is drawn as over the character it was assigned: a ghost with
 * no Nickname (ghostSprites.ts), else its character in the dress code's
 * colours (core characters/dressCode.ts): the body in its Area's, a rank
 * sample's hat in its model's. Display only: the character is untouched.
 */

import { type Dress, hatColorOf } from '../../../core/src/characters/dressCode.js';
import { isNameless } from './nameless.js';
import type { Character } from './types.js';

/** A ghost in its Area's colour (null: none, white), or a character's dress. */
export type Guise = { ghost: true; color: string | null } | ({ ghost?: undefined } & Dress);

/** What the office answers: a character's Area colour, and a character by id. */
interface GuiseOffice {
  areaColorOf(ch: Character): string | null;
  character(id: number): Character | undefined;
}

let office: GuiseOffice | null = null;

export function registerGuiseOffice(next: GuiseOffice): void {
  office = next;
}

/** How `ch` is drawn, or undefined for the character as it is: the Intro's
 *  greeter. A Sub-agent is dressed as its parent, but never a ghost. */
export function guiseOf(ch: Character): Guise | undefined {
  if (ch.isGreeter) return undefined;
  if (ch.isSubagent) {
    const parent = ch.parentAgentId === null ? undefined : office?.character(ch.parentAgentId);
    return parent && !isNameless(parent) ? guiseOf(parent) : undefined;
  }
  const color = office?.areaColorOf(ch) ?? null;
  return isNameless(ch) ? { ghost: true, color } : { skin: color, hat: hatColorOf(ch.model) };
}

/** The same for rows that know an agent by id alone (the conversation and
 *  Worktree lists). */
export function guiseOfAgent(agentId: number | undefined): Guise | undefined {
  const ch = agentId === undefined ? undefined : office?.character(agentId);
  return ch && guiseOf(ch);
}
