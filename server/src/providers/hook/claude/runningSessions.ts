/**
 * The Claude Code sessions running on this machine, from the record every
 * running CLI keeps of itself (`~/.claude/sessions/<pid>.json`). Read only.
 *
 * Said to the office's live session check (liveSessions.ts), which takes an
 * agent away on the word of what is read here: whatever cannot be read is
 * reported as such (`null`, `complete: false`), never as "not running". The
 * `.key` files beside the records are the CLI's secrets and are never opened.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { isRecord } from '../../../../../core/src/isRecord.js';
import type { RunningSession, RunningSessions } from '../../../../../core/src/provider.js';
import { CLAUDE_RECORD_BOOT_SLACK_MS } from './constants.js';
import { isRunning, RECORD_FILE, sessionRecordsDir } from './sessionRecordFiles.js';

/** `bootedAt`: when this machine started (ms); a record from before it was
 *  left by a crash, and its pid may be another program's by now. */
export function readRunningSessions(
  dir: string = sessionRecordsDir(),
  bootedAt: number = Date.now() - os.uptime() * 1000,
): RunningSessions | null {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return null;
  }
  const sessions: RunningSession[] = [];
  let complete = true;
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const pid = Number(RECORD_FILE.exec(entry.name)?.[1]);
    if (!Number.isInteger(pid) || !isRunning(pid)) continue;
    let record: unknown;
    try {
      record = JSON.parse(fs.readFileSync(path.join(dir, entry.name), 'utf8'));
    } catch (err) {
      // Gone since it was listed: that session just ended. Else half written.
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') complete = false;
      continue;
    }
    if (!isRecord(record) || typeof record.sessionId !== 'string' || record.sessionId === '') {
      complete = false;
      continue;
    }
    const { sessionId, cwd, kind, status, startedAt } = record;
    if (typeof startedAt === 'number' && startedAt < bootedAt - CLAUDE_RECORD_BOOT_SLACK_MS) {
      continue;
    }
    sessions.push({
      sessionId,
      processId: pid,
      cwd: typeof cwd === 'string' && cwd !== '' ? cwd : undefined,
      interactive: kind === 'interactive',
      busy: status === 'busy',
    });
  }
  return { sessions, complete };
}
