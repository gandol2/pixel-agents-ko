---
paths:
  - 'core/src/teamProvider.ts'
  - 'server/src/{teamUtils,backgroundSpawns,subagentWatch,fileWatcher}.ts'
  - 'server/src/providers/hook/claude/claudeTeamProvider.ts'
  - 'webview-ui/src/hooks/useExtensionMessages.ts'
---

# Teams, Teammates and background spawns

**Full reference: `docs/design/teams.md` — read it before touching teammate detection, `backgroundSpawns.ts`, `subagentWatch.ts`, the team and background-agent scans, or the Subtask gate in `useExtensionMessages.ts`.** It covers the four teammate modes, implicit teams (Claude 5) and their generations on resume, sidecar-backed background spawns, interim notices and dismissal.

- **Sub-agent vs Teammate is ONE rule**: a background spawn's sidecar `name` (`classifySpawn`). Named → a Teammate, its own seated character, the spawner badged Lead; unnamed → a Sub-agent, the Subtask sub-character, its transcript watched in a shadow `AgentStateStore` (`subagentWatch.ts`), never persisted.
- **A sidecar counts only when it matches a LIVE spawn of the lead** (tool id or task id), and a spawn whose call carries a `name` is never classified before its launch result lands.
- **An interim notice ends nothing**: a background agent waiting on background work of its own gets completion-shaped notices each time it pauses; only the provider tells them apart (`TeamProvider.readSpawnNotices`).
