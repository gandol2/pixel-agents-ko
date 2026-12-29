/** The dress code: a Nickname names a character, whoever wears it and however
 *  often its agent leaves and returns; the Area and the model colour it. */

/* eslint-disable pixel-agents/no-inline-colors -- the colours under test are data, not UI colours */

import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { CharacterProfile } from '../../core/src/characterProfiles.js';
import { HAT_OUTLINE } from '../../core/src/characters/art/artColors.js';
import {
  characterForNickname,
  dressedSheet,
  hatColorOf,
  rankOf,
} from '../../core/src/characters/dressCode.js';
import { DEFAULT_CHARACTER_PROFILES } from '../../core/src/defaultCharacterProfiles.js';
import { similarArea } from '../../core/src/layout/areaColors.js';
import { createAgentState } from '../src/agentState.js';
import { AgentStateStore } from '../src/agentStateStore.js';
import { characterRenderer } from '../src/characterArt.js';
import { seedContextUsage } from '../src/contextUsage.js';
import { conversationLook, recordConversationLooks } from '../src/conversations.js';
import {
  assignAdoptedLook,
  assignPaletteIfNeeded,
  dressByNickname,
} from '../src/paletteAssigner.js';
import type { AgentState } from '../src/types.js';
import { directoryRunIn, setAttributionDirectories } from '../src/worktreeAttribution.js';
import { removeTempDir } from './helpers/removeTempDir.js';

const sample = (id: string, name: string, more: Partial<CharacterProfile> = {}) =>
  ({ v: 35, id, name, body: 'flat', shoes: 'sneakers', colors: {}, ...more }) as CharacterProfile;
const CAST: CharacterProfile[] = [
  ...DEFAULT_CHARACTER_PROFILES,
  sample('guard', '경비', { hat: 'badge_cap' }),
  sample('temp', '👤알바'),
  sample('lead', '⭐팀장', { hat: 'plain_cap', full: 'fitted_dress', lanyard: 'lanyard' }),
  sample('member', '🧑‍💼팀원', { hat: 'plain_cap', lanyard: 'lanyard' }),
];
const at = (id: string) => CAST.findIndex((p) => p.id === id);

describe('the character a Nickname names', () => {
  it.each([
    ['경비', 'guard'],
    ['(경비) 문 지키기', 'guard'],
    ['(👤알바) 사무실>복장적용', 'temp'],
    ['(👤알바) 인사팀장 자료 정리', 'temp'],
    ['단기알바', 'temp'],
    ['알바3', 'temp'],
    ['인사팀장', 'lead'],
    ['⭐팀장 비서', 'lead'],
    ['코디', 'member'],
    ['검토원2', 'member'],
    ['👍', 'member'],
  ])('%s: %s', (nickname, id) => {
    expect(characterForNickname(CAST, nickname)).toBe(at(id));
  });

  it('a surname keeps the character: 김비서 wears 비서, and is a lead', () => {
    for (const nickname of ['김비서', '(김비서) 팀장 · 접수·전달·보고']) {
      expect(characterForNickname(CAST, nickname)).toBe(characterForNickname(CAST, '비서'));
      expect(rankOf(nickname)).toBe('lead');
    }
    const noSecretary = CAST.filter((p) => p.name !== '비서');
    expect(characterForNickname(noSecretary, '김비서')).toBe(
      characterForNickname(noSecretary, '인사팀장'),
    );
    // One named so exactly comes first.
    const both = [...CAST, { ...CAST[0], id: 'kim', name: '김비서' }];
    expect(characterForNickname(both, '김비서')).toBe(CAST.length);
  });

  it('names none without a rank sample in the cast', () => {
    expect(characterForNickname(DEFAULT_CHARACTER_PROFILES, 'Nova')).toBeUndefined();
    expect(rankOf('코디')).toBe('member');
  });

  it('a hat colour for each model, by id or alias', () => {
    expect(['claude-haiku-5-5', 'claude-sonnet-5-6', 'opus', 'claude-fable-5-2'].map(hatColorOf))
      // The user's own colours (2026-12-29).
      .toEqual(['#ffffff', '#4cc26b', '#0072b2', '#a4161a']);
    expect(hatColorOf('gpt')).toBeNull();
    expect(hatColorOf(undefined)).toBeNull();
  });
});

describe('the dress', () => {
  const renderer = characterRenderer();
  /** The colours of a sheet's first frame, with how many pixels wear each. */
  const colours = (sheet: Uint8ClampedArray) => {
    const out = new Map<string, number>();
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 16; x++) {
        const [r, g, b, a] = sheet.subarray((y * 128 + x) * 4);
        if (a < 2) continue;
        const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
        out.set(hex, (out.get(hex) ?? 0) + 1);
      }
    }
    return out;
  };
  const draw = (id: string, skin: string | null, hat: string | null) =>
    colours(dressedSheet(renderer, CAST[at(id)], { skin, hat }));

  it.each(['#ffffff', '#4cc26b', '#0072b2', '#a4161a'])(
    'a sample wears the Area on its body and the model %s on an outlined hat',
    (hat) => {
      const seen = draw('member', '#a8e6a1', hat);
      expect(seen.get('#a8e6a1') ?? 0).toBeGreaterThan(20);
      expect(seen.get(hat) ?? 0).toBeGreaterThan(5);
      expect(seen.get(HAT_OUTLINE) ?? 0).toBeGreaterThan(10);
    },
  );

  it('a character of its own takes the Area’s colour and keeps its hat', () => {
    const seen = draw('guard', '#a8e6a1', '#a4161a');
    expect(seen.get('#a8e6a1') ?? 0).toBeGreaterThan(5);
    expect(seen.has('#a4161a')).toBe(false);
    expect(seen.has(HAT_OUTLINE)).toBe(false);
  });
});

