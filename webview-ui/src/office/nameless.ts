/**
 * An agent with no Nickname, as the office shows it: its label says so
 * (agentLabelView `noNicknameName`) and it is drawn as a ghost (guise.ts).
 * Teammates (named by their team), Sub-agents and the Intro's greeter are
 * never one.
 */

import type { Character } from './types.js';

export function isNameless(
  ch: Pick<Character, 'nickname' | 'isSubagent' | 'leadAgentId' | 'agentName' | 'isGreeter'>,
): boolean {
  return (
    !ch.nickname && !ch.isSubagent && !ch.isGreeter && ch.leadAgentId === undefined && !ch.agentName
  );
}
