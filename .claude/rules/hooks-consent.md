---
paths:
  - 'server/src/providers/hook/*.ts'
  - 'server/src/providers/hook/claude/{claudeHookInstaller,claudeHookEntries,claudeSettingsFile,consentCopy,commandIdentity,statusLineInstaller}.ts'
  - 'webview-ui/src/components/Intro*.tsx'
  - 'webview-ui/src/hooks/{introTourState,useIntroTour}.ts'
---

# Hooks consent and the installer

- **Consent before any FIRST settings-file write**, per provider (`hooksConsent`: granted | declined, absent = unanswered). Exactly one population is asked, the one with nothing of ours installed; the ask is one box of the Intro's choices step; a choice is an absolute state command, committed in ONE config write. The ask-or-not predicate, the choice→action rule and the execution live ONCE in `server/src/providers/hook/` (`consentGate.ts`, `consentExecutor.ts`). Why: `docs/adr/0001`. **The Intro's steps and the installer's rules in full: `docs/design/hooks-consent.md` — read it before touching the Intro, consent or `claudeHookInstaller.ts`.**
- **`hooksStatus` is install state, `hooksEnabled` is preference.** The Settings switch binds to the install state with no optimistic update, and hooks-off is persisted only AFTER a successful uninstall.
- **Never rewrite a shape we did not author** in `~/.claude/settings.json`: refused or passed through, never replaced. Internal sentinels must not be values user JSON can hold.
- **Hook identity is anchored at both ends, not a substring**: ours = the `/.pixel-agents/hooks/claude-hook.js` suffix ending the command's FIRST token, matched case-insensitively.
