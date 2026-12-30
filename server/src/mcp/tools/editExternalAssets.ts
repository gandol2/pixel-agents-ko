import { z } from 'zod';

import { defineTool, ok, refuse } from '../tool.js';
import { describeExternalAsset } from './listExternalAssets.js';

export const editExternalAssets = defineTool({
  name: 'edit_external_assets',
  title: 'Edit the external assets',
  description:
    'Link, unlink or reload external assets: furniture, characters and pets from a folder on ' +
    'this machine, shown in every open office at once, with no restart. `action`: link {path} ' +
    '(a pack: a folder holding assets/furniture, assets/characters or assets/pets; one ' +
    'furniture: a folder holding its manifest.json; or one image, char_N.png or pet.png; the ' +
    'files are used where they are, never copied, so keep the folder), unlink {asset} (the ' +
    'office forgets it, the files stay; furniture of it still in the layout is no longer drawn ' +
    'until it is linked again: remove it with edit_layout first, or link the new folder before ' +
    'unlinking the old), reload {asset?} (after its files changed; every asset without one). ' +
    '`asset` is an id or a path from list_external_assets. The answer has the furniture types ' +
    'it gave and any problems found: fix the files and reload. A furniture id the office ' +
    'already has replaces that furniture. Importing a copy, and removing an imported asset, ' +
    'are the user’s, in Settings → External assets.',
  input: {
    action: z.enum(['link', 'unlink', 'reload']),
    path: z.string().trim().min(1).optional().describe('link: the full path on this machine.'),
    asset: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe('unlink, reload: an external asset’s id or path.'),
  },
  group: 'layout',
  changes: true,
  uses: ['externalAssets'],
  run: async ({ action, path, asset }, { office }) => {
    const ops = office.externalAssets;
    if (action === 'link') {
      if (!path) return refuse('link needs `path`: the full path of the folder or image.');
      const linked = await ops.link(path);
      if (!linked.ok) return refuse(`${linked.reason.replace(/\.$/, '')}. Nothing was linked.`);
      return ok({
        linked: describeExternalAsset(linked.asset),
        ...(linked.already ? { note: 'It was linked already; nothing changed.' } : {}),
      });
    }
    if (action === 'unlink') {
      if (!asset) return refuse('unlink needs `asset`: an id or path from list_external_assets.');
      const unlinked = await ops.unlink(asset);
      if (!unlinked.ok) {
        return refuse(`${unlinked.reason.replace(/\.$/, '')}. Nothing was unlinked.`);
      }
      const { undrawn } = unlinked;
      return ok({
        unlinked: { id: unlinked.asset.id, path: unlinked.asset.path },
        ...(undrawn.length
          ? {
              no_longer_drawn: undrawn,
              note: 'These are still in the layout but nothing draws them: remove them with edit_layout, or link the folder again.',
            }
          : {}),
      });
    }
    const reloaded = await ops.reload(asset);
    if (!reloaded.ok) return refuse(`${reloaded.reason.replace(/\.$/, '')}.`);
    return ok({ reloaded: reloaded.assets.map(describeExternalAsset) });
  },
});
