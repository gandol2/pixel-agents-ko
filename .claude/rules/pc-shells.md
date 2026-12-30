---
paths:
  - 'server/src/{pcShells,pcShellPlace}.ts'
  - 'core/src/pcShells.ts'
  - 'server/src/terminal/pcShells.ts'
  - 'adapters/vscode/vscodePcShells.ts'
  - 'webview-ui/src/pcShells/**'
---

# PC shells

**Full reference: `docs/design/pc-shells.md` — read it before touching `server/src/pcShells.ts`, `pcShellPlace.ts`, `terminal/pcShells.ts`, `adapters/vscode/vscodePcShells.ts` or `webview-ui/src/pcShells/`.**

- **A shell is NOT an agent**: never in the store, so no provider, session, transcript, hooks, look, seat or gauge. It has its own id space (`isPcShellId`, read only at the wire and socket boundaries); the agents' terminal seam refuses shell ids. Agents reach shells only through the MCP's own shell tools (standalone only).
