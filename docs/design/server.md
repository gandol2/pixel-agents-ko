# Server

The provider and transport boundaries, the runtime, and the HTTP and WebSocket server (moved out of `CLAUDE.md`). The messages are in `protocol.md`, teams in `teams.md`, what is saved in `persistence.md`, status tracking in `agent-status.md`.

## Transport Abstraction

```typescript
export interface MessageTransport {
  send(msg: ClientMessage): void;
  onMessage(handler: (msg: ServerMessage) => void): () => void;
  readonly ready: Promise<void>;
  readonly state: TransportState;
  onStateChange(handler: (state: TransportState) => void): () => void;
  dispose(): void;
}
export type TransportState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';
```

`PostMessageTransport` reports `connected` for its entire lifetime. `WebSocketTransport` reconnects with exponential backoff (250 ms, 500 ms, 1 s, 2 s, 4 s, capped) and queues sends while disconnected. **Broadcasts sent while a client is disconnected are lost, never replayed**, so every reconnect (`transport/onReconnect.ts`) re-sends `webviewReady` and the webview takes that snapshot as the whole truth (`resyncFromSnapshot` in `useExtensionMessages`): agents it doesn't list are closed, and tools, statuses and sub-agents are dropped for the replay to rebuild — a live sub-agent returns on its old spot with no spawn effect (`OfficeState.detachSubagentsForResync`). Without this, a `subagentClear` missed while a phone slept left its sub-agent in the office until a reload.

`createTransport()` in `webview-ui/src/transport/index.ts` is the **only branching point** in the UI codebase. Everything downstream uses the `MessageTransport` interface and never knows which transport is active.

## Provider Abstraction

`HookProvider` (`core/src/provider.ts`) is the integration boundary. Today only Claude Code is implemented; the Claude provider supports every transcript/hook format up to **Claude Code v2.1.310** (current as of 2026-10-26 — Task-era `agent_progress` records, explicit and implicit teams, background-by-default Agent spawns, sidecar-backed background agents, interim background-agent notices, mid-session worktree moves: `relocated` / `worktree-state` records, an interactive session's transcript moved into the new folder's project dir). Newer CLI releases may add formats that need provider updates. The interface:

