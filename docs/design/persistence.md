# Persistence

Everything saved on the host, and how it is written (moved out of `CLAUDE.md`).

```
~/.pixel-agents/
  config.json              { vscode, standalone, externalAssets ({ id, kind, origin, path }[]; an older externalAssetDirectories read as linked packs), hooksConsent, hooksEnabled (both per-provider), directories, hostDirectoryDefaults ({ path, characters, characterOrder? }[]: a host Directory's default characters, the one thing of a host row the user sets; absent = none), recentCharacters, officeMcpConsent (granted|declined, absent = unanswered), officeMcpTools { levels (per tool group: off|readOnly|full, absent = full), byHand } (an older `officeMcpReadOnly: true` reads as every group readOnly; written back as a rollback shadow for older builds while no group is at full), officeMcpAgentAccess ('full', set by hand; absent = the office's agents have team access) }
  vscode-state.json        { agents, seats, cardOrder }
  standalone-state.json    { agents, seats, cardOrder, pcShells }  (`pcShells`: the live PC shells `{ id, uid, furnitureType, directoryName?, cwd }`, reattached under their ids after a restart where the PTY host kept their terminals, dropped at restore where none did; an agent in a Worktree keeps `worktree: { name, path, branch }`, one launched with a Nickname `nickname`; an older save's `homeWorktree` is ignored — the registry's `sessionIds` say which Worktrees a session holds)
  agent-seats.json         { sessions: { [sessionId]: { seatId, byHand?, at } } }: the seat each session had (standalone, `server/src/seating/`; `byHand` = the user picked it), so a restart changes nobody's place; the first run copies standalone-state.json to `.before-agent-seats`
  live-sessions.json       { seen, keptOut: { [sessionId]: at } }: the sessions once seen running, and those whose agent the user closed while they ran on (standalone, `liveSessions.ts`)
  layout.json              OfficeLayout (shared across surfaces)
  characters.json          CharacterProfile[] (shared across surfaces; absent = the six defaults)
  wardrobe-items.json      WardrobeItem[]: custom items saved from the pixel editor (absent = none)
  server.json              { port, pid, authToken }
  secretary.json, team.json  { url, token, access? ('full', the secretary's, once the user agreed) }: the MCP keys of the user's assistant and of other sessions outside the office (written by the tray program)
  usage-limits.json        { [providerId]: { fiveHour?, sevenDay?, updatedAt } } — last plan-usage report (usage bars)
  worktrees.json           WorktreeEntry[]: { directoryPath, name, path, branch, base: { mode, ref?, commit }, createdAt, lastUsedAt (last touched), activatedAt? (last made active by create/restore: the sweep's "its agent is on its way" marker), state: active|kept|parked|needsDecision, sessionIds (every session created/resumed in it, moved out of it, or carried over a /clear: who holds it), holder?: { pid, host } } — the Worktrees we created; `holder` = the Pixel Agents process with an agent in an `active` one (set on create/restore, claimed by `holdWorktreesOf` when an agent whose terminal this process owns joins its store — a standalone PTY or a VS Code terminal in this window, never an adopted/external agent, Teammate or Sub-agent, since every server hears every session's hooks and an adopter's claim would block the owner's retire on leave — dropped when it leaves `active`): every retire and the sweep skip an entry a live other process on this host holds, and one held on another host (`heldElsewhere`), since each process sees only its own agents
  mcp/<pid>-<rand>/agent-<id>.json  A running agent's `--mcp-config` (0600: the `/mcp` URL + its own token); the folder goes with its server
  uploads/                 Files sent to terminals while no other folder is set (swept: 7 days, 2 GB)
  imported-assets/         Imported assets: the office's own copy, one folder per import (named from the asset; `.incoming-*` while one is checked)
  hooks/claude-hook.js     Bundled hook script (CJS, shebang)
  hooks/claude-statusline.js  Status line bridge script (only while Usage Bars is on)
```

`FileStateAdapter({ namespace })` backs both runtimes. Per-namespace settings: `soundEnabled`, `sound` (the chime's volume and moments, `core/src/soundSetting.ts`), `lastSeenVersion`, `agentLabel` (the statuses the resting agent label shows in; the retired `alwaysShowLabels` is migrated on read), `watchAllSessions` (the hooks preference is per-provider and machine-global, at the config top level). Running both surfaces in parallel never clobbers either.

`migrateVsCodeState` (VS Code adapter only) walks each known legacy key once with **verify-before-clear** semantics: write to file, read back, only then clear the legacy key. While anything remains unmigrated, activation shows a non-blocking warning.

Layout and character-profile writes go through ONE `writeJsonAtomic` (tmp + rename) beside ONE generic watcher (`jsonFileWatcher.ts`: hybrid `fs.watch` + 2 s polling) used for both `layout.json` and `characters.json`; the write marks every live watcher of that path, after it succeeded (a failed write throws and marks nothing), so no watcher re-reads our own write and no caller has to remember to say so — except a `/ws` client's `saveLayout`, written with `reportToWatchers` so the VS Code panel's layout watcher still hears of it. An external `characters.json` change that validates updates the cached list and is broadcast as `characterProfilesLoaded` without a `saveId`; one that doesn't validate is ignored.

## Key decisions

- **Per-adapter namespaced persistence** under `~/.pixel-agents/`. VS Code and standalone never clobber each other.
- **Verify-before-clear migration** for legacy VS Code state.
