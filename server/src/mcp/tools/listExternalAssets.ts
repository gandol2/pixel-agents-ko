import type { ExternalAsset } from '../../../../core/src/messages.js';
import { defineTool, ok } from '../tool.js';

/** One external asset as the tools report it (snake_case, the agent-facing shape). */
export function describeExternalAsset(a: ExternalAsset): Record<string, unknown> {
  return {
    id: a.id,
    path: a.path,
    kind: a.kind,
    origin: a.origin,
    counts: a.counts,
    furniture: a.loaded.furniture,
    problems: a.problems,
  };
}

export const listExternalAssets = defineTool({
  name: 'list_external_assets',
  title: 'List external assets',
  description:
    'The art added to the Pixel Agents office besides its own: each external asset with its id, ' +
    'path, `kind` (`pack`, one `furniture`, one `image`), `origin` (`linked`: files used in place ' +
    "from this machine, which edit_external_assets can unlink; `imported`: the office's own copy, " +
    'the user’s to remove), how many furniture, characters and pets it gave, its furniture ' +
    'types (place them with edit_layout; list_catalog has their footprints) and the problems ' +
    'found reading it.',
  input: {},
  group: 'layout',
  changes: false,
  uses: ['externalAssets'],
  run: (_args, { office }) =>
    ok({ assets: office.externalAssets.listExternalAssets().map(describeExternalAsset) }),
});
