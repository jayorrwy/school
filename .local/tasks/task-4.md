---
title: Fix pupil state not resetting on switch
---
# Fix pupil state not resetting on switch

## What & Why
When a pupil is selected on the welcome screen, their session state carries over from the previously tested pupil. Two related bugs in `goHome`:
1. The name change uses `setState(prev => ({ ...prev, name }))` — keeps all previous pupil's s1/s2/s3 data.
2. If the new pupil has no saved progress (API returns 404 / `{ message: ... }`), the `if (!data.message)` guard skips resetting, so old data stays.

Fix: reset all session state to blank defaults immediately on name selection, then overwrite only with real API data if it exists.

## Done looks like
- Selecting a pupil who has done nothing shows all 3 sessions as "Not Started"
- Selecting a pupil who has completed Session 1 shows it as "Done ✓", Sessions 2 & 3 as "Not Started"
- Switching between pupils always shows the correct state for *that* pupil
- No previously-tested pupil's answers, drawings, or colours bleed across to another pupil

## Out of scope
- Any other changes to the subway app

## Tasks
1. **Reset state on pupil select** — In the `goHome` function, call `setState` with a full fresh default object (not a partial `prev` spread) before navigating to the home screen, so old data is cleared immediately. Then, after the API fetch resolves, merge in real saved data only if the response is valid (no `message` property).

## Relevant files
- `client/src/pages/subway-pupil.tsx:493-510`