---
paths:
  - 'server/src/{conversations,worktreeResume}.ts'
  - 'webview-ui/src/conversations/**'
---

# Recent conversations

**Full reference: `docs/design/conversations.md` — read it before touching `server/src/conversations.ts`, `worktreeResume.ts` or `webview-ui/src/conversations/`.**

- **Pulled, never pushed**: `requestConversations` → `conversationsLoaded` to that client only — on open, when agents come or go, when a turn starts or ends, and every 30 s while open.
