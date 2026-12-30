# Pixel Agents — Compressed Reference

Pixel art office where AI agents (Claude Code terminals today, any tool tomorrow) become animated characters. Ships as a **VS Code extension** and an **`npx pixel-agents` standalone CLI** from the same source tree.

`CONTEXT.md` is the canonical glossary — read it for what terms like Agent, Sub-agent, Teammate, Lead, Adopt, or Headless agent mean here, and use its vocabulary in code, comments, and docs.

## Architecture

Strict layering: `core/` depends on nothing; `server/` depends only on `core/`; `webview-ui/` depends only on `core/`; `adapters/vscode/` depends on `core/` and `server/`. The standalone CLI never imports `adapters/vscode/` and vice versa.

`docs/design/file-map.md` is the tree of every file, saying what each owns and its rules — read a file's entry there before changing it, and update it when a file is added, moved or given a new job. The layers:

```
core/                          Protocol + interface definitions (zero runtime side effects)
  asyncapi.yaml                The wire contract — single source of truth
  src/messages.ts              AUTO-GENERATED from it (do not edit)
  src/provider.ts              HookProvider, AgentEvent (the integration boundary); teamProvider.ts beside it
  src/transport.ts, adapter.ts MessageTransport; StateAdapter, AssetCache, PersistedAgent
  src/layout/                  The layout, pure, shared by editor and server (types, catalog, editOps, serializer, workstations)
  src/furniture/               The furniture contract (docs/adr/0005): the `interactive` block, ONE validator, ONE rule set
  src/characters/              The character model (art, slot table, renderer, profiles), shared by webview and server
  src/tutorial/                TUTORIAL_QUESTS

server/                        Lifecycle runtime + Fastify HTTP/WS server
  src/providers/hook/claude/   Reference HookProvider — the only place that knows Claude specifics
  src/mcp/                     The Pixel Office MCP
  src/tutorial/                The tutorial
  src/terminal/                Standalone terminals, the PC shells' backend, files sent to a terminal
  src/worktree*.ts             Worktrees (worktreeGit.ts is the ONLY code that runs git)
  src/agentRuntime.ts          Lifecycle core; agentStateStore.ts, sessionRouter.ts, hookEventHandler.ts beside it
  src/httpServer.ts            Fastify: hooks, health, /ws, SPA; clientMessageHandler.ts is the one ClientMessage dispatch
  src/server.ts, cli.ts        Top-level composition; the `npx pixel-agents` entry
  src/constants.ts             All timing/scanning constants
  __tests__/                   Vitest suites

adapters/vscode/               VS Code surface — composes core + server (extension.ts, PixelAgentsViewProvider.ts, agentManager.ts)

webview-ui/                    React 19 + Canvas UI (depends only on core/)
  src/transport/               createTransport() (the one runtime branch)
  src/hooks/useExtensionMessages.ts  ServerMessage → OfficeState mutations
  src/office/                  The office: engine/ (OfficeState, characters, renderer), editor/, layout/, components/
  src/components/              React UI: the Intro, cards, terminal drawer and panes; ui/ primitives
  src/settings/                The Settings window, one file per page
  src/<feature>/               characters, terminal, mobile, pcShells, tutorial, messages, usage, signIn, conversations, worktrees, music, officeMcp

e2e/                           Playwright suite (real VS Code + standalone, mock-claude scenarios)
scripts/                       generate-messages.ts (AsyncAPI → messages.ts), e2e wrappers, browser tools
```

## Read before you change

**Before changing an area, read its doc; when a change alters how the area works, update the doc in the same change**, its Summary included. A doc that disagrees with the code is a bug. `.claude/rules/` holds the few rules of each area that must not be missed: Claude Code loads the matching one when a file of the area is read or edited. Do not count on it (a file seen through some shell commands loads nothing, and other tools never read it): the table is what holds.

