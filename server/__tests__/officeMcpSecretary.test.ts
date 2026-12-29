/** The secretary (server/src/mcp/secretary.ts): its key file opens /mcp for a
 *  caller that is no agent, with its own tools and nothing that answers a prompt. */

import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';

import { SECRETARY_TOOLS } from '../src/mcp/secretary.js';
import { useStandaloneOffice, waitFor } from './helpers/officeMcpHarness.js';

const KEY = 'k'.repeat(64);

describe('the secretary (composed server, mock-claude in a PTY)', () => {
  const h = useStandaloneOffice({
    name: 'pxl-office-secretary',
    env: { PIXEL_AGENTS_MOCK_STDIN: '1' },
    launch: true,
    close: true,
    grant: true,
  });
  const keyFile = () => path.join(h.home, '.pixel-agents', 'secretary.json');
  const connect = () => fs.writeFileSync(keyFile(), JSON.stringify({ url: '', token: KEY }));

  it('is refused without its key file, with a wrong key, and once disconnected', async () => {
    await expect(h.mcpClient(KEY)).rejects.toThrow(/Unknown or revoked/);
    connect();
    await expect(h.mcpClient('x'.repeat(64))).rejects.toThrow(/Unknown or revoked/);
    const client = await h.mcpClient(KEY);
    fs.rmSync(keyFile());
    await expect(client.listTools()).rejects.toThrow(/Unknown or revoked/);
  });

  it('is offered its own tools only: no PC shells, no Directory or Character edits', async () => {
    connect();
    const { tools } = await (await h.mcpClient(KEY)).listTools();
    const names = tools.map((t) => t.name);
    expect(names).toEqual(expect.arrayContaining(['launch_agent', 'send_message', 'edit_layout']));
    expect(names.filter((name) => !SECRETARY_TOOLS.has(name))).toEqual([]);
  });

  it('launches a named agent, messages it only while no prompt is open, and closes it', async () => {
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
    expect(heard).toContainEqual({ type: 'agentNicknameChanged', id, nickname: '[인테리어업자]' });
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
    const [keys] = await h.sendMessage(client, { to: [id], keys: ['enter'] });
    expect(keys).toMatchObject({ delivered: false, reason: expect.stringMatching(/cannot press/) });

    h.store.get(id)!.permissionSent = true;
    const [open] = await h.sendMessage(client, { to: [id], text: 'yes' });
    expect(open).toMatchObject({ delivered: false, reason: expect.stringMatching(/waiting for/) });

    expect(await h.callJson(client, 'close_agent', { agent_id: id })).toMatchObject({
      closed: true,
    });
    await waitFor(() => !h.store.has(id), 'the agent to leave');
    expect((await h.callJson(client, 'close_agent')).error).toMatch(/No agent -1|no agent/i);
  });
});
