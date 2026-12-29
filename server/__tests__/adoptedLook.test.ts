/** A session the office did not start keeps its Directory's name and character,
 *  and its Nickname, when the office restarts (adoptExternalSessionFromHook). */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AgentStateStore } from '../src/agentStateStore.js';
import { readConfig, writeConfig } from '../src/configPersistence.js';
import { recordConversationLooks } from '../src/conversations.js';
import { DismissalTracker } from '../src/dismissalTracker.js';
import { adoptExternalSessionFromHook, setDismissalTracker } from '../src/fileWatcher.js';
import type { AgentState } from '../src/types.js';
import { directoryRunIn, setAttributionDirectories } from '../src/worktreeAttribution.js';
import { projectDirNameOf } from '../src/worktreeLocation.js';
import { removeTempDir } from './helpers/removeTempDir.js';

describe('an adopted session', () => {
  let root: string;
  let home: string;
  let other: string;
  let stop: Array<() => void> = [];

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'pxl-adopted-'));
    home = path.join(root, 'secretary');
    other = path.join(root, 'other');
    for (const dir of [home, other]) fs.mkdirSync(dir);
    const directories = [{ name: '비서', path: home, characters: [4] }];
    writeConfig({ ...readConfig(), directories });
    setAttributionDirectories(() => directories);
    setDismissalTracker(new DismissalTracker());
  });

  afterEach(() => {
    for (const end of stop) end();
    stop = [];
    setAttributionDirectories(() => []);
    writeConfig({ ...readConfig(), directories: [] });
    fs.rmSync(path.join(os.homedir(), '.pixel-agents', 'conversations.json'), { force: true });
    removeTempDir(root);
  });

  /** A new office (a restart: nothing kept but the files) adopting sessions. */
  function office() {
    const store = new AgentStateStore();
    const watchers = new Map<number, fs.FSWatcher>();
    const polls = new Map<number, ReturnType<typeof setInterval>>();
    stop.push(() => {
      for (const watcher of watchers.values()) watcher.close();
      for (const poll of polls.values()) clearInterval(poll);
    });
    const next = { current: 1 };
    const adopt = (session: string, cwd: string): AgentState => {
      const file = path.join(root, `${session}.jsonl`);
      fs.writeFileSync(file, '');
      const known = new Set<string>();
      const none = new Map<number, ReturnType<typeof setTimeout>>();
      adoptExternalSessionFromHook(
        ...([session, file, cwd, known, next, store, watchers, polls, none, none] as const),
        () => {},
      );
      return [...store.values()].find((a) => a.sessionId === session)!;
    };
    return { store, adopt };
  }

  it('wears its Directory’s name and character, in every conversation and after a restart', () => {
    for (const session of ['s1', 's1', 's2']) {
      expect(office().adopt(session, home)).toMatchObject({ directoryName: '비서', palette: 4 });
    }
  });

  it('a second one there wears another character, and each keeps its own after a restart', () => {
    const before = office();
    before.adopt('s1', home);
    const second = before.adopt('s2', home);
    expect(second).toMatchObject({ directoryName: '비서' });
    expect(second.palette).not.toBe(4);
    recordConversationLooks(before.store, { '1': {}, '2': {} });

    const after = office();
    expect(after.adopt('s1', home).palette).toBe(4);
    expect(after.adopt('s2', home).palette).toBe(second.palette);
  });

  it('gets its Nickname back; the Directory’s character wins over a random one worn before', () => {
    const before = office();
    const agent = before.adopt('s1', home);
    agent.palette = 2;
    agent.nickname = '비서실장';
    recordConversationLooks(before.store, { '1': {} });
    expect(office().adopt('s1', home)).toMatchObject({ palette: 4, nickname: '비서실장' });
  });

  it('elsewhere: the character it wore before, unless someone wears it by now', () => {
    const before = office();
    const agent = before.adopt('s3', other);
    expect(agent.directoryName).not.toBe('비서');
    expect(agent.palette).not.toBe(4);
    recordConversationLooks(before.store, { '1': {} });
    expect(office().adopt('s3', other).palette).toBe(agent.palette);

    const after = office();
    after.adopt('s4', other).palette = agent.palette;
    expect(after.adopt('s3', other).palette).not.toBe(agent.palette);
  });

  it('is found by its project dir when only that is known; a folder inside is not it', () => {
    const filedAs = path.join(root, projectDirNameOf(home)!);
    expect(directoryRunIn(undefined, filedAs)?.name).toBe('비서');
    expect(directoryRunIn(path.join(home, 'sub'), filedAs)).toBeUndefined();
    expect(directoryRunIn(undefined, path.join(root, 'x'))).toBeUndefined();
  });
});
