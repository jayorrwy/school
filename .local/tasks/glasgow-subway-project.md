# Glasgow Subway Diorama Project — Full Feature

## What & Why
Add the P4 Glasgow Subway diorama project to the Teaching Hub as two beautiful, interactive pages: a pupil-facing iPad app that guides children through all 3 sessions (plan, build, reflect), and a teacher-facing whiteboard guide + live progress dashboard. Real Glasgow Subway images must be sourced and embedded throughout. The aesthetic should be dark and dramatic — SPT orange on near-black — with heavy use of animations.

## Done looks like
- `/subway` — Pupil iPad app loads showing an animated welcome screen with a running subway train, SPT roundel, and name picker (uses the existing pupils list from `/api/pupils`)
- Pupils tap through Session 1 (pick station, wall colour, platform colour, see reference photos, sketch on a finger-drawing canvas), Session 2 (reference photos + painting tips), Session 3 (star rating, four sentence-starter write-up fields, confetti on finish)
- Each pupil's progress (station choice, colours, drawing as dataURL, write-up, stuck flag) saves to the database and is readable by the teacher dashboard
- `/subway-dashboard` — PIN-gated (PIN: 1234) teacher page with two tabs: **Guide** and **Pupils**
  - **Guide tab** — full-screen, no-scroll whiteboard display: three session tabs (Session 1 / 2 / 3), each showing real Glasgow Subway reference photos with a Ken Burns zoom effect, an animated SVG diorama cross-section diagram labelled with callout arrows, and step-by-step build instructions that the teacher can tick off live during the lesson. An animated subway train runs across the header on loop.
  - **Pupils tab** — live-refreshing grid of all pupils with coloured tiles showing status (Not started / Planning / Building / Reflecting / Done / Needs help), tap a tile to see that pupil's full details (station, colours, drawing, write-up sentences); "Needs help" tiles pulse red
- Real Glasgow Subway station photos are embedded throughout — station interiors with iconic orange tiles, the SPT roundel, platform signage, train interiors — sourced from freely available images and served from `client/public/subway/`
- Two new cards appear on the home page: a pupil kiosk card (🚇 Glasgow Subway) and a dashboards card (🚇 Subway Dashboard)
- All animations use framer-motion; no page scrolls on iPad or whiteboard (content fits viewport)

## Out of scope
- Firebase / real-time websocket updates (polling every 30 seconds is fine for the teacher dashboard)
- Photo capture from the iPad camera
- Printing from the pupil iPad view (teacher dashboard has evidence view only)
- Per-pupil session locking (all three sessions visible from home, no forced ordering)

## Tasks

1. **Database schema + API routes** — Add a `subwayProgress` table to `shared/schema.ts` with columns: `pupilId` (FK to pupils), `stuck` (boolean, default false), `session1` (jsonb: station, wallColour, wallColourName, platformColour, platformColourName, drawingDataUrl, complete), `session2` (jsonb: visited), `session3` (jsonb: stars, well, tricky, again, learned, complete), `updatedAt` (timestamp). Add `getSubwayProgress(pupilId)`, `upsertSubwayProgress(pupilId, data)` to the storage interface, and expose them via `GET /api/subway/:pupilId` and `PUT /api/subway/:pupilId`. Run `npm run db:push` to create the table.

2. **Source and embed real Glasgow Subway images** — Use web search to find Creative Commons or publicly available photos of Glasgow Subway stations (orange tiled walls, SPT roundel, platform signage, train interior/exterior, Kelvinbridge or Hillhead interiors). Download 6-8 images and save them to `client/public/subway/`. These images are used in both the pupil app (reference gallery) and the teacher whiteboard guide.

3. **Pupil iPad app (`/subway`)** — Build `client/src/pages/subway-pupil.tsx` as a full-screen, no-scroll React page using framer-motion for all transitions. Structure:
   - **Welcome**: dark navy background, animated SVG subway train driving in from left, SPT roundel slowly spinning, `<select>` populated from `/api/pupils`, orange "Let's Go! 🚇" CTA
   - **Home**: pupil name top-left, three large session cards in the centre showing status badge (Not Started / In Progress / Done), animated train silhouette at the bottom, "🙋 Help" toggle button that saves `stuck: true` to API
   - **Session 1 — Plan**: one step per screen (station grid → wall colour swatches → platform colour swatches → reference photo gallery with real images → finger-drawing canvas with subway box pre-outlined → plan summary → save), each step slides in from the right with framer-motion, progress dots at top
   - **Session 2 — Build**: real reference photo gallery (scrollable within the content area), colour swatches from their Session 1 choices, five painting tips, "Mark as done" button
   - **Session 3 — Reflect**: three star rating → four sentence-starter text areas ("Something that went well was…", "I found it tricky when…", "If I did it again I would…", "I learned that…") → "I'm Finished!" button triggers canvas confetti burst, session marked done
   - State loads from API on mount (fallback to localStorage), saves to API on every meaningful action

4. **Teacher whiteboard view + dashboard (`/subway-dashboard`)** — Build `client/src/pages/subway-dashboard.tsx` with a PIN gate (1234) matching the check-in dashboard pattern. After PIN, show two tabs:
   - **Guide tab** (default): no-scroll whiteboard display. Three session tabs across the top. Each session shows: animated header with looping SVG subway train, real station photos in a two-column grid with Ken Burns CSS animation, an SVG diorama diagram (landscape shoebox cross-section) with labelled callout arrows showing where background/tiles go, where the car sits, where the passengers stand, and step-by-step build instructions rendered as clickable tick cards (click to cross out and fade, tracking where the class is). Timing strips ("~10 min", "~15 min") beside each step group.
   - **Pupils tab**: grid of pupil tiles using the same colour coding as the teacher check-in dashboard (grey = not started, amber = session 1, blue = session 2, green = done, red pulsing = stuck/needs help). Shows live counts at top ("3 planning · 8 building · 12 done · 1 needs help"). Click a tile to open a modal showing that pupil's station choice, wall/platform colour swatches, their sketch drawing (img from dataURL), and their Session 3 write-up. Auto-refreshes every 30s.

5. **Home page + routing** — Add `/subway` and `/subway-dashboard` routes to `client/src/App.tsx`. Add a 🚇 Glasgow Subway card to the Pupil Kiosk row on the home page index (dark navy/orange gradient, badge "NEW") and a 🚇 Subway Dashboard card to the Dashboards section. Update `replit.md` with the new routes and feature description.

## Relevant files
- `client/src/App.tsx`
- `client/src/pages/index.tsx`
- `shared/schema.ts`
- `server/storage.ts`
- `server/routes.ts`
- `client/src/pages/checkin-dashboard.tsx:1-50`
- `client/public/`