describe('an agent with a Nickname', () => {
  let store: AgentStateStore;
  let root: string;
  const files = path.join(os.homedir(), '.pixel-agents');

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'pxl-dress-'));
    fs.mkdirSync(files, { recursive: true });
    fs.writeFileSync(path.join(files, 'characters.json'), JSON.stringify(CAST));
    store = new AgentStateStore();
  });
  afterEach(() => {
    setAttributionDirectories(() => []);
    for (const name of ['characters.json', 'conversations.json']) {
      fs.rmSync(path.join(files, name), { force: true });
    }
    removeTempDir(root);
  });

  const agent = (id: number, sessionId: string, more: Partial<AgentState> = {}): AgentState =>
    createAgentState({
      id,
      sessionId,
      projectDir: root,
      jsonlFile: path.join(root, `${sessionId}.jsonl`),
      isExternal: true,
      ...more,
    });

  it('returns as the same character, though another agent wears it meanwhile', () => {
    const first = agent(1, 's1', { nickname: '경비' });
    assignPaletteIfNeeded(first, store);
    store.set(1, first);
    recordConversationLooks(store, { 1: {} });
    expect(first).toMatchObject({ palette: at('guard'), repeat: 0 });

    // The office after it left: someone else wears its character.
    const later = new AgentStateStore();
    later.set(7, agent(7, 'other', { palette: at('guard'), repeat: 0 }));
    const back = agent(8, 's1');
    assignAdoptedLook(back, later, undefined);
    expect(back).toMatchObject({ nickname: '경비', palette: at('guard'), repeat: 0 });
    // And in a new conversation under the same Nickname.
    const anew = agent(9, 's9', { nickname: '경비' });
    assignPaletteIfNeeded(anew, later);
    expect(anew).toMatchObject({ palette: at('guard'), repeat: 0 });
  });

  it('restored in another look (saved before the dress code) is dressed', () => {
    const saved = agent(1, 's1', { nickname: '인사팀장', palette: 1, repeat: 2 });
    assignPaletteIfNeeded(saved, store);
    expect(saved).toMatchObject({ palette: at('lead'), repeat: 0 });
  });

  it('keeps a character picked for it, also when it returns', () => {
    const picked = agent(1, 's1', { nickname: '코디' });
    assignPaletteIfNeeded(picked, store, { picked: 2 });
    store.set(1, picked);
    recordConversationLooks(store, { 1: {} });
    recordConversationLooks(store, { 1: { seatId: 'chair' } });
    expect(conversationLook('s1')).toMatchObject({ palette: 2, picked: true });
    expect(dressByNickname(picked)).toBe(false);

    const back = agent(2, 's1');
    assignAdoptedLook(back, new AgentStateStore(), undefined);
    expect(back).toMatchObject({ nickname: '코디', palette: 2 });
  });

  it('without one, or with no dress code in the cast, is left to the usual pick', () => {
    const nameless = agent(1, 's1', { palette: 3, repeat: 1 });
    assignPaletteIfNeeded(nameless, store);
    expect(nameless).toMatchObject({ palette: 3, repeat: 1 });
  });

  it('its model is read from its transcript and told to the office', () => {
    const heard: unknown[] = [];
    store.on('broadcast', (message) => heard.push(message));
    const running = agent(1, 's1');
    const usage = { input_tokens: 5, cache_read_input_tokens: 100 };
    fs.writeFileSync(
      running.jsonlFile,
      ['claude-sonnet-5-6', 'claude-opus-5-6']
        .map((model) => `${JSON.stringify({ type: 'assistant', message: { model, usage } })}\n`)
        .join(''),
    );
    store.set(1, running);
    seedContextUsage(1, store);
    expect(running.model).toBe('claude-opus-5-6');
    expect(heard).toContainEqual({ type: 'agentModel', id: 1, model: 'claude-opus-5-6' });
  });

  it('in a git worktree kept outside its Directory is that Directory’s agent', () => {
    const repo = path.join(root, 'office');
    const elsewhere = path.join(root, 'worktrees', 'feat-x');
    fs.mkdirSync(repo);
    const git = (...args: string[]) =>
      execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], {
        cwd: repo,
        stdio: 'ignore',
      });
    git('init');
    git('commit', '--allow-empty', '-m', 'x');
    git('worktree', 'add', elsewhere);
    fs.mkdirSync(path.join(elsewhere, 'sub'));
    setAttributionDirectories(() => [{ name: '픽셀 사무실', path: repo }]);
    for (const cwd of [repo, elsewhere, path.join(elsewhere, 'sub')]) {
      expect(directoryRunIn(cwd, undefined)?.name).toBe('픽셀 사무실');
    }
    // A folder of the Directory's own checkout is still not the Directory.
    fs.mkdirSync(path.join(repo, 'sub'));
    expect(directoryRunIn(path.join(repo, 'sub'), undefined)).toBeUndefined();
    expect(directoryRunIn(root, undefined)).toBeUndefined();
  });
});

describe('similarArea', () => {
  const areas = [
    { label: '비서', color: '#a8e6a1' },
    { label: '잡일', color: '#c9b6f2' },
    { label: '새 구역', color: '#b8e0c8' },
  ];
  it('names the Area whose colour looks like this one’s', () => {
    expect(similarArea(areas[0], areas)?.label).toBe('새 구역');
    expect(similarArea(areas[1], areas)).toBeUndefined();
  });
});