- **Optional sign-in**: `cliSignIn` (`status()`, `begin({ openBrowser, account })` → the page, `submitCode`, `done`): the Intro's sign-in step; `trustPromptKeys(screen)`: the keys that accept the CLI's trust question, read only under `--trust-directories`.
- **Required**: `normalizeHookEvent(raw)` → `{ sessionId, event: AgentEvent, where?: { cwd, transcriptPath } } | null` (`where` on every event: how a session that moved is noticed); `installHooks` / `uninstallHooks` / `areHooksInstalled`; `formatToolStatus`; `permissionExemptTools`, `subagentToolNames`, `readingTools` sets.
- **Optional file fallback**: `getSessionDirs(workspace)`, `getAllSessionRoots()`, `sessionFilePattern`, `parseTranscriptLine(line)`, `sessionMoveFromRecord(record)` (a transcript record saying the session moved: Claude's `relocated` / `worktree-state`), `isStreamCut(record)` (a response stream that broke midway and was not retried: Claude's "API Error: Connection lost mid-response"; standalone types `continue` for it, `autoResume.ts`), `buildLaunchCommand(sessionId, cwd, opts)`. Used when hooks aren't installed.
- **Optional MCP config**: `mcpConfigFile({ name, url, token })` — how an MCP server is handed to a launched session: the contents of the file a launch's `mcpConfig` names, in the CLI's own format (Claude: the `--mcp-config` JSON). Without it, the CLI's agents are offered no Pixel Office MCP.
- **Optional terminal input modes**: `terminalInputModes` — the input modes (bracketed paste, application cursor keys) the CLI's terminal UI is assumed to be in when its screen cannot be read (VS Code types a Message blind, `turnGuard`); absent = plain modes (`PLAIN_INPUT_MODES`).
- **Optional worktrees**: `worktrees?: WorktreeConvention` — the CLI's worktrees folder (path segments), `sessionDirName(folder)` / `worktreeOfSessionDir(dirName, repoDirName)` (how it files a worktree's sessions), optional `lockHolder(lockReason)` (the process a lock of its own names) and `symlinkDirectories(repoPath)` (folders its settings link rather than copy). One member, so one provider supplies all of it; `server/src/worktreeLocation.ts` `worktreesCli` picks it. Without any, our Worktrees live in `.pixel-agents/worktrees` and the CLI has no worktrees of its own.
- **Optional launch and tutorial facts**: `skills` (a `SkillPackaging`: how the CLI loads a skill for one session, how it names and invokes it; absent = the Guide reads its brief from the `tutorial` tool), `askPermissionMode` (asks before every edit and command; Claude: `default`; named on every ask launch, since Claude Code starts a session with no mode named in auto; absent = an ask launch names none), `autoPermissionMode` (safe actions without a prompt, risky ones still asked; Claude: `auto`; the Permission mode auto, and the Guide's whatever that mode; absent = auto is not offered and the Guide launches in the office's mode, never with prompts skipped) and `mostCapableModel` (Claude: `opus`; absent = the user's default model): what the tutorial's Guide is launched with.
- **Optional session messaging**: `sessionMessaging` (`toolName`, `deliveryNote`, `addresses()` by session id): the CLI's own messaging between its running sessions (Claude: SendMessage). The office never sends through it; the Pixel Office MCP names it to a sender whose text it does not type.
- **Optional running sessions**: `runningSessions()`: the CLI's own record of the sessions running on this machine (Claude: `~/.claude/sessions/<pid>.json`), `null` when it cannot be read. Standalone keeps the office in step with it (`liveSessions.ts`).
- **Optional team extension**: `team?: TeamProvider` for Lead + Teammates support.

`AgentEvent.kind` values: `toolStart`, `toolEnd`, `turnEnd`, `subagentStart`, `subagentEnd`, `subagentTurnEnd`, `progress`, `permissionRequest`, `sessionStart`, `sessionEnd`. The runtime dispatches on `kind`, never on CLI-specific tool names.

## Server Runtime

`AgentRuntime` (`server/src/agentRuntime.ts`) is the shared lifecycle core. Both surfaces (`adapters/vscode/PixelAgentsViewProvider.ts` and `server/src/cli.ts`) compose the same runtime; only the `StateAdapter` namespace, `MessageTransport`, and `TerminalAdapter` differ.

```typescript
export class AgentRuntime {
  constructor(opts: {
    store: AgentStateStore;
    providerRegistry: ProviderRegistry;
    layoutPersistence: LayoutPersistence;
    assetCache: AssetCache;
    config: Pick<AdapterSettings, 'hooksEnabled' | 'watchAllSessions'>;
    terminalAdapter?: TerminalAdapter;
    callbacks: RuntimeLifecycleCallbacks;
  });
  registerAgent / unregisterAgent / removeAgent / removeTeammate / removeTeammates
  restoreExternalAgents / handleHookEvent
  startProjectScan / startExternalScanning / startStaleCheck
  dispose();
}
```

Owns timer Maps (waiting, permission, text-idle, stale), scanners (project-dir 1 s, external 3 s, stale 30 s), `HookEventHandler`, `SessionRouter`, `DismissalTracker`. Scanners are skipped entirely while hooks are flowing (`hookDelivered` is set on every agent). `RuntimeLifecycleCallbacks` is the only seam between runtime and host.

### AgentStateStore

EventEmitter-backed container in `server/src/agentStateStore.ts`. Typed mutations, typed events (`agentAdded`, `agentRemoved`, `agentUpdated`, `broadcast`, `agentStatus`). **An agent's turn status is a store fact**: `setAgentStatus(id, { active } | { active: false, awaitingInput })` is the ONE way it changes — it sets `AgentState.turnStatus` ('active' | 'done' | 'waiting for input'), broadcasts `agentStatus`, and emits the `agentStatus` event (every report, repeats included); the hook handler, the transcript parser and the timers all call it, and nothing re-parses broadcasts to learn it. The broadcast layer subscribes once at boot and translates `StoreEvents` into `ServerMessage` over the active transport. **No module under `server/` calls a transport method directly.**

### SessionRouter and DismissalTracker

Two extracted classes that replaced ad-hoc module state. `SessionRouter` owns `session_id → agent_id` mapping, pre-registration event buffering, and pending external sessions. `DismissalTracker` unifies four legacy globals (`dismissedJsonlFiles`, `clearDismissedFiles`, `seededMtimes`, `pendingClearFiles`) into one class with typed reasons.

### HTTP + WebSocket Server

Fastify v5 with `@fastify/cors`, `@fastify/websocket`, and (in standalone) `@fastify/static`:

| Method | Path                           | Purpose                                                                                                                                                                                                      |
| ------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| POST   | `/api/hooks/:providerId`       | Bearer-authenticated hook event ingress                                                                                                                                                                      |
| POST   | `/api/usage/:providerId`       | Bearer-authenticated usage report (status line bridge)                                                                                                                                                       |
| POST   | `/api/terminal/:agentId/files` | A file sent to an agent's terminal or a PC shell's (standalone, `?token=` + allowed Host like the terminal socket): saved on the host, its path answered                                                     |
| POST   | `/api/terminal/:agentId/paths` | Which paths printed in a terminal exist on the host (`{ paths }` → `{ existing }`), and `…/paths/reveal` to show one in its file manager; gated like the files route and answered only under a loopback Host |
| POST   | `/api/external-assets/import`  | An imported asset's files from the office's device (standalone, guarded as the file route): validated, kept only if it loads; 409 on a name collision                                                        |
| GET    | `/api/health`                  | Liveness: `{ ok, version, port, pid }`                                                                                                                                                                       |
| GET    | `/ws`                          | Bidirectional protocol channel                                                                                                                                                                               |
| GET    | `/*` (standalone only)         | Webview SPA via `@fastify/static`                                                                                                                                                                            |

`/ws` is gated in **two tiers**, because messages over this socket launch shells, grant durable machine-wide hook consent, and rewrite persisted state.

1. **Connection** (`isAllowedWebSocketOrigin`): embedded requires the Bearer token; standalone requires a same-origin handshake. A missing Origin still connects (non-browser clients send none). This tier is weak by design — a DNS-rebound page sends `Origin` and `Host` as the same attacker-chosen name and IS accepted (`httpServerWs.test.ts` pins that).
2. **Privileged messages** (`standaloneTokenValid`, `ClientMessageContext.privileged`): proved by an out-of-band secret — embedded via its Bearer token, standalone via the server token in the `/ws` `?token=` query, which the CLI prints in the local URL and the SPA forwards (`webview-ui/src/transport/index.ts`). **Never a network position**: peer address, `Host` and `Origin` all ride the channel a proxy speaks, so a LAN-bound forwarder piping bytes to 127.0.0.1 satisfies all three. The token is a replayable bearer capability, not evidence of locality — it reaches browser history (Fastify's request log redacts it, `wsAuth.redactTokenQuery`), so the printed URL is documented to the user as a secret. Standalone persists it in `~/.pixel-agents/standalone-token` (0600) so a bookmarked URL survives restarts; `--rotate-token` replaces it (revoking every device at once; refused while another standalone server is running, since it would keep honouring the old one). The terminal socket (`/terminal/:agentId`) carries it the same way and both sockets decide privilege with ONE predicate, `wsAuth.standaloneHandshakeVerdict`: the token AND an allowed `Host` — loopback, a specific `--host`, or a name passed with `--allowed-host` (anti-DNS-rebinding defence in depth). The allowlist is explicit rather than "loopback when loopback-bound" because a reverse proxy (Tailscale Serve) forwards to 127.0.0.1 under its public name; a loopback-only rule forced `--host 0.0.0.0`, exposing the port and the token in transit to the LAN. **An unprivileged client is read-only**: it may load and watch the office (`webviewReady`) and NOTHING else — every other message is refused by one gate at the top of `handleClientMessage` (`refuseReadOnly`), so a new message type is privileged by default. Where the UI updates optimistically (settings toggles, hooks toggle, asset directories, area mappings), the refused client is re-sent the real state. A tokened connection under an unlisted Host is read-only too and logs the `--allowed-host` hint. A second standalone launch reuses a running server only when its access matches (`ServerConfig.standalone`: terminal on/off, bind host, allowed hosts) — otherwise `--no-terminal` would silently attach to a server with a shell.

The **hooks preference is persisted only after the install/uninstall settled and the on-disk result agrees** — writing it first strands the user when an uninstall fails: entries still firing, but a persisted hooks-off makes the next startup skip the consent/install path entirely.

Server discovery written to `~/.pixel-agents/server.json` with `{ port, pid, authToken }`. Multi-window safe: a second server detects an existing `server.json` and reuses or replaces it based on PID liveness.

### ClientMessageHandler

Single dispatch point for `ClientMessage`. Each variant calls into `AgentRuntime`, `AgentStateStore`, `LayoutPersistence`, or `FileStateAdapter`, or delegates to host-specific callbacks (`onLaunchAgent`, `onOpenSessionsFolder`, `onExportLayout`, `onImportLayout`, `onSetHooksEnabled`). Both surfaces wire the same handler.

### ServerAgentState (server/src/types.ts)

Per-agent runtime data: provider reference, session key, transcript-fallback fields (`jsonlFile`, `fileOffset`, `lineBuffer`), tool state Maps and Sets, team fields (`teamName`, `agentName`, `isTeamLead`, `leadAgentId`, `teamUsesTmux`), context usage (`contextTokens`, `maxContextTokens`, `sawMainChainUsage`), and the **`hookDelivered`** flag that suppresses heuristic timers when hooks are flowing.

## Lessons

- Hook-based IPC failed in early prototypes (hooks captured at startup, env vars don't propagate). HTTP `/api/hooks/:providerId` with `~/.pixel-agents/server.json` discovery works.

## Key decisions

- **Layered codebase** (core → server → adapters; core → webview-ui). Standalone CLI never imports `adapters/vscode/` and vice versa.
- **AgentRuntime** shared lifecycle core, composed by both surfaces.
- **AgentStateStore** as single source of truth with typed mutations and typed events. No transport calls outside the broadcast layer.
- **Transport abstraction**: `MessageTransport` interface, `PostMessageTransport` + `WebSocketTransport`. One branching point in the entire UI.
- **HookProvider** as the integration boundary, with optional file fallback. New CLIs are a single subdirectory under `server/src/providers/hook/<id>/`.
- **Single `WebviewViewProvider`** (panel area, not editor area).
- **Inline esbuild problem matcher** (no extra extension needed).
