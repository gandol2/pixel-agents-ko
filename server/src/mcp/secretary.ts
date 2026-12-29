/**
 * The secretary: one caller of the Pixel Office MCP that is not an agent of the
 * office — the user's own assistant, running elsewhere (Paseo), that launches
 * and directs the office's agents. (This fork's addition.)
 *
 * Its key is ~/.pixel-agents/secretary.json `{ url, token }`, written by the
 * tray program's 비서 연결 and deleted to disconnect. Read on every request, so
 * both take effect at once. It is offered only SECRETARY_TOOLS (no PC shells, no
 * Directory or Character edits), and it answers no prompt: no keys, and no text
 * while an agent waits for its user.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { isRecord } from '../../../core/src/isRecord.js';
import { PIXEL_AGENTS_DIR } from '../constants.js';

/** The secretary's caller id: no agent has it (agents count up from 1). */
export const SECRETARY_CALLER = -1;
export const SECRETARY_NAME = '비서';

const SECRETARY_FILE_NAME = 'secretary.json';
/** A shorter token (a hand-edited file) opens nothing. */
const SECRETARY_TOKEN_MIN_LENGTH = 32;

/** An explicit list: a tool a later release adds is not the secretary's until it is named here. */
export const SECRETARY_TOOLS: ReadonlySet<string> = new Set([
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

export const SECRETARY_INSTRUCTIONS =
  "You are the user's assistant outside the Pixel Agents office: not one of its agents, so tools that " +
  'default to "you" need an agent_id. You cannot answer prompts for the user: leave permission ' +
  'requests and questions to them, in the office.';

/** Whether `token` is the key in the secretary file. */
export function isSecretaryToken(token: string): boolean {
  if (token.length < SECRETARY_TOKEN_MIN_LENGTH) return false;
  let stored: unknown;
  try {
    const file = path.join(os.homedir(), PIXEL_AGENTS_DIR, SECRETARY_FILE_NAME);
    stored = JSON.parse(fs.readFileSync(file, 'utf-8'));
  } catch {
    return false; // Not connected, or being written.
  }
  if (!isRecord(stored) || typeof stored.token !== 'string') return false;
  const digest = (value: string) => crypto.createHash('sha256').update(value).digest();
  return crypto.timingSafeEqual(digest(token), digest(stored.token));
}
