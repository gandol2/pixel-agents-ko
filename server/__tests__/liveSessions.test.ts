/**
 * The office kept in step with the sessions really running (liveSessions.ts),
 * through a real AgentRuntime: who joins, who leaves, and who is left alone.
 * What is running is said by a stand-in for the CLI's records; the last block
 * reads records written as Claude Code writes them.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { RunningSession, RunningSessions } from '../../core/src/provider.js';
import { AgentRuntime } from '../src/agentRuntime.js';
import { createAgentState } from '../src/agentState.js';
import { AgentStateStore } from '../src/agentStateStore.js';
import { LIVE_SESSION_CHECK_INTERVAL_MS } from '../src/constants.js';
import { claudeProvider } from '../src/providers/hook/claude/claude.js';
import { readRunningSessions } from '../src/providers/hook/claude/runningSessions.js';
import { removeTempDir } from './helpers/removeTempDir.js';

describe('Live sessions: the office follows what is running', () => {
  let dir: string;
  let stateFile: string;
  let reading: RunningSessions | null;
  let store: AgentStateStore;
  let runtime: AgentRuntime;
  const runtimes: AgentRuntime[] = [];

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pxl-live-sessions-'));
    stateFile = path.join(dir, 'live-sessions.json');
    reading = { sessions: [], complete: true };
  });
  afterEach(() => {
    for (const each of runtimes.splice(0)) each.dispose();
    vi.useRealTimers();
    vi.restoreAllMocks();
    removeTempDir(dir);
  });

  /** An office starting up (again): nothing in it, only what was saved. */
  function startOffice({ watchAll = true } = {}): void {
    store = new AgentStateStore();
    runtime = new AgentRuntime(store, {
      ...claudeProvider,
      getSessionDirs: (cwd) => [path.join(dir, 'projects', path.basename(cwd))],
      getAllSessionRoots: () => [path.join(dir, 'projects')],
      runningSessions: () => reading,
    });
    runtimes.push(runtime);
    runtime.watchAllSessions.current = watchAll;
    runtime.startLiveSessionCheck(stateFile);
  }
  function session(more: Partial<RunningSession> = {}, project = 'app'): RunningSession {
    const sessionId = more.sessionId ?? crypto.randomUUID();
    const folder = path.join(dir, 'projects', project);
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, `${sessionId}.jsonl`), '');
    return {
      processId: 100 + Math.floor(Math.random() * 1e6),
      cwd: path.join(dir, 'app'),
      interactive: true,
      busy: false,
      ...more,
      sessionId,
    };
  }
  const running = (...sessions: RunningSession[]) => (reading = { sessions, complete: true });
  const nextCheck = (times = 1) => vi.advanceTimersByTime(LIVE_SESSION_CHECK_INTERVAL_MS * times);
  const inOffice = () => [...store.values()].map((agent) => agent.sessionId);
  const agentOf = (sessionId: string) =>
    [...store.values()].find((agent) => agent.sessionId === sessionId)!;

  it('seats every running session as the office starts, quiet ones too', () => {
    const quiet = session();
    const busy = session({ busy: true });
    running(quiet, busy);
    startOffice();
    expect(inOffice()).toEqual([quiet.sessionId, busy.sessionId]);
    expect(agentOf(busy.sessionId).turnStatus).toBe('active');
    expect(agentOf(quiet.sessionId).turnStatus).not.toBe('active');
    nextCheck(3);
    expect(store.size).toBe(2);
  });

  it('gives a hook the first word on a session that appears later', () => {
    startOffice();
    const late = session();
    running(late);
    nextCheck();
    expect(store.size).toBe(0);
    nextCheck();
    expect(inOffice()).toEqual([late.sessionId]);
  });

  it('finds a transcript that moved to another project dir', () => {
    const moved = session({}, 'app-worktree');
    running(moved);
    startOffice();
    expect(inOffice()).toEqual([moved.sessionId]);
  });

  it('seats no session outside the watched projects, no one-off run, none without a transcript', () => {
    running(session());
    startOffice({ watchAll: false });
    expect(store.size).toBe(0);

    running(session({ interactive: false }), { ...session(), sessionId: crypto.randomUUID() });
    startOffice();
    nextCheck(3);
    expect(store.size).toBe(0);
  });

  it('lets an agent go once two readings in a row say its session is over', () => {
    const a = session();
    const b = session();
    running(a, b);
    startOffice();
    running(b);
    nextCheck();
    expect(store.size).toBe(2);
    nextCheck();
    expect(inOffice()).toEqual([b.sessionId]);
  });

  it('takes nobody away on a reading that failed or is incomplete', () => {
    const a = session();
    running(a);
    startOffice();
    reading = null;
    nextCheck(5);
    reading = { sessions: [], complete: false };
    nextCheck(5);
    expect(inOffice()).toEqual([a.sessionId]);

    // Nor does one good reading on each side of a failed one add up to two.
    running();
    nextCheck();
    reading = null;
    nextCheck();
    running();
    nextCheck();
    expect(inOffice()).toEqual([a.sessionId]);
  });

  it('leaves alone whoever the records do not decide', () => {
    const own = session();
    running(own);
    startOffice();
    const [ownAgent] = store.values();
    ownAgent.isExternal = false; // its terminal is the office's
    const add = (id: number, more: object) =>
      store.set(
        id,
        createAgentState({
          id,
          sessionId: `s-${String(id)}`,
          isExternal: true,
          projectDir: dir,
          jsonlFile: path.join(dir, `s-${String(id)}.jsonl`),
          ...more,
        }),
      );
    add(50, { jsonlFile: '', hooksOnly: true }); // pi, codex: they keep no records
    add(51, {}); // never listed: a CLI too old to keep one
    running();
    nextCheck(5);
    expect([...store.keys()]).toEqual([ownAgent.id, 50, 51]);
  });

  it("does not seat the session an agent in the office's own terminal went on to", () => {
    const first = session();
    running(first);
    startOffice();
    [...store.values()][0].isExternal = false;
    nextCheck();
    running(session({ processId: first.processId })); // /clear, its hook not here yet
    nextCheck(5);
    expect(inOffice()).toEqual([first.sessionId]);
  });

  it('never calls back an agent the user closed while its session runs, across a restart too', () => {
    const closed = session();
    const other = session();
    running(closed, other);
    startOffice();
    runtime.closeAgent(agentOf(closed.sessionId).id);
    nextCheck(60); // well past the three minutes a dismissal lasts
    expect(inOffice()).toEqual([other.sessionId]);

    runtime.dispose();
    startOffice();
    nextCheck(3);
    expect(inOffice()).toEqual([other.sessionId]);
  });

  it('seats it again once the user resumes the session', () => {
    const closed = session();
    running(closed);
    startOffice();
    runtime.closeAgent(agentOf(closed.sessionId).id);
    nextCheck(3);
    runtime.handleHookEvent('claude', {
      hook_event_name: 'SessionStart',
      session_id: closed.sessionId,
      source: 'resume',
      cwd: closed.cwd,
      transcript_path: path.join(dir, 'projects', 'app', `${closed.sessionId}.jsonl`),
    });
    nextCheck(2);
    expect(inOffice()).toEqual([closed.sessionId]);
  });

  it('still knows after a restart that a session which ended meanwhile is over', () => {
    const ended = session();
    running(ended);
    startOffice();
    runtime.dispose();

    running();
    startOffice();
    // A scanner takes its fresh transcript for a running session.
    store.set(
      9,
      createAgentState({
        id: 9,
        sessionId: ended.sessionId,
        isExternal: true,
        projectDir: dir,
        jsonlFile: path.join(dir, 'projects', 'app', `${ended.sessionId}.jsonl`),
      }),
    );
    nextCheck(2);
    expect(store.size).toBe(0);
  });
});

