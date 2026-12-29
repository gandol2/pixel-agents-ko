/* eslint-disable pixel-agents/no-inline-colors -- the test layout paints its own Areas */
/**
 * Seats the server gives (seating/): the project an agent is on, its seat in that
 * project's Area, standing when the Area is full, and one truth for every office —
 * through the standalone StateAdapter, as cli.ts wires it.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CatalogSource } from '../../core/src/layout/index.js';
import { heldSeat, parseStandingSpot } from '../../core/src/layout/standingSpot.js';
import { normalizeProjectPath } from '../../core/src/normalizeProjectPath.js';
import { toPersistedAgent } from '../src/agentPersistence.js';
import { AgentRuntime } from '../src/agentRuntime.js';
import { createAgentState } from '../src/agentState.js';
import { AgentStateStore } from '../src/agentStateStore.js';
import { handleClientMessage } from '../src/clientMessageHandler.js';
import { recordConversationLooks } from '../src/conversations.js';
import { claudeProvider } from '../src/providers/hook/claude/claude.js';
import { projectOfAgent } from '../src/seating/agentProject.js';
import { SeatingStateAdapter } from '../src/seating/seatingStateAdapter.js';
import type { AgentState } from '../src/types.js';
import { setAttributionDirectories } from '../src/worktreeAttribution.js';
import { gitIn, makeRepo, removeTempRepos } from './fixtures/gitRepos.js';
import { loadBundledAssets } from './helpers/officeMcpHarness.js';
import { removeTempDir } from './helpers/removeTempDir.js';

type Message = Record<string, any>;

const COLS = 24;
const ROWS = 6;
const areaOfCol = (col: number) => (col < 8 ? 'Red' : col < 16 ? 'Blue' : null);

let catalog: readonly CatalogSource[];
let chair: string;
let home: string;
let root: string;
let previousHome: string | undefined;
let layout: Message;
let mappings: Record<string, string[]>;
let directories: Array<{ name: string; path: string }>;
let adapters: SeatingStateAdapter[];

beforeAll(async () => {
  catalog = (await loadBundledAssets()).furniture.catalog as readonly CatalogSource[];
  chair = catalog.find((c) => c.category === 'chairs' && c.footprintW === 1)!.id;
}, 30_000);

/** Two chairs per Area, and `plain` ones in no Area. */
function office(plain = 0): Message {
  const chairs = [1, 3, 9, 11, ...[17, 19].slice(0, plain)];
  return {
    version: 1,
    cols: COLS,
    rows: ROWS,
    tiles: new Array(COLS * ROWS).fill(1),
    furniture: chairs.map((col) => ({ uid: `seat-${col}`, type: chair, col, row: 2 })),
    areas: [
      { label: 'Red', color: '#ff0000' },
      { label: 'Blue', color: '#0000ff' },
    ],
    areaTiles: Array.from({ length: COLS * ROWS }, (_, i) => areaOfCol(i % COLS)),
  };
}

beforeEach(() => {
  previousHome = process.env.HOME;
  home = fs.mkdtempSync(path.join(os.tmpdir(), 'pxl-seats-home-'));
  process.env.HOME = home;
  fs.mkdirSync(path.join(home, '.pixel-agents'), { recursive: true });
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'pxl-seats-work-'));
  layout = office();
  mappings = { red: ['Red'] };
  directories = [
    { name: 'red', path: folder('red') },
    { name: 'Blue', path: folder('blue') }, // no mapping: the Area of the same name
  ];
  adapters = [];
});

afterEach(() => {
  for (const adapter of adapters) adapter.dispose();
  setAttributionDirectories(() => []);
  vi.useRealTimers();
  process.env.HOME = previousHome;
  removeTempDir(home);
  removeTempDir(root);
  removeTempRepos();
});

function folder(name: string): string {
  const at = path.join(root, name);
  fs.mkdirSync(at, { recursive: true });
  return at;
}

