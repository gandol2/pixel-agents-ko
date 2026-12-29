/** Who may do what over /mcp (server/src/mcp/secretary.ts): the secretary's key
 *  opens every tool, a team member's and an office agent's only some of them. */

import type { Client } from '@modelcontextprotocol/sdk/client/index.js';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';

import { BASIC_TOOLS, TEAM_TOOLS } from '../src/mcp/secretary.js';
import { OFFICE_TOOLS } from '../src/mcp/tools/index.js';
import { useStandaloneOffice, waitFor } from './helpers/officeMcpHarness.js';
import { removeTempDir } from './helpers/removeTempDir.js';

const KEY = 'k'.repeat(64);
const TEAM_KEY = 't'.repeat(64);

describe('callers of the Pixel Office MCP (composed server, mock-claude in a PTY)', () => {
  const h = useStandaloneOffice({
    name: 'pxl-office-secretary',
    env: { PIXEL_AGENTS_MOCK_STDIN: '1' },
    launch: true,
    close: true,
    grant: true,
    agentAccess: 'team',
  });
  const keyFile = (name = 'secretary') => path.join(h.home, '.pixel-agents', `${name}.json`);
  const connect = (access: Record<string, unknown> = { access: 'full' }) => {
    fs.writeFileSync(keyFile(), JSON.stringify({ url: '', token: KEY, ...access }));
    fs.writeFileSync(keyFile('team'), JSON.stringify({ url: '', token: TEAM_KEY }));
  };
  const toolNames = async (client: Client) =>
    (await client.listTools()).tools.map((t) => t.name).sort();

  it('is refused without its key file, with a wrong key, and once disconnected', async () => {
    await expect(h.mcpClient(KEY)).rejects.toThrow(/Unknown or revoked/);
    connect();
    await expect(h.mcpClient('x'.repeat(64))).rejects.toThrow(/Unknown or revoked/);
    for (const [key, name] of [
      [KEY, 'secretary'],
      [TEAM_KEY, 'team'],
    ]) {
      const client = await h.mcpClient(key);
      fs.rmSync(keyFile(name));
      await expect(client.listTools()).rejects.toThrow(/Unknown or revoked/);
    }
  });

  it('gives the secretary every tool, and the others the team ones', async () => {
    connect();
    expect(await toolNames(await h.mcpClient(KEY))).toEqual(OFFICE_TOOLS.map((t) => t.name).sort());
    expect(await toolNames(await h.mcpClient(TEAM_KEY))).toEqual([...TEAM_TOOLS].sort());
    const { client } = await h.launchAgent();
    expect(await toolNames(client)).toEqual([...TEAM_TOOLS, 'tutorial', 'visit'].sort());
  });

  it("keeps a key the user did not give full access at what it had: today's 14 tools, no prompts", async () => {
    const before = [
      'close_agent',
      'edit_layout',
      'get_feature_guide',
      'get_layout',
      'launch_agent',
      'list_agents',
      'list_catalog',
      'list_characters',
      'list_directories',
      'picture_layout',
      'read_agent_terminal',
      'rename_agent',
      'send_message',
      'undo_layout_edit',
    ];
    expect([...BASIC_TOOLS].sort()).toEqual(before);
    const { id } = await h.launchAgent();
    h.store.get(id)!.permissionSent = true;
    for (const access of [{}, { access: 'basic' }, { access: true }]) {
      connect(access);
      const client = await h.mcpClient(KEY);
      expect(await toolNames(client)).toEqual(before);
      expect(client.getInstructions()).toMatch(/cannot answer prompts/);
      expect((await h.callJson(client, 'edit_characters', {})).error).toMatch(/needs full access/);
      const [keys] = await h.sendMessage(client, { to: [id], keys: ['enter'] });
      expect(keys).toMatchObject({ delivered: false });
    }
    // Given it, the same key has it on its next request.
    connect();
    const client = await h.mcpClient(KEY);
    expect(await toolNames(client)).toContain('edit_directories');
    expect(client.getInstructions()).toMatch(/only when the user has said what to answer/);
  });

  it('takes a key that is in both files for the team one', async () => {
    connect();
    fs.copyFileSync(keyFile(), keyFile('team'));
    expect(await toolNames(await h.mcpClient(KEY))).toEqual([...TEAM_TOOLS].sort());
  });

  it('refuses a management tool to a team member and an office agent, naming whose it is', async () => {
    connect();
    const { client: agent } = await h.launchAgent();
    for (const client of [await h.mcpClient(TEAM_KEY), agent]) {
      for (const name of ['edit_directories', 'open_pc_shell', 'type_in_pc_shell']) {
        const refused = await h.callJson(client, name, {});
        expect(refused.error).toMatch(
          new RegExp(`${name} is only for the user and their assistant`),
        );
      }
    }
  });

  it("follows the user's config: office agents at full, team members still not", async () => {
    connect();
    const { client } = await h.launchAgent();
    const file = keyFile('config');
    const config = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
    fs.writeFileSync(file, JSON.stringify({ ...config, officeMcpAgentAccess: 'full' }));
    expect(await toolNames(client)).toContain('edit_directories');
    expect(await toolNames(await h.mcpClient(TEAM_KEY))).not.toContain('edit_directories');
  });

  it('lets the secretary add and remove Directories and Characters', async () => {
    connect();
    const client = await h.mcpClient(KEY);
    const folder = path.join(h.home, 'tori');
    fs.mkdirSync(folder);
    expect(
      await h.callJson(client, 'edit_directories', {
        ops: [{ op: 'add', path: folder, name: 'Tori' }],
      }),
    ).toMatchObject({ applied: 1, directories: [{ name: 'Tori' }] });
    expect(
      await h.callJson(client, 'edit_directories', { ops: [{ op: 'remove', directory: 'Tori' }] }),
    ).toMatchObject({ applied: 1, removed: [{ name: 'Tori' }] });

    expect(
      await h.callJson(client, 'edit_characters', {
        ops: [{ op: 'create_character', name: 'Bom' }],
      }),
    ).toMatchObject({ created: [{ name: 'Bom' }] });
    expect(await h.callJson(client, 'undo_character_edit')).toMatchObject({
      undone: true,
      agent_name: '비서',
    });
  });

  it('lets a team member make a Character and give it to a registered Directory, not register one', async () => {
    connect();
    const folder = path.join(h.home, 'tori');
    fs.mkdirSync(folder);
    const add = { ops: [{ op: 'add', path: folder, name: 'Tori' }] };
    const team = await h.mcpClient(TEAM_KEY);
    expect((await h.callJson(team, 'edit_directories', add)).error).toMatch(/only for the user/);
    await h.callJson(await h.mcpClient(KEY), 'edit_directories', add);

    expect((await h.callTool(team, 'list_wardrobe')).isError).toBe(false);
    expect(
      await h.callJson(team, 'edit_characters', {
        ops: [
          { op: 'create_character', name: 'Bom', ref: 'bom' },
          { op: 'add_to_directory', character: 'bom', directory: 'Tori' },
        ],
      }),
    ).toMatchObject({
      created: [{ name: 'Bom' }],
      directories: [{ directory: 'Tori', characters: [{ name: 'Bom' }] }],
    });
    expect(await h.callJson(team, 'undo_character_edit')).toMatchObject({
      undone: true,
      agent_name: '팀원',
    });
  });

  it('works in every folder: the secretary launches into, messages and closes one not registered', async () => {
    connect();
    const client = await h.mcpClient(KEY);
    const elsewhere = fs.mkdtempSync(path.join(os.tmpdir(), 'pxl-elsewhere-'));
    try {
      const made = await h.callJson(client, 'launch_agent', { directory: elsewhere });
      const id = made.agent_id as number;
      const inOffice = (await h.launchAgent()).id;
      expect((await h.listAgents(client)).map((a) => a.id)).toEqual(
        expect.arrayContaining([id, inOffice]),
      );
      expect(await h.sendMessage(client, { to: [id, inOffice], text: 'hi' })).toEqual([
        { agent_id: id, delivered: true },
        { agent_id: inOffice, delivered: true },
      ]);
      expect(await h.callJson(client, 'close_agent', { agent_id: id })).toMatchObject({
        closed: true,
      });
      await waitFor(() => !h.store.has(id), 'the agent to leave');
      // Windows holds the folder until its terminal's process is gone.
      await waitFor(() => {
        try {
          fs.renameSync(elsewhere, `${elsewhere}x`);
          fs.renameSync(`${elsewhere}x`, elsewhere);
          return true;
        } catch {
          return false;
        }
      }, 'the folder to be free');
    } finally {
      removeTempDir(elsewhere);
    }
  });

  it('only the secretary answers an open prompt', async () => {
    connect();
    const secretary = await h.mcpClient(KEY);
    const { client: agent } = await h.launchAgent();
    const { id } = await h.launchAgent();
    h.store.get(id)!.permissionSent = true;
    for (const client of [await h.mcpClient(TEAM_KEY), agent]) {
      const [keys] = await h.sendMessage(client, { to: [id], keys: ['enter'] });
      expect(keys).toMatchObject({
        delivered: false,
        reason: expect.stringMatching(/cannot press/),
      });
      const [text] = await h.sendMessage(client, { to: [id], text: 'yes' });
      expect(text).toMatchObject({
        delivered: false,
        reason: expect.stringMatching(/waiting for/),
      });
    }
    expect(await h.sendMessage(secretary, { to: [id], keys: ['enter'] })).toEqual([
      { agent_id: id, delivered: true },
    ]);
  });

  it('launches a named agent, renames, messages and closes it as the secretary', async () => {
    connect();
    const client = await h.mcpClient(KEY);
    const made = await h.callJson(client, 'launch_agent', {
      directory: h.workspace,
      nickname: '김대리',
    });
    const id = made.agent_id as number;
    expect(h.store.get(id)).toMatchObject({ nickname: '김대리' });
    expect(h.store.get(id)!.launchedBy).toBeUndefined();

    const heard: Array<Record<string, unknown>> = [];
    const listen = (message: Record<string, unknown>) => heard.push(message);
    h.store.on('broadcast', listen);
    const sessionId = h.store.get(id)!.sessionId;
    expect(
      await h.callJson(client, 'rename_agent', { agent_id: id, nickname: ' [인테리어업자] ' }),
    ).toEqual({ agent_id: id, nickname: '[인테리어업자]' });
    h.store.off('broadcast', listen);
    expect(h.store.get(id)).toMatchObject({ nickname: '[인테리어업자]', sessionId });
    expect(heard).toContainEqual(
      expect.objectContaining({ type: 'agentNicknameChanged', id, nickname: '[인테리어업자]' }),
    );
    for (const nickname of ['  ', 'x'.repeat(33), 'a\nb']) {
      const refused = await h.callJson(client, 'rename_agent', { agent_id: id, nickname });
      expect(refused.error).toMatch(/nickname/);
    }
    expect((await h.callJson(client, 'rename_agent', { nickname: 'x' })).error).toMatch(/No agent/);
    expect(h.store.get(id)).toMatchObject({ nickname: '[인테리어업자]' });

    h.store.setAgentStatus(id, { active: true });
    expect(await h.sendMessage(client, { to: [id], text: 'hi' })).toEqual([
      { agent_id: id, delivered: true },
    ]);
    expect(await h.callJson(client, 'close_agent', { agent_id: id })).toMatchObject({
      closed: true,
    });
    await waitFor(() => !h.store.has(id), 'the agent to leave');
    expect((await h.callJson(client, 'close_agent')).error).toMatch(/No agent -1|no agent/i);
  });
});
