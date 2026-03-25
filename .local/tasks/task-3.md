---
title: Fix canvas colour variable crash
---
# Fix canvas `color` variable error

## What & Why
The drawing canvas crashes with "Can't find variable: color" because the floating text input's inline style uses `{ color, ... }` as a JS shorthand — but the state variable is named `colour` (British spelling). The fix is a single word change on one line.

## Done looks like
- Navigating to Session 1 → Step 5 (sketch canvas) no longer throws a runtime error
- The text tool works: tapping the canvas shows a floating input, typing and pressing Enter stamps the text onto the canvas in the selected colour
- All other tools (draw, erase, line, rect, oval) continue to work normally

## Out of scope
- Any other canvas or session changes

## Tasks
1. **Fix the typo** — Change `style={{ color,` to `style={{ color: colour,` on the one affected line in the DrawingCanvas component.

## Relevant files
- `client/src/pages/subway-pupil.tsx:417`