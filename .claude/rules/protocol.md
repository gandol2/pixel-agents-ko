---
paths:
  - 'core/asyncapi.yaml'
  - 'core/src/messages.ts'
  - 'server/src/clientMessageHandler.ts'
  - 'server/src/agentMessages.ts'
  - 'webview-ui/src/hooks/useExtensionMessages.ts'
  - 'scripts/generate-messages.ts'
---

# Wire protocol

**Full reference: `docs/design/protocol.md` — read it before adding or changing a message, and update it and its counts in the same change.**

- **A new ClientMessage is privileged by default**: an unprivileged (view-only) connection may send `webviewReady` and nothing else (see `docs/design/server.md` → "HTTP + WebSocket Server").
- **Who hears what**: account and machine data (usage, PC shells, external assets, worktrees, the MCP's status, the tutorial) go to privileged sockets only; an answer or a refusal goes to its sender alone; a broadcast is never replayed, so whatever a late office needs is in the connect snapshot.
