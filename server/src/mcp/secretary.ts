/**
 * Who may do what over the Pixel Office MCP, and the two callers that are no
 * agent of the office. (This fork's addition.)
 *
 * - The **secretary**: the user's own assistant, running elsewhere (Paseo). It
 *   manages the office in the user's place, so it has every tool, in every
 *   Directory, and may answer agents' prompts — once the user said so to the
 *   tray program, which records it in the key file (`"access": "full"`). A key
 *   without it (made before there was a choice, or the user said no) has basic
 *   access: BASIC_TOOLS, and no prompt answered.
 * - A **team member**: any other session outside the office that works for the
 *   user (the one arranging the layout, say). Team access only: TEAM_TOOLS, and
 *   it answers no prompt (messaging.ts): no keys, and no text while an agent
 *   waits for its user.
 *
 * The office's own agents have team access too, plus OFFICE_AGENT_TOOLS, each
 * by its own token (composeOfficeMcp.ts `accessOf`).
 *
 * The two outside keys are ~/.pixel-agents/secretary.json and team.json, each
 * `{ url, token }` (the secretary's also `access`), written by the tray program's
 * 비서 연결 and deleted to disconnect. Read on every request, so both take effect at once. They keep
 * well-behaved sessions apart, not hostile ones: whatever runs as the user can
 * read either file.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { isRecord } from '../../../core/src/isRecord.js';
import { PIXEL_AGENTS_DIR } from '../constants.js';

/** The outside callers' ids: no agent has them (agents count up from 1). */
export const SECRETARY_CALLER = -1;
export const TEAM_CALLER = -2;

const SECRETARY_FILE_NAME = 'secretary.json';
const TEAM_FILE_NAME = 'team.json';
/** A shorter token (a hand-edited file) opens nothing. */
const OUTSIDE_TOKEN_MIN_LENGTH = 32;

/** An outside caller's name and what it is, or null for an agent of the office. */
export function outsideCaller(id: number): { name: string; role: string } | null {
  if (id === SECRETARY_CALLER) return { name: '비서', role: "the user's assistant" };
  if (id === TEAM_CALLER) return { name: '팀원', role: 'a team member outside the office' };
  return null;
}

/** full = every tool, and prompts may be answered; the others answer none:
 *  team = TEAM_TOOLS (and an office agent's own), basic = BASIC_TOOLS. */
export type CallerAccess = 'full' | 'team' | 'basic';

/** What the secretary's key opened before there was full access. Never add to
 *  it: whoever has it was not asked. */
export const BASIC_TOOLS: ReadonlySet<string> = new Set([
  'list_agents',
  'read_agent_terminal',
  'launch_agent',
  'send_message',
  'close_agent',
  'rename_agent',
  'list_directories',
  'list_characters',
  'get_layout',
  'list_catalog',
  'picture_layout',
  'edit_layout',
  'undo_layout_edit',
  'get_feature_guide',
]);

/** An explicit list: a tool a later release adds is full access's alone until it is named here. */
export const TEAM_TOOLS: ReadonlySet<string> = new Set([
  ...BASIC_TOOLS,
  'list_wardrobe',
  'edit_characters',
  'undo_character_edit',
  'list_external_assets',
  'edit_external_assets',
]);

/** What the office's own agents have besides: walking a character over, and reading the tutorial. */
export const OFFICE_AGENT_TOOLS: ReadonlySet<string> = new Set(['visit', 'tutorial']);

/** Whether `caller`, with `access`, may use the tool. */
export function mayUseTool(toolName: string, caller: number, access: CallerAccess): boolean {
  if (access === 'full') return true;
  if (access === 'basic') return BASIC_TOOLS.has(toolName);
  return (
    TEAM_TOOLS.has(toolName) || (outsideCaller(caller) === null && OFFICE_AGENT_TOOLS.has(toolName))
  );
}

/** What a call to a tool that is not `caller`'s to use answers. */
export function notYoursReason(toolName: string, caller: number): string {
  if (caller === SECRETARY_CALLER) {
    return (
      `${toolName} needs full access, which the user has not given their assistant. They can: turn ` +
      '비서 연결 off and on again in the tray menu. Otherwise ask them to do this in the office.'
    );
  }
  return `${toolName} is only for the user and their assistant (비서). Ask one of them to do this.`;
}

const OUTSIDE_INSTRUCTIONS =
  'You are outside the Pixel Agents office: not one of its agents, so tools that default to "you" ' +
  'need an agent_id. ';

export const SECRETARY_INSTRUCTIONS =
  OUTSIDE_INSTRUCTIONS +
  "You are the user's assistant and have every tool of the office, in all of its Directories, as the " +
  "user has. Pressing keys or typing into an agent that waits for its user answers in the user's name: " +
  'read its terminal first, and do it only when the user has said what to answer. Deleting, discarding ' +
  "a Worktree's files and typing in a PC shell are likewise the user's call.";

const NO_PROMPTS =
  'You cannot answer prompts for the user: leave permission requests and questions to them, in the ' +
  'office. ';

/** The secretary's without full access. */
export const BASIC_INSTRUCTIONS =
  OUTSIDE_INSTRUCTIONS +
  "You are the user's assistant. " +
  NO_PROMPTS +
  'Directories, Characters and PC shells are theirs too.';

export const TEAM_INSTRUCTIONS =
  OUTSIDE_INSTRUCTIONS +
  NO_PROMPTS +
  'Registering or changing Directories and using PC shells are for the user and their ' +
  'assistant (비서).';

function readKeyFile(fileName: string): Record<string, unknown> | null {
  try {
    const file = path.join(os.homedir(), PIXEL_AGENTS_DIR, fileName);
    const stored: unknown = JSON.parse(fs.readFileSync(file, 'utf-8'));
    return isRecord(stored) ? stored : null;
  } catch {
    return null; // Not connected, or being written.
  }
}

/** The secretary's access, as the user chose it: full only where the key file says so. */
export function secretaryAccess(): 'full' | 'basic' {
  return readKeyFile(SECRETARY_FILE_NAME)?.access === 'full' ? 'full' : 'basic';
}

function tokenIs(token: string, fileName: string): boolean {
  const stored = readKeyFile(fileName);
  if (!stored || typeof stored.token !== 'string') return false;
  const digest = (value: string) => crypto.createHash('sha256').update(value).digest();
  return crypto.timingSafeEqual(digest(token), digest(stored.token));
}

/** The outside caller whose key `token` is, if any. A key in both files (one
 *  copied over the other) is the team's: the narrower of the two. */
export function outsideCallerOf(token: string): number | undefined {
  if (token.length < OUTSIDE_TOKEN_MIN_LENGTH) return undefined;
  if (tokenIs(token, TEAM_FILE_NAME)) return TEAM_CALLER;
  return tokenIs(token, SECRETARY_FILE_NAME) ? SECRETARY_CALLER : undefined;
}
