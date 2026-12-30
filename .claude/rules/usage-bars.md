---
paths:
  - 'server/src/usageLimits.ts'
  - 'server/src/providers/hook/claude/{statusLineBridge,statusLineInstaller,claudeUsageBridge}.ts'
  - 'server/src/providers/hook/claude/hooks/claude-statusline.ts'
  - 'webview-ui/src/usage/**'
---

# Usage bars

**Full reference: `docs/design/usage-bars.md` — read it before touching `server/src/usageLimits.ts`, the status line bridge (`statusLineBridge.ts`, `statusLineInstaller.ts`, `claudeUsageBridge.ts`, `hooks/claude-statusline.ts`) or `webview-ui/src/usage/`.**

- **What is drawn follows what is reported, never a plan's name.** Nothing is drawn before the first report, and an account with no plan limits (`cliSignInStatus.planLimits: false`) gets no bars.
- **Usage is account data**: `usageLimits` / `usageBridgeStatus` go to privileged sockets only.