describe('Running sessions as Claude Code records them', () => {
  const DEAD_PID = 2 ** 31 - 2;
  let dir: string;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pxl-running-'));
  });
  afterEach(() => removeTempDir(dir));
  const write = (name: string, text: string) => fs.writeFileSync(path.join(dir, name), text);
  const record = (pid: number, fields: object) =>
    write(`${String(pid)}.json`, JSON.stringify({ pid, startedAt: Date.now(), ...fields }));

  it('lists the sessions of live processes, with or without an inbox', () => {
    record(process.pid, { sessionId: 'a', cwd: '/w', kind: 'interactive', status: 'busy' });
    record(DEAD_PID, { sessionId: 'dead', kind: 'interactive' });
    write(`${String(process.pid)}.key`, 'secret');
    expect(readRunningSessions(dir)).toEqual({
      sessions: [
        { sessionId: 'a', processId: process.pid, cwd: '/w', interactive: true, busy: true },
      ],
      complete: true,
    });
  });

  it('says when it could not read: no folder is not "none", a half-written record is not "gone"', () => {
    expect(readRunningSessions(path.join(dir, 'missing'))).toBeNull();
    write(`${String(process.pid)}.json`, '{"pid":');
    expect(readRunningSessions(dir)).toEqual({ sessions: [], complete: false });
  });

  it('passes over a record from before the machine started, whose pid is another program now', () => {
    record(process.pid, { sessionId: 'old', startedAt: 1_000_000 });
    expect(readRunningSessions(dir, 2_000_000)).toEqual({ sessions: [], complete: true });
  });
});
