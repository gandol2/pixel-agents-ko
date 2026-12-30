---
paths:
  - 'server/src/**/*.ts'
  - 'adapters/vscode/**/*.ts'
  - 'core/src/provider.ts'
  - 'core/src/transport.ts'
  - 'core/src/adapter.ts'
---

# Server

**Full reference: `docs/design/server.md` — read it before touching the provider boundary, the runtime, the transports or the HTTP and WebSocket server.**

- **No module under `server/` calls a transport method directly.**
- The runtime dispatches on `kind`, never on CLI-specific tool names.
- **An agent's turn status is a store fact**: `setAgentStatus(id, { active } | { active: false, awaitingInput })` is the ONE way it changes — it sets `AgentState.turnStatus` ('active' | 'done' | 'waiting for input'), broadcasts `agentStatus`, and emits the `agentStatus` event (every report, repeats included); the hook handler, the transcript parser and the timers all call it, and nothing re-parses broadcasts to learn it.
- **An unprivileged client is read-only**: it may load and watch the office (`webviewReady`) and NOTHING else — every other message is refused by one gate at the top of `handleClientMessage` (`refuseReadOnly`), so a new message type is privileged by default.
- The **hooks preference is persisted only after the install/uninstall settled and the on-disk result agrees** — writing it first strands the user when an uninstall fails: entries still firing, but a persisted hooks-off makes the next startup skip the consent/install path entirely.
