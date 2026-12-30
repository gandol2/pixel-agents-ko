/** Where a running Claude Code keeps its record of itself, for the two readers
 *  of those records (sessionMessaging.ts, runningSessions.ts). */

import * as os from 'os';
import * as path from 'path';

import { CLAUDE_SESSION_RECORDS_DIR } from './constants.js';

/** A session record's file: the process id of the CLI that wrote it. */
export const RECORD_FILE = /^([1-9]\d*)\.json$/;

export function sessionRecordsDir(): string {
  return path.join(os.homedir(), '.claude', CLAUDE_SESSION_RECORDS_DIR);
}

/** Whether process `pid` is running (one we may not signal still is). */
export function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === 'EPERM';
  }
}
