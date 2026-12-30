/** The external asset tools (list_external_assets, edit_external_assets) over a
 *  composed server: what a team member outside the office links and unlinks,
 *  as the offices and config.json see it. */

import * as fs from 'fs';
import * as path from 'path';
import { PNG } from 'pngjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { readConfig, writeConfig } from '../src/configPersistence.js';
import {
  type Json,
  seededLayout,
  seedLayoutFile,
  useStandaloneOffice,
  waitFor,
} from './helpers/officeMcpHarness.js';

const TEAM_KEY = 't'.repeat(64);

function writeFurniture(folder: string, id: string): void {
  fs.mkdirSync(folder, { recursive: true });
  const image = new PNG({ width: 16, height: 16 });
  image.data.fill(200);
  fs.writeFileSync(path.join(folder, `${id}.png`), PNG.sync.write(image));
  fs.writeFileSync(
    path.join(folder, 'manifest.json'),
    JSON.stringify({
      id,
      name: id.toLowerCase(),
      category: 'decor',
      type: 'asset',
      width: 16,
      height: 16,
      footprintW: 1,
      footprintH: 1,
    }),
  );
}

describe('external assets over the Pixel Office MCP (composed server)', () => {
  const h = useStandaloneOffice({
    name: 'pxl-mcp-external',
    grant: true,
    agentAccess: 'team',
    externalAssets: true,
    layout: 'file',
    prepare: ({ home }) => {
      const layout = seededLayout();
      const furniture = [
        ...(layout.furniture as Json[]),
        { uid: 'banner-1', type: 'BANNER', col: 3, row: 14 },
      ];
      seedLayoutFile(home, { ...layout, furniture });
    },
  });
  const pack = () => path.join(h.workspace, 'pack');
  const piece = (id: string) => path.join(pack(), 'assets', 'furniture', id);
  let call: (args: Record<string, unknown>) => Promise<Json>;
  let list: () => Promise<Json[]>;
  const listed = () => readConfig().externalAssets.map((e) => e.path);
  const sentFurniture = (from: number) =>
    waitFor(
      () =>
        h.received
          .slice(from)
          .filter((m) => m.type === 'furnitureAssetsLoaded')
          .pop()?.catalog as Json[] | undefined,
      'the furniture sent to the office',
    ).then((catalog) => catalog.map((c) => c.id));

  beforeEach(async () => {
    writeFurniture(piece('BANNER'), 'BANNER');
    fs.writeFileSync(
      path.join(h.home, '.pixel-agents', 'team.json'),
      JSON.stringify({ url: '', token: TEAM_KEY }),
    );
    const client = await h.mcpClient(TEAM_KEY);
    call = (args) => h.callJson(client, 'edit_external_assets', args);
    list = async () => (await h.callJson(client, 'list_external_assets')).assets as Json[];
  });

  it('links a pack: saved, its art sent to every open office, and listed', async () => {
    expect(await list()).toEqual([]);
    const before = h.received.length;
    const { linked } = await call({ action: 'link', path: pack() });
    expect(linked).toMatchObject({
      path: pack(),
      kind: 'pack',
      origin: 'linked',
      furniture: ['BANNER'],
      problems: [],
    });
    expect(listed()).toEqual([pack()]);
    expect(await sentFurniture(before)).toContain('BANNER');
    expect(await list()).toEqual([linked]);

    // The same folder spelled otherwise is the same link.
    const again = await call({
      action: 'link',
      path: path.join(pack(), 'assets', '..') + path.sep,
    });
    expect(again.note).toMatch(/already/);
    expect(again.linked.id).toBe(linked.id);
    expect(listed()).toEqual([pack()]);
  });

  it('refuses a path that is no asset, a missing one and a link without a path', async () => {
    const empty = path.join(h.workspace, 'empty');
    fs.mkdirSync(empty);
    expect((await call({ action: 'link', path: empty })).error).toMatch(/Nothing recognised/);
    expect((await call({ action: 'link', path: `${empty}-gone` })).error).toMatch(/Not found/);
    expect((await call({ action: 'link' })).error).toMatch(/needs `path`/);
    expect((await call({ action: 'unlink' })).error).toMatch(/needs `asset`/);
    expect((await call({ action: 'unlink', asset: 'nope' })).error).toMatch(/list_external_assets/);
    expect(listed()).toEqual([]);
  });

  it('unlinks by path: the files stay, and the pieces still placed are named', async () => {
    await call({ action: 'link', path: pack() });
    const before = h.received.length;
    const reply = await call({ action: 'unlink', asset: pack() });
    expect(reply.unlinked.path).toBe(pack());
    expect(reply.no_longer_drawn).toEqual(['BANNER']);
    expect(listed()).toEqual([]);
    expect(await sentFurniture(before)).not.toContain('BANNER');
    expect(fs.readdirSync(piece('BANNER')).sort()).toEqual(['BANNER.png', 'manifest.json']);
  });

  it('reads changed files again on reload', async () => {
    const { linked } = await call({ action: 'link', path: pack() });
    writeFurniture(piece('LAMP'), 'LAMP');
    const { reloaded } = await call({ action: 'reload', asset: linked.id });
    expect(reloaded).toHaveLength(1);
    expect(reloaded[0].furniture.sort()).toEqual(['BANNER', 'LAMP']);
    fs.rmSync(path.join(piece('LAMP'), 'manifest.json'));
    const all = await call({ action: 'reload' });
    expect(all.reloaded[0].furniture).toEqual(['BANNER']);
  });

  it("leaves the user's imported assets alone", async () => {
    const copy = path.join(h.home, '.pixel-agents', 'imported-assets', 'chair');
    writeFurniture(copy, 'CHAIR_X');
    const cfg = readConfig();
    cfg.externalAssets.push({ id: 'mine', kind: 'furniture', origin: 'imported', path: copy });
    writeConfig(cfg);
    await call({ action: 'reload' });
    expect((await call({ action: 'unlink', asset: 'mine' })).error).toMatch(/only the user/);
    expect(listed()).toEqual([copy]);
    expect(fs.existsSync(path.join(copy, 'manifest.json'))).toBe(true);
  });
});
