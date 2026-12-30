---
paths:
  - 'core/src/characters/**'
  - 'core/src/characterProfiles.ts'
  - 'server/src/character*.ts'
  - 'webview-ui/src/characters/**'
---

# Characters

**Full reference: `docs/design/characters.md` — read it before touching `core/src/characters/`, `core/src/characterProfiles.ts`, the wardrobe art, the cast store or the Characters view.**

- **Wardrobe art**: one finished, uncoloured 128×96 PNG per part in `core/src/characters/art/`. Adding a part = its PNG + its line in `wardrobe.json`; `decodeWardrobe` fails loudly on a mismatch. Inlined into the webview bundle, copied to `dist/assets/wardrobe/` for the server.
- **Slot table** (`slots.ts`): a piece is defined once, in `LAYERS`; everything else is derived.
- **Dress code** (`dressCode.ts`): while the cast holds a rank sample (팀장 / 팀원 / 알바), an agent's Nickname picks its character, on every launch, resume and rename; the office draws it with its Area's colour as skin and, on a sample, its model's colour as hat. The profiles are never written.
