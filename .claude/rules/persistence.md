---
paths:
  - 'server/src/**/*Persistence.ts'
  - 'server/src/{jsonFileWatcher,fileStateAdapter,adapterSettings,worktreeRegistry,liveSessions,conversations,usageLimits}.ts'
  - 'server/src/seating/**/*.ts'
  - 'adapters/vscode/migrateVsCodeState.ts'
---

# Persistence

**Full reference: `docs/design/persistence.md` — read it before adding, moving or changing anything saved under `~/.pixel-agents/`.**

- Layout and character-profile writes go through ONE `writeJsonAtomic` (tmp + rename) beside ONE generic watcher (`jsonFileWatcher.ts`: hybrid `fs.watch` + 2 s polling) used for both `layout.json` and `characters.json`; the write marks every live watcher of that path, after it succeeded (a failed write throws and marks nothing), so no watcher re-reads our own write and no caller has to remember to say so — except a `/ws` client's `saveLayout`, written with `reportToWatchers` so the VS Code panel's layout watcher still hears of it. An external `characters.json` change that validates updates the cached list and is broadcast as `characterProfilesLoaded` without a `saveId`; one that doesn't validate is ignored.
