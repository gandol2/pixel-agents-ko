---
paths:
  - 'server/__tests__/**'
  - 'webview-ui/test/**'
  - 'e2e/**'
---

# Testing

**Full reference: `docs/design/testing.md` — read it before writing or running tests.**

Every server test file starts with `$HOME` pointed at a fresh temp dir (`__tests__/isolateHome.setup.ts`), so no test can read or write the real `~/.pixel-agents` or `~/.claude`. **Tests delete folders only through a guard** (`server/__tests__/helpers/removeTempDir.ts`: `removeTempDir` — a mkdtemp folder directly in the temp dir —, `removeInTempDir` — something inside one —, `clearTestHome` — names under a home it first checks is a test's mkdtemp folder; `e2e/helpers/removeTempDir.ts`; `webview-ui/test/helpers/removeTempDir.ts`): an ESLint rule (`eslint-rules/noComputedRecursiveDelete.mjs`) bans every other recursive rm under `server/__tests__`, `e2e` and `webview-ui/test`, since a test removing a computed path once emptied the user's whole temp directory.

**Running VS Code e2e locally needs explicit approval.** The VS Code specs (`e2e/tests/claude/**`) launch real VS Code windows one after another, which cover the screen and steal keyboard focus from whatever the user is typing in. Ask the user before running any of them, and when approved:

- Run them **once, at the end of an implementation** — never as an intermediate check.
- **Never from a subagent**: delegated work verifies with typecheck, lint, unit tests, and the standalone specs (`e2e/tests/standalone/**`, headless browser, no windows).

**Authoring rules (normative)**: before writing a new spec, read `e2e/README.md` → "Mocking model & rules". It is the single source of truth for the process-boundary principle, the append-only transcript rule, the assert-on-visible-outcomes discipline, and the one standalone-server exception. New tests must follow that model.
