/**
 * External assets for the Pixel Office MCP (list_external_assets,
 * edit_external_assets): linking, unlinking and reloading over the ONE owner
 * of them (ExternalAssets, externalAssets.ts), which Settings → External assets
 * drives too. An asset is named by its id or its path, however spelled.
 * Importing, and removing an import (its copy goes), stay the user's.
 */

import type { ExternalAsset } from '../../../core/src/messages.js';
import type { ExternalAssets } from '../externalAssets.js';
import { pathsMatch } from '../pathKey.js';
import { type OfficeFacts, officeSnapshot } from './officeFacts.js';
import type { ExternalAssetOps } from './officeOperations.js';

export function createExternalAssetOps(
  facts: OfficeFacts,
  assets: ExternalAssets,
): ExternalAssetOps {
  /** The asset `ref` names: an id first, else a path (a linked one before an import). */
  const find = (ref: string): ExternalAsset | undefined => {
    const list = assets.assetList();
    return (
      list.find((a) => a.id === ref) ??
      list.find((a) => a.origin === 'linked' && pathsMatch(a.path, ref)) ??
      list.find((a) => pathsMatch(a.path, ref))
    );
  };
  const unknown = (ref: string) => ({
    ok: false as const,
    reason: `No external asset is ${ref}: see list_external_assets for their ids and paths`,
  });

  return {
    listExternalAssets: () => assets.assetList(),
    link: (path) => assets.link(path),
    async unlink(ref) {
      const asset = find(ref);
      if (!asset) return unknown(ref);
      const outcome = await assets.unlink(asset.id);
      if (!outcome.ok) return outcome;
      const drawn = new Set(assets.current().furniture?.catalog.map((c) => c.id) ?? []);
      const gone = new Set(outcome.asset.loaded.furniture.filter((id) => !drawn.has(id)));
      const placed = officeSnapshot(facts).layout?.furniture ?? [];
      // A mirrored piece's type is its art's id with `:left` after it.
      const undrawn = placed.map((f) => f.type).filter((type) => gone.has(type.split(':')[0]));
      return { ok: true, asset: outcome.asset, undrawn: [...new Set(undrawn)] };
    },
    async reload(ref) {
      if (ref === undefined) {
        await assets.reload();
        return { ok: true, assets: assets.assetList() };
      }
      const asset = find(ref);
      if (!asset) return unknown(ref);
      await assets.reload(asset.id);
      return { ok: true, assets: assets.assetList().filter((a) => a.id === asset.id) };
    },
  };
}
