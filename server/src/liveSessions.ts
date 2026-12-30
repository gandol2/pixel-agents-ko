/**
 * Keeping the office in step with the sessions that are really running.
 *
 * Hooks tell the office when a session does something, so on their own they
 * miss two things: a session that sat quiet through an office restart (nobody
 * says it is there until its next turn), and one that ended without its
 * SessionEnd hook (killed, or ended while the office was down). The CLI's own
 * record of what is running (`HookProvider.runningSessions`) answers both, and
 * LiveSessions compares the office with it every LIVE_SESSION_CHECK_INTERVAL_MS:
 *
 * - running, not in the office -> adopted, as a hook would have (the same
 *   Watch All Sessions rule, look, Nickname and seat). At once on the first
 *   reading; after that only when two readings in a row agree, so a hook that
 *   is on its way (a new session, a /clear) gets there first.
 * - in the office, no longer running -> leaves, as on SessionEnd, after two
 *   readings in a row.
 *
 * What it never does:
 * - judge by a reading that failed: unreadable records take nobody away;
 * - take away a session the records never listed (an older CLI), one of a CLI
 *   that keeps none (hooks-only agents), one whose terminal is the office's
 *   own, a Teammate or a Sub-agent: those have their own ways to leave;
 * - call back an agent the user closed while its session runs on. That lasts
 *   until the session ends or is resumed, across office restarts.
 *
 * What was seen running and who was closed by hand is saved, so a session that
 * ended while the office was down is still known to be over.
 */

import * as fs from 'fs';
import * as path from 'path';

import { isRecord } from '../../core/src/isRecord.js';
import type { HookProvider, RunningSession } from '../../core/src/provider.js';
import type { AgentStateStore } from './agentStateStore.js';
import {
  LIVE_SESSION_CHECK_INTERVAL_MS,
  LIVE_SESSION_CONFIRM_READS,
  LIVE_SESSION_MEMORY_MS,
} from './constants.js';
import { writeJsonAtomic } from './jsonFileWatcher.js';
import { transcriptFileName, transcriptSuffix } from './transcriptNames.js';
import type { AgentState } from './types.js';

export interface LiveSessionsDeps {
  store: AgentStateStore;
  provider: Pick<
    HookProvider,
    'runningSessions' | 'getSessionDirs' | 'getAllSessionRoots' | 'sessionFilePattern' | 'team'
  >;
  /** Where what is remembered between servers is saved. */
  stateFile: string;
  /** Whether a session in this project dir belongs in the office at all, and
   *  its transcript was not just dismissed. */
  mayAdopt(transcriptPath: string): boolean;
  adopt(session: RunningSession, transcriptPath: string): void;
  /** The agent's session is over (what its SessionEnd hook would have done). */
  end(agentId: number): void;
}

/** Session id -> when it was last noted (ms). */
type Noted = Map<string, number>;

function readNoted(raw: unknown): Noted {
  if (!isRecord(raw)) return new Map();
  return new Map(
    Object.entries(raw).filter((entry): entry is [string, number] => typeof entry[1] === 'number'),
  );
}

export class LiveSessions {
  private timer: ReturnType<typeof setInterval> | null = null;
  /** Sessions the records have listed at some time. */
  private seen: Noted = new Map();
  /** Sessions still running whose agent the user closed. */
  private keptOut: Noted = new Map();
  /** Readings in a row that found a session running with no agent / an agent's session gone. */
  private unseated = new Map<string, number>();
  private missing = new Map<string, number>();
  /** Processes running in a terminal of the office's own -> their agent. */
  private ownProcesses = new Map<number, number>();
  private firstReading = true;

  constructor(private readonly deps: LiveSessionsDeps) {
    this.load();
  }

  start(): void {
    if (this.timer) return;
    this.safeCheck();
    this.timer = setInterval(() => this.safeCheck(), LIVE_SESSION_CHECK_INTERVAL_MS);
  }

