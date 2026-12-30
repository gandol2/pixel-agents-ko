---
paths:
  - 'webview-ui/src/office/editor/**'
  - 'webview-ui/src/hooks/{useEditorActions,useEditorKeyboard}.ts'
  - 'core/src/layout/**'
---

# Layout editor

**Full reference: `docs/design/layout-editor.md` — read it before touching `webview-ui/src/office/editor/`, the editor hooks (`useEditorActions.ts`, `useEditorKeyboard.ts`), `core/src/layout/editOps*` or `sections.ts`.**

- **Every edit goes through `commitLayout(layout, session)`**: edits sharing `editorState.undoSession` collapse into one undo entry (a stroke, a slider run, one section pick's restyles); 50 levels.
