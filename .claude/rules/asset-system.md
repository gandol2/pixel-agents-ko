---
paths:
  - 'server/src/{assetLoader,furnitureLoader,externalAssets}.ts'
  - 'core/src/furniture/**'
  - 'core/src/layout/{catalog,workstations}.ts'
  - 'webview-ui/src/office/{colorize,floorTiles,wallTiles}.ts'
  - 'webview-ui/public/assets/**/manifest.json'
---

# Assets, furniture, tiles, sprites

**Full reference: `docs/design/asset-system.md` — read it before touching `server/src/assetLoader.ts`, `furnitureLoader.ts`, `core/src/layout/catalog.ts`, `core/src/furniture/`, `workstations.ts`, `colorize.ts`, or the floor and wall tiles.** For furniture authors: `docs/external-assets.md`.

- **Interactive furniture** (`core/src/furniture/`, `docs/adr/0005`): a manifest's optional `interactive` block (`agentUse`, `label`, `panel`, `states`, over a closed vocabulary of conditions), checked by ONE validator (`withInteractive`: a bad block is dropped with a warning and the furniture loads plain) and read through ONE rule set (`pieceRules.ts`). Nothing in the office or the server names the PC; a piece is a workstation only by `agentUse`, never by category.
- **Load order**: `characterProfilesLoaded` → `characterSpritesLoaded` → `floorTilesLoaded` → `wallTilesLoaded` → `furnitureAssetsLoaded` → `layoutLoaded`.
