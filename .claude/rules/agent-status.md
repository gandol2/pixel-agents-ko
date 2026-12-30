---
paths:
  - 'server/src/{fileWatcher,transcriptParser,hookEventHandler,sessionRouter,dismissalTracker,liveSessions,agentMoves,agentRuntime,timerManager,contextUsage,resumedTranscript}.ts'
  - 'server/src/providers/hook/claude/**/*.ts'
---

# Agent status tracking

**Full reference: `docs/design/agent-status.md` — read it, its lessons included, before touching transcripts, hooks, timers, session adoption or the context gauge.**

- **Not every user text record is a prompt** (`userTextMeaning` in `transcriptParser.ts`). Transcript-only records (a compaction's summary, a background task's notice that wakes no one: `isCompactSummary` / `isVisibleInTranscriptOnly` / `queueTranscriptOnly`) and local commands (`<local-command-…>`, a `<command-name>`-first record: /model, /compact) start no turn; read as prompts they left an agent at rest marked active until its next turn ended. `[Request interrupted by user]` ENDS a turn, and nothing else says so (no Stop hook, no `turn_duration`); its `for tool use` variant is ignored while a prompt is unanswered (a tool call stopped to deliver a queued prompt, whose turn is the one running). A `!` shell line's output IS a prompt: the model answers it. A replaced session (/clear, /resume: `reassignAgentToFile`) starts no turn either: `clearAgentActivity(…, 'over')`.
- **Resume reopens the OLD transcript.** Attaching an agent to a transcript starts at its end unless the file was born within the scan window (`fileWatcher.initialReadOffset`, shared by adoption and `reassignAgentToFile`): reading a resumed session from byte 0 replayed its history and resurrected background spawns that died with the previous process as Sub-agents that never left.
- **Snapshot, not a total.** Context = the newest turn's `input_tokens + cache_creation_input_tokens + cache_read_input_tokens` — no output tokens, exactly as Claude Code's own `context_window.used_percentage` counts it. Summing turns measures spend, not occupancy, and misses the cached tokens that ARE the context (`input_tokens` is single digits once caching kicks in). Falls on compaction and `/clear` for free.
- **Live session check** (standalone, `liveSessions.ts`): hooks miss a session that sat quiet through an office restart and one that ended without its SessionEnd, so at startup and every 10 s the office is compared with `HookProvider.runningSessions`: running sessions join, ended ones leave. A reading that failed takes nobody away, an agent the user closed is not called back while its session runs on, and hooks-only agents, our own terminals, Teammates and Sub-agents are never judged by it.
