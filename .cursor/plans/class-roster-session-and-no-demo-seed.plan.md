# Class roster: remove demo seed, session year, pupil snapshot alignment

## Decisions (from you)

- **Remove** the original demo roster (`classSeed.json` / startup seed), not layered on top of a real import.
- **Academic session** (e.g. 2025/26) is a **new field**; **stage** stays the existing hub **`classYear`** (e.g. P5).
- **Pupil snapshot** (“Ash” / pupil id dashboard) stays as implemented; subtitle and hub copy should reflect **stage + session** when set.

---

## 1. Stop demo pupil seeding

- **[`server/index.ts`](c:\Users\wysoc\Downloads\Mental-Math-Master\server\index.ts)**  
  - Remove unconditional `await seedPupils()` after `registerRoutes`, **or** gate it behind an explicit env flag (e.g. `SEED_DEMO_CLASS=1`) default **off** so normal dev/prod starts with **no** injected names.
- **[`server/classSeed.json`](c:\Users\wysoc\Downloads\Mental-Math-Master\server\classSeed.json)**  
  - Keep file only if optional seed is useful for contributors; otherwise delete and remove import from `index.ts`.
- **Existing DBs** that already contain the 28 demo rows: no automatic mass-delete without your OK (IDs `p01`–`p28` are predictable). Options to document or implement later:
  - One-off “Remove demo register” control on Class list (deletes only known seed IDs), or
  - Manual archive/delete in UI.

---

## 2. Hub settings: `academicYear` (session)

- Extend **[`client/src/modules/hub-settings/context.tsx`](c:\Users\wysoc\Downloads\Mental-Math-Master\client\src\modules\hub-settings\context.tsx)**  
  - `HubSettings`: add `academicYear: string` (e.g. `"2025/26"`).  
  - Defaults: empty string or a sensible placeholder; **`normalizeHubSettings`** must coerce unknown/legacy JSON so old saves still load.
- **[`client/src/pages/index.tsx`](c:\Users\wysoc\Downloads\Mental-Math-Master\client\src\pages\index.tsx)**  
  - Settings drawer: add labelled field **Academic session** (or “School year”) next to class year / school name; persist via existing `PUT /api/store/hub_settings`.

---

## 3. Class list import flow

- **[`client/src/pages/class-setup.tsx`](c:\Users\wysoc\Downloads\Mental-Math-Master\client\src\pages\class-setup.tsx)**  
  - Above **Bulk paste** (or in a short pre-step): show **Academic session** + reminder that **stage (P5)** is set in hub settings (link or inline text).  
  - On “Import names” (or explicit “Save class details”): call `saveSettings` / mutation with updated `academicYear` (and optionally sync `classYear` if you want both editable here — minimal scope: **session only** on this page, stage remains hub).
- Optional: preset session with a small select (e.g. 2024/25, 2025/26, 2026/27) plus custom input.

---

## 4. Pupil snapshot + API

- **[`server/storage.ts`](c:\Users\wysoc\Downloads\Mental-Math-Master\server\storage.ts)**  
  - `getHubClassYear` / snapshot pupil metadata: also read `academicYear` from `hub_settings` JSON.
- **[`shared/routes.ts`](c:\Users\wysoc\Downloads\Mental-Math-Master\shared\routes.ts)**  
  - `pupilSnapshotPupilSchema`: add optional `academicYear` (or single combined display helper on client only — prefer explicit field for consistency).
- **[`client/src/pages/pupil-snapshot.tsx`](c:\Users\wysoc\Downloads\Mental-Math-Master\client\src\pages\pupil-snapshot.tsx)**  
  - Subtitle pattern: `Pupil snapshot · {classYear}` when only stage; add `· {academicYear}` when session is non-empty (British punctuation, calm copy).

---

## 5. Out of scope / later

- Twin-safe duplicate **first name** blocking on `createPupil` (not required for this ticket).
- Automatic purge of legacy demo rows without a dedicated, explicit UI control.

---

## Implementation todos

- `seed-off`: Gate or remove `seedPupils` in `server/index.ts`; adjust/remove `classSeed.json` as agreed.
- `hub-academic-year`: Add `academicYear` to hub settings types, normalisation, homepage settings UI, and persistence.
- `class-setup-import`: Session field + save on import (or explicit save) on class-setup page.
- `snapshot-api-ui`: Extend snapshot API + pupil snapshot page subtitle with session + stage.

---

## Dependency note

Until demo seed is off and demo rows are cleared/archived, a **fresh database** or manual cleanup is the quickest way to see “only my class” after import.