  dispose(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  /** The user closed this agent: it stays out while its session runs on. */
  keepOut(agent: AgentState): void {
    if (!agent.isExternal || !agent.jsonlFile || agent.leadAgentId !== undefined) return;
    this.keptOut.set(agent.sessionId, Date.now());
    this.save();
  }

  /** The user resumed the session: it is welcome again. */
  letBackIn(transcriptPath: string): void {
    if (this.keptOut.delete(this.sessionOf(transcriptPath))) this.save();
  }

  isKeptOut(transcriptPath: string): boolean {
    return this.keptOut.has(this.sessionOf(transcriptPath));
  }

  /** One comparison of the office with what is running. */
  check(now = Date.now()): void {
    const reading = this.deps.provider.runningSessions?.() ?? null;
    if (!reading) {
      this.missing.clear();
      return;
    }
    const running = new Map(reading.sessions.map((session) => [session.sessionId, session]));
    let changed = false;
    for (const sessionId of running.keys()) {
      if (this.seen.has(sessionId)) continue;
      this.seen.set(sessionId, now);
      changed = true;
    }

    if (reading.complete) changed = this.leaveEnded(running, now) || changed;
    else this.missing.clear();
    this.seatRunning(reading.sessions);
    this.firstReading = false;
    if (changed) this.save();
  }

  private leaveEnded(running: ReadonlyMap<string, RunningSession>, now: number): boolean {
    const gone = new Set([...this.seen.keys()].filter((sessionId) => !running.has(sessionId)));
    for (const sessionId of this.missing.keys()) {
      if (!gone.has(sessionId)) this.missing.delete(sessionId);
    }
    const agents = new Map<string, number>();
    for (const [id, agent] of this.deps.store) {
      if (this.isJudged(agent)) agents.set(agent.sessionId, id);
    }
    let changed = false;
    for (const sessionId of gone) {
      const agentId = agents.get(sessionId);
      const keptOut = this.keptOut.has(sessionId);
      if (agentId === undefined && !keptOut) {
        // Ended with nobody here: remembered a while, in case a scanner finds
        // its transcript and takes it for a running one.
        this.missing.delete(sessionId);
        if (now - (this.seen.get(sessionId) ?? 0) > LIVE_SESSION_MEMORY_MS) {
          this.seen.delete(sessionId);
          changed = true;
        }
        continue;
      }
      const reads = (this.missing.get(sessionId) ?? 0) + 1;
      this.missing.set(sessionId, reads);
      if (reads < LIVE_SESSION_CONFIRM_READS) continue;
      this.missing.delete(sessionId);
      this.seen.set(sessionId, now);
      this.keptOut.delete(sessionId);
      changed = true;
      if (agentId === undefined) continue;
      console.log(
        `[Pixel Agents] Live sessions: Agent ${agentId} - session ${sessionId.slice(0, 8)}... is no longer running, leaving`,
      );
      this.deps.end(agentId);
    }
    return changed;
  }

  /** An agent whose leaving the records decide. */
  private isJudged(agent: AgentState): boolean {
    return (
      agent.isExternal &&
      !agent.hooksOnly &&
      agent.jsonlFile !== '' &&
      agent.leadAgentId === undefined &&
      agent.spawnToolUseId === undefined &&
      !agent.pendingClear
    );
  }

  private seatRunning(sessions: readonly RunningSession[]): void {
    const agents = new Map<string, number>();
    for (const [id, agent] of this.deps.store) {
      if (agent.sessionId) agents.set(agent.sessionId, id);
    }
    for (const [processId, agentId] of this.ownProcesses) {
      if (!this.deps.store.has(agentId)) this.ownProcesses.delete(processId);
    }
    const waiting = new Map<string, number>();
    for (const session of sessions) {
      const agentId = agents.get(session.sessionId);
      if (agentId !== undefined) {
        if (!this.deps.store.get(agentId)?.isExternal) {
          this.ownProcesses.set(session.processId, agentId);
        }
        continue;
      }
      // Our own terminal's agent went on to another session (/clear, /resume):
      // the office follows it there itself.
      if (this.ownProcesses.has(session.processId)) continue;
      if (!session.interactive || this.keptOut.has(session.sessionId)) continue;
      const reads = (this.unseated.get(session.sessionId) ?? 0) + 1;
      waiting.set(session.sessionId, reads);
      if (!this.firstReading && reads < LIVE_SESSION_CONFIRM_READS) continue;
      const transcriptPath = this.transcriptOf(session);
      if (!transcriptPath || !this.deps.mayAdopt(transcriptPath)) continue;
      // A Teammate comes in with its Lead (team discovery), never on its own.
      const team = this.deps.provider.team?.getTeamMetadataForSession(transcriptPath);
      if (team?.teamName && team.agentName) continue;
      console.log(
        `[Pixel Agents] Live sessions: session ${session.sessionId.slice(0, 8)}... is running, joining`,
      );
      this.deps.adopt(session, transcriptPath);
    }
    this.unseated = waiting;
  }

  /** The session's transcript: in its folder's project dir, or wherever it was
   *  moved to; undefined for one nobody has said anything in yet. */
  private transcriptOf(session: RunningSession): string | undefined {
    const { provider } = this.deps;
    const name = transcriptFileName(session.sessionId, provider.sessionFilePattern);
    const dirs = session.cwd ? (provider.getSessionDirs?.(session.cwd) ?? []) : [];
    const here = dirs.map((dir) => path.join(dir, name)).find((file) => fs.existsSync(file));
    if (here) return here;
    let newest: { file: string; writtenAt: number } | undefined;
    for (const root of provider.getAllSessionRoots?.() ?? []) {
      let entries: string[];
      try {
        entries = fs.readdirSync(root);
      } catch {
        continue;
      }
      for (const entry of entries) {
        const file = path.join(root, entry, name);
        const writtenAt = fs.statSync(file, { throwIfNoEntry: false })?.mtimeMs;
        if (writtenAt === undefined || (newest && newest.writtenAt >= writtenAt)) continue;
        newest = { file, writtenAt };
      }
    }
    return newest?.file;
  }

  private sessionOf(transcriptPath: string): string {
    return path.basename(transcriptPath, transcriptSuffix(this.deps.provider.sessionFilePattern));
  }

  private safeCheck(): void {
    try {
      this.check();
    } catch (err) {
      console.error('[Pixel Agents] Live sessions: check failed:', err);
    }
  }

  private load(): void {
    try {
      const raw: unknown = JSON.parse(fs.readFileSync(this.deps.stateFile, 'utf-8'));
      if (!isRecord(raw)) return;
      this.seen = readNoted(raw.seen);
      this.keptOut = readNoted(raw.keptOut);
    } catch {
      // None yet, or unreadable: start with nothing remembered.
    }
  }

  private save(): void {
    try {
      writeJsonAtomic(this.deps.stateFile, {
        seen: Object.fromEntries(this.seen),
        keptOut: Object.fromEntries(this.keptOut),
      });
    } catch (err) {
      console.error('[Pixel Agents] Live sessions: failed to save:', err);
    }
  }
}