| Area                                                              | Doc                                                                              |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Any file added / moved / given a new job                          | `docs/design/file-map.md` (the layers above only when a folder or layer changes) |
| The provider and transport boundaries, the runtime, HTTP + `/ws`  | `docs/design/server.md`                                                          |
| A message added or changed                                        | `docs/design/protocol.md` (after `core/asyncapi.yaml`; the counts there)         |
| Transcripts, hook events, timers, session adoption, context gauge | `docs/design/agent-status.md`                                                    |
| Anything saved under `~/.pixel-agents/`                           | `docs/design/persistence.md`                                                     |
| Teams, Teammates, background spawns                               | `docs/design/teams.md`                                                           |
| Hooks consent, the hook installer                                 | `docs/design/hooks-consent.md`                                                   |
| Pixel Office MCP                                                  | `docs/design/pixel-office-mcp.md`                                                |
| Tutorial                                                          | `docs/design/tutorial.md`                                                        |
| Characters                                                        | `docs/design/characters.md`                                                      |
| PC shells                                                         | `docs/design/pc-shells.md`                                                       |
| Sign-in                                                           | `docs/design/sign-in.md`                                                         |
| Usage bars                                                        | `docs/design/usage-bars.md`                                                      |
| Recent conversations                                              | `docs/design/conversations.md`                                                   |
| Office UI                                                         | `docs/design/office-ui.md`                                                       |
| Layout editor                                                     | `docs/design/layout-editor.md`                                                   |
| Assets, furniture, tiles, sprites                                 | `docs/design/asset-system.md`                                                    |
| Standalone terminal                                               | `docs/design/standalone-terminal.md`                                             |
| Tests, e2e, CI                                                    | `docs/design/testing.md`                                                         |

New detail goes in the doc, not here: add to `CLAUDE.md` only what everyone working in this repo must know, and to a rule only what breaks something when missed.

## Rules that always hold

- `core/src/messages.ts` is generated from `core/asyncapi.yaml` (`npm run asyncapi:generate`): never edit it by hand. A new ClientMessage is privileged by default.
- **Consent before any FIRST settings-file write**, and **never rewrite a shape we did not author** in `~/.claude/settings.json`: refused or passed through, never replaced (`docs/design/hooks-consent.md`).
- The server token is a secret (the printed `/?token=` URL carries it): it never reaches an agent, and request logs redact it. Never print or commit it, nor the keys in `~/.pixel-agents/secretary.json` and `team.json`.
- `server/src/worktreeGit.ts` is the ONLY code that runs git. No module under `server/` calls a transport method directly.
- **Tests delete folders only through a guard** (`removeTempDir` and its siblings, `docs/design/testing.md`): a test removing a computed path once emptied the user's whole temp directory.
- **Running VS Code e2e locally needs explicit approval.** The VS Code specs (`e2e/tests/claude/**`) launch real VS Code windows one after another, which cover the screen and steal keyboard focus from whatever the user is typing in. Ask the user before running any of them. Never from a subagent. The rest of the rules: `docs/design/testing.md`.

## Communication Flow

Hub-and-spoke. The server is the single aggregation point for all agent activity, regardless of source.

```
Hook scripts ─POST /api/hooks/:providerId─┐
                                          ├─→ HookProvider.normalizeHookEvent()
JSONL transcripts ─FileWatcher─→ TranscriptParser ┤
                                                   ↓
                                              AgentEvent (canonical)
                                                   ↓
                                              AgentRuntime (dispatch on .kind)
                                                   ↓
                                           AgentStateStore (mutate)
                                                   ↓
                                              StoreEvents → broadcast
                                                   ↓
                          PostMessageTransport ──┤├── WebSocketTransport
                                 (VS Code)      (standalone browser)
```

The VS Code adapter wires `PostMessageTransport` against `acquireVsCodeApi()`. The standalone CLI exposes the same protocol over WebSocket at `/ws` with the webview SPA served from the same Fastify instance. **The protocol shape is identical; only the wire differs.**

Adding a new CLI integration is one subdirectory under `server/src/providers/hook/<id>/`: provider, optional `TeamProvider`, installer, hook scripts. Zero changes to the runtime, the UI, or any existing provider.

## Distribution

Two artifacts from one source tree:

- **VS Code extension** (`.vsix`) — `pablodelucca.pixel-agents` on VS Code Marketplace and Open VSX. Bundles VS Code adapter + webview SPA + assets + hook scripts.
- **npm package** (`pixel-agents`) — `npx pixel-agents [--port 3100]` runs the Fastify server and serves the SPA on the same port. Bundles CLI + webview SPA + assets + hook scripts + `core/asyncapi.yaml` (so third-party clients can regenerate from it).

`package.json:files` allowlist controls the npm tarball: `dist/cli.js{,.map}`, `dist/webview/`, `dist/assets/`, `dist/hooks/`, `core/asyncapi.yaml`, `icon.png`. `dist/extension.js` is intentionally excluded since the VS Code entry ships through the `.vsix`.

## Build & Dev

**npm workspaces monorepo** (`server`, `webview-ui`). A single `npm install` at the root installs deps for all workspaces; `cd webview-ui && npm install` is redundant.

