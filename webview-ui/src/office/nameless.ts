/**
 * An agent with no Nickname, as the office shows it: its label says so
 * (agentLabelView `noNicknameName`) and it is drawn as a ghost
 * (ghostSprites.ts) in its Area's colour. Display only: the character it was
 * assigned is untouched and returns with a Nickname. Teammates (named by their
 * team), Sub-agents and the Intro's greeter are never one.
 */

import type { Character } from './types.js';

/** How an agent is drawn as a ghost: its Area's colour, or none (white). */
export interface Ghost {
  color: string | null;
}

export function isNameless(
  ch: Pick<Character, 'nickname' | 'isSubagent' | 'leadAgentId' | 'agentName' | 'isGreeter'>,
): boolean {
  return (
    !ch.nickname && !ch.isSubagent && !ch.isGreeter && ch.leadAgentId === undefined && !ch.agentName
  );
}

let areaColorOf: (ch: Character) => string | null = () => null;
let ghostAgents: (agentId: number) => Ghost | undefined = () => undefined;

/** The office's answers: a character's Area colour, and the ghost an agent
 *  known by id alone is (for the conversation and Worktree lists). */
export function registerGhosts(areaColor: typeof areaColorOf, agents: typeof ghostAgents): void {
  areaColorOf = areaColor;
  ghostAgents = agents;
}

/** The ghost `ch` is drawn as, or undefined when it keeps its character. */
export function ghostOf(ch: Character): Ghost | undefined {
  return isNameless(ch) ? { color: areaColorOf(ch) } : undefined;
}

export const ghostAgent = (agentId: number | undefined): Ghost | undefined =>
  agentId === undefined ? undefined : ghostAgents(agentId);
