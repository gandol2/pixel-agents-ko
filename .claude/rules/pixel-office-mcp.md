---
paths:
  - 'server/src/mcp/**'
  - 'webview-ui/src/officeMcp/**'
---

# Pixel Office MCP

**Full reference: `docs/design/pixel-office-mcp.md` — read it before touching `server/src/mcp/`, a tool, consent, launch/close, messages, or the layout / Character undo.** Why it is shaped this way: `docs/adr/0003`.

- **Injected at launch, never installed**: `--mcp-config <0600 file under ~/.pixel-agents/mcp/>` on every launch and resume through the office, in the provider's `mcpConfigFile` format (a CLI without it is offered no MCP), carrying a per-agent token (memory only; it IS the caller's identity). Nothing is written to `~/.claude`; adopted agents never get it; the server token never reaches an agent.
- **Who may do what** (this fork, `mcp/secretary.ts`): every tool, and answering agents' prompts, is the secretary's alone (the user's assistant outside the office, key in `secretary.json`, and only once the user agreed: `"access": "full"` there, else the 14 `BASIC_TOOLS`); a team member outside (key in `team.json`) and the office's own agents have the shorter `TEAM_TOOLS`. The tutorial's Guide has full access.
- **Edits wait for the user**: an office with unsaved editor changes (`layoutEditing {dirty}`) or an unsaved Characters draft (`charactersEditing {dirty}`) refuses agents' edits and undo. Undo restores the newest edit only while the office still holds what it wrote.