```bash
npm install                # installs root + workspaces in one shot
npm run compile            # asyncapi:generate, check-types, lint, esbuild, vite
npm run build              # alias for compile
npm run package            # production build (esbuild --production)
npm test                   # webview + server vitest
npm run e2e                # Playwright
```

`esbuild.js` runs three bundles:

1. **Extension** (`dist/extension.js`) from `adapters/vscode/extension.ts`. External: `vscode`.
2. **CLI** (`dist/cli.js`) from `server/src/cli.ts`. Externals pulled at install time (`fastify`, `@fastify/*`).
3. **Hook scripts** (`dist/hooks/claude-hook.js`) from `server/src/providers/hook/claude/hooks/claude-hook.ts`. CJS, shebang.

`define: { 'process.env.PIXEL_AGENTS_VERSION': JSON.stringify(version) }` stamps the package version into all bundles.

**Watch mode**:

```bash
npm run watch                       # parallel esbuild watch + tsc --noEmit watch
cd webview-ui && npm run dev        # Vite dev server (separate terminal)
```

The webview Vite dev server is **not** included in `npm run watch` — it has to be run separately.

`/loading.html` on the Vite dev server shows the loading screen alone (`loading.html` + `src/loadingPreview.tsx`, dev only, not part of the build), for editing it with hot reload.

**Updating a running office without ending its agents (development only)**: `pixel-agents --pty-host` keeps the agents' terminals in a separate long-lived process (`dist/pty-host.js`, socket `~/.pixel-agents/pty-host/host.sock`, override with `--pty-host-socket`), so a server restart leaves them running and the next server reattaches them (same id, look, screen). The shipped default keeps them in process and ends them with the server. Details: `docs/design/standalone-terminal.md` → "PTY host".

**F5 in VS Code** launches the Extension Development Host with the local extension loaded.

## Testing

`npm test` runs the webview and server suites (Vitest) and the package contract; `npm run test:server` and `npm run test:webview` run one; `npm run e2e` is Playwright, against a real VS Code and a standalone server. Rules and suites: `docs/design/testing.md`.

## TypeScript Constraints

- **No `enum`** (`erasableSyntaxOnly` in webview) — use `as const` objects (`TileType`, `CharacterState`, `Direction`, `EditTool`).
- **`import type`** required for type-only imports (`verbatimModuleSyntax` in webview; convention in extension).
- **`noUnusedLocals` / `noUnusedParameters`** — strict everywhere.
- **`.js` extensions** on all relative imports in extension + server (Node16 module resolution).
- **Module Node16, target ES2022** in the extension/server. **`erasableSyntaxOnly`, `verbatimModuleSyntax`, `noFallthroughCasesInSwitch`** in the webview.

## Constants Policy

All magic numbers and strings are centralized — never inline:

| Where                              | What lives there                                                                                                                        |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `server/src/constants.ts`          | All timing/scanning constants (`PERMISSION_TIMER_DELAY_MS`, `TEXT_IDLE_DELAY_MS`, scanner intervals) shared by extension and standalone |
| `adapters/vscode/constants.ts`     | VS Code-only IDs, command names, workspace state keys                                                                                   |
| `core/src/constants.ts`            | Protocol-level constants (e.g., transport state names)                                                                                  |
| `core/src/layout/constants.ts`     | Layout constants the pure layout ops need (grid limits, default colour, PC reach); the webview's constants.ts re-exports them           |
| `webview-ui/src/constants.ts`      | Webview magic numbers (grid, animation, rendering, camera, zoom, editor, game logic) + canvas overlay rgba strings                      |
| `webview-ui/src/index.css` `:root` | CSS custom properties (`--pixel-bg`, `--pixel-border`, `--pixel-accent`, ...) for React inline styles and CSS                           |
| `webview-ui/src/office/types.ts`   | Re-exports grid constants from `constants.ts` for convenience                                                                           |

## Error Handling

- **Try-catch with graceful degradation** — errors logged but never crash the extension.
- **Malformed JSONL lines** silently ignored (catch block in `processTranscriptLine`).
- **Missing assets** logged with warning, operation continues with null/fallback.
- No centralized error reporting or telemetry.

## Logging

Use `console.log`/`error`/`warn` with prefixed context:

- Extension: `[Pixel Agents]`, `[Extension]`
- Asset loading: `[AssetLoader]`
- Webview: `[Webview]`

## Project Identity

- Extension ID: `pablodelucca.pixel-agents` (VS Code Marketplace + Open VSX)
- npm package: `pixel-agents` (CLI bin: `pixel-agents`)
- GitHub: `https://github.com/pixel-agents-hq/pixel-agents`
- License: MIT
