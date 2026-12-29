/* eslint-disable pixel-agents/no-inline-colors -- the colours under test are data, not UI colours */

import { afterEach, describe, expect, it } from 'vitest';

import type { OfficeLayout } from '../../core/src/layout/types.js';
import { OfficeState } from '../src/office/engine/officeState.js';
import { guiseOf, guiseOfAgent, registerGuiseOffice } from '../src/office/guise.js';

const LAYOUT = {
  version: 1,
  cols: 4,
  rows: 4,
  tiles: new Array<number>(16).fill(1),
  furniture: [],
  areas: [
    { label: 'Desk', color: '#a8e6a1' },
    { label: '잡일', color: '#c9b6f2' },
  ],
} as unknown as OfficeLayout;

function office(): OfficeState {
  const os = new OfficeState(LAYOUT);
  os.setAreaMappings({ repo: ['Desk'] });
  registerGuiseOffice({
    areaColorOf: (ch) => os.areaColorOf(ch),
    character: (id) => os.characters.get(id),
  });
  return os;
}

describe('guiseOf', () => {
  afterEach(() => registerGuiseOffice({ areaColorOf: () => null, character: () => undefined }));

  it('dresses a named agent in its Area and model, its sub-agents alike', () => {
    const os = office();
    os.addAgent(1, 0, 0, undefined, true, 'repo');
    os.setAgentNickname(1, '코디');
    os.setAgentModel(1, 'claude-opus-5-6');
    const dress = { skin: '#a8e6a1', hat: '#0072b2' };
    expect(guiseOfAgent(1)).toEqual(dress);
    const sub = os.characters.get(os.addSubagent(1, 'tool'))!;
    expect(guiseOf(sub)).toEqual(dress);
  });

  it('a nameless agent is a ghost in the Area named like its Directory; its sub-agents are not', () => {
    const os = office();
    os.addAgent(2, 0, 0, undefined, true, '잡일');
    expect(guiseOfAgent(2)).toEqual({ ghost: true, color: '#c9b6f2' });
    expect(guiseOf(os.characters.get(os.addSubagent(2, 'tool'))!)).toBeUndefined();
  });

  it('knows nothing of an agent that is not in the office', () => {
    office();
    expect(guiseOfAgent(9)).toBeUndefined();
    expect(guiseOfAgent(undefined)).toBeUndefined();
  });
});
