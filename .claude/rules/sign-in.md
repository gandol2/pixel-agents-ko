---
paths:
  - 'server/src/cliSignIn.ts'
  - 'server/src/providers/hook/claude/claudeSignIn.ts'
  - 'server/src/terminal/trustPrompt.ts'
  - 'webview-ui/src/components/IntroSignIn.tsx'
  - 'webview-ui/src/signIn/**'
---

# Sign-in

**Full reference: `docs/design/sign-in.md` — read it before touching `server/src/cliSignIn.ts`, `claudeSignIn.ts`, `terminal/trustPrompt.ts`, `IntroSignIn.tsx` or `webview-ui/src/signIn/`.**

- **Signed in is the CLI's word**: after a login ends, `status()` is asked again and only its answer counts. The code is never stored.