/** A transcript filed as the CLI files a session run in `cwd`. */
function transcript(session: string, cwd: string): string {
  const dir = path.join(home, '.claude', 'projects', normalizeProjectPath(cwd));
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${session}.jsonl`);
  const long = { type: 'queue-operation', content: 'x'.repeat(100_000) };
  fs.writeFileSync(file, `${JSON.stringify(long)}\n${JSON.stringify({ type: 'user', cwd })}\n`);
  return file;
}

function open(): { store: AgentStateStore; adapter: SeatingStateAdapter; sent: Message[] } {
  const store = new AgentStateStore();
  const adapter = new SeatingStateAdapter({ namespace: 'standalone' });
  adapters.push(adapter);
  store.setAdapter(adapter);
  adapter.seatAgents({
    store,
    places: {
      layout: () => layout,
      catalog: () => catalog,
      directories: () => directories,
      readAreaMappings: () => mappings,
    },
    shellPieces: () => [],
  });
  const sent: Message[] = [];
  store.on('broadcast', (message) => sent.push(message));
  return { store, adapter, sent };
}

function agent(id: number, cwd: string, extra: Partial<AgentState> = {}): AgentState {
  const session = extra.sessionId ?? `session-${id}`;
  const jsonlFile = transcript(session, cwd);
  return createAgentState({
    id,
    sessionId: session,
    isExternal: true,
    projectDir: path.dirname(jsonlFile),
    jsonlFile,
    palette: 0,
    repeat: 0,
    directoryName: 'code', // the last piece of a folder's name, as the scanner guesses
    ...extra,
  });
}

const join = (store: AgentStateStore, id: number, cwd: string, extra?: Partial<AgentState>) => {
  store.set(id, agent(id, cwd, extra));
  return store.get(id)!;
};
const areaOf = (seatId: string | undefined) =>
  heldSeat(seatId) ? areaOfCol(Number(seatId!.split('-')[1])) : undefined;
const standsIn = (seatId: string | undefined) => {
  const spot = parseStandingSpot(seatId);
  return spot ? areaOfCol(spot.col) : undefined;
};
/** The places every office was last told. */
const announced = (sent: Message[]): Message =>
  sent.filter((m) => m.type === 'existingAgents').at(-1)!;
/** What an office's own automatic save sends: its picture, not the server's. */
const save = (store: AgentStateStore, seats: Message) =>
  handleClientMessage({ type: 'saveAgentSeats', seats }, () => {}, {
    store,
    cache: null,
    privileged: true,
  });

describe('the project an agent is on', () => {
  it('is the Directory its folder is in, by its transcript when the CLI has not said', () => {
    const inside = folder('red/deep/er');
    const { store } = open();
    expect(join(store, 1, inside).directoryName).toBe('red');
    expect(join(store, 2, path.join(root, 'blue')).directoryName).toBe('Blue');
  });

  it("is the original repository's Directory for a worktree kept elsewhere (Paseo's)", () => {
    const repo = makeRepo();
    const linked = path.join(home, '.paseo', 'worktrees', '18rswpi5', 'feat-dress-code');
    fs.mkdirSync(path.dirname(linked), { recursive: true });
    gitIn(repo, 'worktree', 'add', '-b', 'feat/x', linked);
    directories.push({ name: 'red', path: repo });
    const { store } = open();
    const joined = join(store, 1, linked);
    expect(joined.directoryName).toBe('red');
    expect(areaOf(joined.seatId)).toBe('Red');
    gitIn(repo, 'worktree', 'remove', '--force', linked);
  });

  it('is named after its repository when that is no Directory', () => {
    const repo = makeRepo();
    fs.mkdirSync(path.join(repo, 'src'));
    const at = { cwd: path.join(repo, 'src'), jsonlFile: '', projectDir: '' };
    expect(projectOfAgent(at, directories)).toEqual({
      name: path.basename(repo),
      isDirectory: false,
    });
  });

  it('never counts the home folder as the Directory of what is under it', () => {
    const under = path.join(home, 'elsewhere');
    fs.mkdirSync(under);
    const at = { cwd: under, jsonlFile: '', projectDir: '' };
    expect(projectOfAgent(at, [{ name: 'home', path: home }])?.isDirectory).toBe(false);
    fs.rmdirSync(under);
  });
});

describe('seats', () => {
  it('are in the Area of the project, mapped or of the same name', () => {
    const { store } = open();
    expect(areaOf(join(store, 1, path.join(root, 'red')).seatId)).toBe('Red');
    expect(areaOf(join(store, 2, path.join(root, 'blue')).seatId)).toBe('Blue');
  });

  it('run out: the next one stands in its own Area, and sits down when one leaves', () => {
    vi.useFakeTimers();
    const { store, sent } = open();
    const red = path.join(root, 'red');
    const seated = [1, 2].map((id) => join(store, id, red).seatId);
    const [third, fourth] = [3, 4].map((id) => join(store, id, red));
    expect(standsIn(third.seatId)).toBe('Red');
    expect(standsIn(fourth.seatId)).toBe('Red');
    expect(fourth.seatId).not.toBe(third.seatId);
    // Blue still has both its seats.
    expect(areaOf(join(store, 5, path.join(root, 'blue')).seatId)).toBe('Blue');

    store.delete(1);
    vi.advanceTimersByTime(500);
    expect(third.seatId).toBe(seated[0]);
    expect(standsIn(fourth.seatId)).toBe('Red');
    const told = announced(sent);
    expect(told.agentMeta[3].seatId).toBe(seated[0]);
  });

  it('of an agent with no Area are none of a project, or it stands outside them', () => {
    layout = office(1);
    const { store } = open();
    const other = folder('other');
    expect(areaOf(join(store, 1, other).seatId)).toBeNull();
    // Red and Blue are projects' Areas; these chairs are at no desk, so a lounge's.
    expect(heldSeat(join(store, 2, other).seatId)).toBeDefined();
  });

  it('are the server’s: an office saving its own picture changes nothing', () => {
    const { store, adapter } = open();
    const one = join(store, 1, path.join(root, 'red'));
    const before = one.seatId;
    save(store, { 1: { palette: 0, repeat: 0, seatId: 'seat-9' } });
    expect(adapter.loadSeats()[1].seatId).toBe(before);
  });

  it('move when the user sends an agent by hand, and every office is told', () => {
    vi.useFakeTimers();
    const { store, adapter, sent } = open();
    join(store, 1, path.join(root, 'red'));
    save(store, { 1: { palette: 0, repeat: 0, seatId: 'seat-9', moved: true } });
    vi.advanceTimersByTime(500);
    expect(adapter.loadSeats()[1].seatId).toBe('seat-9');
    expect(announced(sent).agentMeta[1].seatId).toBe('seat-9');
    // A layout edit elsewhere leaves the user's choice alone.
    store.broadcast({ type: 'layoutLoaded' });
    vi.advanceTimersByTime(500);
    expect(adapter.loadSeats()[1].seatId).toBe('seat-9');
  });

  it('follow the Areas when they change', () => {
    vi.useFakeTimers();
    const { store } = open();
    const one = join(store, 1, path.join(root, 'red'));
    mappings = { red: ['Blue'] };
    store.broadcast({ type: 'areaMappingsLoaded', mappings });
    vi.advanceTimersByTime(500);
    expect(areaOf(one.seatId)).toBe('Blue');
  });

  it('asked for by name are given; a resumed one only where the agent belongs', () => {
    const { store } = open();
    const red = path.join(root, 'red');
    const asked = join(store, 1, red, { seatId: 'seat-9' });
    expect(asked.seatId).toBe('seat-9');
    const resumed = agent(2, red, { seatId: 'seat-11' });
    const old = new AgentStateStore();
    old.set(2, resumed);
    recordConversationLooks(old, { 2: { seatId: 'seat-11' } });
    store.set(2, resumed);
    expect(areaOf(resumed.seatId)).toBe('Red');
  });

  it('are told again once an agent is in: an office connecting then has no layout yet', () => {
    vi.useFakeTimers();
    const { store, sent } = open();
    const one = join(store, 1, path.join(root, 'red'));
    expect(sent).toEqual([]);
    vi.advanceTimersByTime(500);
    expect(sent.map((m) => [m.type, m.agentMeta?.[1].seatId])).toEqual([
      ['existingAgents', one.seatId],
    ]);
  });

  it('put a Teammate beside its Lead', () => {
    vi.useFakeTimers();
    layout = office();
    layout.furniture.push({ uid: 'seat-6', type: chair, col: 6, row: 2 });
    const { store } = open();
    const red = path.join(root, 'red');
    const lead = join(store, 1, red, { seatId: 'seat-6' });
    const mate = join(store, 2, red, { leadAgentId: 1, sessionId: 'mate' });
    expect([lead.seatId, mate.seatId]).toEqual(['seat-6', 'seat-3']);
  });
});

describe('after a restart', () => {
  it('every agent is back in its seat, under another number too', () => {
    const red = path.join(root, 'red');
    const first = open();
    const seats = [1, 2].map((id) => join(first.store, id, red).seatId);
    first.adapter.dispose();

    const { store } = open();
    // The other way round, and renumbered.
    expect(join(store, 12, red, { sessionId: 'session-2' }).seatId).toBe(seats[1]);
    expect(join(store, 11, red, { sessionId: 'session-1' }).seatId).toBe(seats[0]);
  });

  it('a saved agent’s seat waits for it while a new one comes in', () => {
    const red = path.join(root, 'red');
    const first = open();
    const seats = [1, 2].map((id) => join(first.store, id, red).seatId);
    first.store.persist();
    first.adapter.dispose();

    const { store, adapter } = open();
    const saved = adapter.loadAgents();
    expect(standsIn(join(store, 9, red).seatId)).toBe('Red');
    adapter.saveAgents(saved);
    new AgentRuntime(store, claudeProvider).restoreExternalAgents();
    expect([1, 2].map((id) => store.get(id)!.seatId)).toEqual(seats);
  });

  it('the first one with this seating moves whoever sat in another Area, and keeps a copy', () => {
    const red = path.join(root, 'red');
    const state = path.join(home, '.pixel-agents', 'standalone-state.json');
    const saved = [1, 2].map((id) => toPersistedAgent(agent(id, red)));
    const before = JSON.stringify({
      agents: saved,
      seats: { 1: { seatId: 'seat-9' }, 2: { seatId: 'seat-3' } },
    });
    fs.writeFileSync(state, before);

    const { store } = open();
    new AgentRuntime(store, claudeProvider).restoreExternalAgents();
    expect(store.get(1)!.directoryName).toBe('red');
    expect([1, 2].map((id) => store.get(id)!.seatId)).toEqual(['seat-1', 'seat-3']);
    expect(fs.readFileSync(`${state}.before-agent-seats`, 'utf-8')).toBe(before);
  });
});

it('what is announced is what a connecting office is sent', async () => {
  vi.useFakeTimers();
  const { store, sent } = open();
  const red = path.join(root, 'red');
  join(store, 1, red, { nickname: 'One', model: 'opus' });
  join(store, 2, red, {
    isExternal: false,
    worktree: { name: 'w', path: red, branch: 'b' },
  });
  store.broadcast({ type: 'layoutLoaded' });
  vi.advanceTimersByTime(500);
  vi.useRealTimers();
  const snapshot: Message[] = [];
  handleClientMessage({ type: 'webviewReady' }, (m: Message) => snapshot.push(m), {
    store,
    cache: null,
    privileged: false,
  });
  await vi.waitFor(() => expect(snapshot.some((m) => m.type === 'existingAgents')).toBe(true));
  expect(announced(sent)).toEqual(snapshot.find((m) => m.type === 'existingAgents'));
});
