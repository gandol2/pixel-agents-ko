import { describe, expect, it } from 'vitest';

import { isNameless } from '../src/office/nameless.js';

type Who = Parameters<typeof isNameless>[0];
const AGENT: Who = { isSubagent: false };

describe('isNameless', () => {
  it.each<[string, Partial<Who>, boolean]>([
    ['an agent with no Nickname', {}, true],
    ['an agent with a Nickname', { nickname: 'Ada' }, false],
    ['a Sub-agent', { isSubagent: true }, false],
    ['a Teammate', { agentName: 'tester', leadAgentId: 1 }, false],
    ["the Intro's greeter", { isGreeter: true }, false],
  ])('%s: %s', (_, over, expected) => {
    expect(isNameless({ ...AGENT, ...over })).toBe(expected);
  });
});
