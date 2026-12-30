---
paths:
  - 'server/src/tutorial/**'
  - 'core/src/tutorial/**'
  - 'webview-ui/src/tutorial/**'
  - 'webview-ui/src/office/engine/greeterHandoff.ts'
---

# Tutorial

**Full reference: `docs/design/tutorial.md` — read it before touching `server/src/tutorial/`, `core/src/tutorial/`, `webview-ui/src/tutorial/`, the greeter's handoff or the Guide's launch.** Why it is shaped this way: `docs/adr/0004`.

- **Nothing launches before `startTutorial`**: on the yes the greeter walks to a free seat and sits, and the Guide then takes its look, seat and place.
- **The Guide is never typed into**: it reads `tutorial` status every turn, which tells it what the user did.
