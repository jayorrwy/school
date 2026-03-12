# P4 Teaching Hub — Replit.md

## Overview

P4 Teaching Hub is an interactive whiteboard application built for Ashpark Primary School, designed to support classroom teaching for P4 (Primary 4) students. Homepage is scrollable with 3 pupil kiosk cards in a row + 4 labelled sections (Literacy & Language, Numeracy & Games, Classroom, Dashboards). Tools include:

1. **Mental Maths** (`/mental-maths`) — Dynamically generated maths questions covering multiplication, division, fractions, time, inverse operations, and quick reasoning. Supports three difficulty levels (support/core/challenge) and a 5-day weekly grid mode.
2. **Flash & Recall** (`/flash-recall`) — Timed flashcard tool for P3 and P4 common words, with example sentences, sentence highlighting, pastel-coloured cards, configurable countdown timer (2s/3s/5s/10s or Hold mode), and scoring.
3. **Spelling Wall** (`/spelling-wall`) — Multi-mode spelling tool with Look & Learn, Dictation, Build the Word, Spot the Mistake, and other activities, organized by week and ability group.
4. **Writing Whiteboard** (`/writing`) — Writing prompts and scaffolds for 4 genres (Have-a-Go Prompts, Report, Discussion, Explanation). 10 curriculum packs per genre with Model Text, Annotate, Writing Frame and Live Canvas tabs. Support/Core/Challenge level selector.
5. **Grammar Toolkit** (`/grammar`) — 18 Write On Track grammar lessons across 7 categories. 4-phase teaching flow: LI → I Do → We Do → You Do.
6. **P4 Games Hub** (`/games`) — Dark-navy interactive games page with Literacy Hub (Wordle, Country Guesser, Sentence Fix, Timeline Year Game, Convince the Class debate tool) and Numeracy Hub (Factor Hunter, Inverse It, Fraction of a Number, Spot the Mistake, Time Trap).
7. **Numeracy Teaching Toolkit** (`/numeracy`) — 6-module teaching tool: Daily Starter Generator, Arrays + Inverse Builder, Fractions Lab, Time Lab, Calendar + Timetable Explorer, Quick Checks.
8. **Speaking & Listening — Oracy Hub** (`/oracy`) — Deep purple theme. 5 whole-class oracy games: Listening Ladder Live (8 move buttons + stem display + think timer), Paraphrase Pass (sentence → paraphrase + add-on), Question Boss (scenario + 4 question type buttons + pinboard), Barrier Talk (timed reveal prompt + spatial vocab strip), Clarity Challenge (instructions rubric meter 0–12). All games share a Support/Core/Challenge stem panel at the bottom with 24 stems from the P4 oracy curriculum.
9. **Comprehension Depth — Reading Hub** (`/reading`) — Deep teal theme. 6 reading games: Fact/Inference/Opinion Sort (tap to cycle category → reveal answers), Evidence Hunt (tap sentences to pin to Evidence Box), Sequence Surgery (↑/↓ reorder shuffled sentences), Missing Sentence (3-option gap fill + cohesion explanation), Word Choice Zoom (focus word + swap alternatives), Prediction With Proof (3-chunk reveal + prediction log). 6 original texts with full data (fio_sort, evidence_questions, sequence_cards, missing_sentence, word_choice, chunks). Text picker with tag filter + random.
10. **Handwriting Toolkit** (`/handwriting`) — Dark navy theme. Two modes: (a) **Nelson Pre-Lessons** — PDF viewer (pdfjs-dist) rendering Nelson Handwriting Book 3 pages 6–21, Unit selector pills 1–8, Focus/Extra page toggle, left panel with teacher cue / words / sentence (Playwrite US Modern cursive) / Spot-It A/B / Quick Check, interactive overlay toolbar (Animate, Trace drawing on canvas, Highlight bands for ascenders/descenders/baseline, Reveal mask, Spot-It full-screen, Timer SVG arc, Print); (b) **Type Your Own** — textarea → live cursive preview on 4-line handwriting guides (cream background), controls for font size/letter spacing/line spacing/slant/guides toggle, reveal line-by-line, 4 quick-fill passages, print to A4 pupil sheet. Static asset: `client/public/nelson-book3.pdf`. Font: Playwrite US Modern (Google Fonts).
11. **Class Expectations** (`/expectations`) — Pastel-themed 3-panel layout. **Library panel** (left, w-72): 20+ expectations across 7 categories (Ready/Respectful/Safe/Learning/Friendships/Transitions/Digital), search bar, multi-select category filter pills, each card with SVG blob sticker + title + statement, tap to add (max 3). **Selected panel** (centre, flex-1): up to 3 selected expectations with reveal tabs (Looks Like / Sounds Like / Not Yet — AnimatePresence slide-open), Teach Mode overlay (full-screen spotlight with ◀▶ navigation, ESC to close), Scenario Spinner (random classroom scenario + answer buttons with correct/incorrect feedback), Ready Meter (5 emoji tap levels + animated fill bar). **Poster Preview** (right, w-72): live A3 thumbnail, 5 pastel themes (Cotton Candy/Ocean Pops/Sunny Sorbet/Berry Milk/Minty Cloud), portrait/landscape toggle, Reduce Motion toggle, Print A3 (canvas-confetti burst + window.open print popup). **Data files**: `client/src/data/expectations.ts` (20 expectations, 10 scenarios, THEMES, CATEGORY_COLORS, CONFETTI_COLORS). **Sticker library**: `client/src/components/stickers.tsx` (24 SVG blob stickers using lucide-react icons, one per sticker ID). All state persisted to localStorage.

12. **Maths Millionaire** (`/maths-millionaire`) — Full-screen iframe of `client/public/maths-millionaire.html` (self-contained 1689-line space/gold UI game). Pupils select their name (fetched from `/api/pupils`), play through 7 benchmark sections (times tables, division, fractions, time, calendar). Results saved to `maths_scores` DB table via `POST /api/maths-scores`. Teacher dashboard (PIN: 1234) shows heatmap, benchmarks, intervention planner and error analysis — all data fetched from DB.
13. **Emotional Check-In** (`/checkin`) — Pupil kiosk. Full DB persistence via PostgreSQL. Teacher dashboard at `/checkin-dashboard`.
14. **Literacy Check-In** (`/literacy`) — Pupil kiosk with adaptive spelling & grammar. Full DB persistence. Teacher dashboard at `/literacy-dashboard`.
15. **Class Jobs** (`/class-jobs`) — DB-backed via `app_store` table. State syncs from DB on load; every `lsSet` call also mirrors to DB via `PUT /api/store/:key`. Module at `client/src/modules/class-jobs/useStore.ts`.

16. **Morning Meeting** (`/morning-meeting`) — Walk-in class board for the start of the day.
17. **Spelling Wheel** (`/spelling-wheel`) — Wheel of Fortune-style spelling game for P4 word sets with team mode, clue ladder, BANKRUPT & FREE SPIN.
18. **Glasgow Subway Diorama Project** (`/subway`) — Pupil iPad kiosk app for the P4 Glasgow Subway shoebox diorama project. Dark navy/orange SPT theme. Three sessions: (1) Plan — station picker (15 Glasgow Subway stations), wall colour swatch (12 colours), platform colour swatch, reference photo lightbox (6 AI-generated Glasgow Subway images at `/subway/*.png`), finger-draw canvas with shoebox outline pre-drawn, plan summary; (2) Build & Paint — reference photos gallery + colour guide + painting tips + mark done; (3) Reflect — 3-star rating + 4 sentence starter textareas (went well / tricky / again / learned) + confetti on finish. State persists to API on every meaningful action. Animated subway train loops across bottom; SPT roundel spins. Teacher whiteboard dashboard at `/subway-dashboard`.

**Glasgow Subway Teacher Dashboard** (`/subway-dashboard`) — PIN-gated (1234) teacher whiteboard tool. Header: animated looping subway train, spinning roundel, live status pill counts (stuck/planning/building/done). Guide tab: 3 session tabs (Plan/Build/Reflect) each with — reference photo grid with lightbox, coloured guide panel (diorama SVG diagram / colour guide / CfE outcomes), and scrollable step-by-step instruction cards with timing strips (tickable to cross off during lesson). Pupils tab: responsive grid of coloured pupil tiles showing status, pulsing red border when stuck/help requested, click to open detail modal showing colour choices, sketch image, and reflection write-up. Auto-refreshes every 30s.

**DB**: `subway_progress` table (`pupil_id` PK refs `pupils`, `stuck` bool, `session1`/`session2`/`session3` jsonb, `updated_at`). API: `GET /api/subway/all`, `GET /api/subway/:pupilId`, `PUT /api/subway/:pupilId`.

Game scores and all key state saved to PostgreSQL database.

---

## User Preferences

Preferred communication style: Simple, everyday language.

---

## System Architecture

### Frontend

- **Framework:** React (via Vite), TypeScript
- **Routing:** Wouter (lightweight client-side router)
- **UI Components:** shadcn/ui (built on Radix UI primitives), styled with Tailwind CSS
- **Fonts:** Fredoka (display), Nunito (body) — loaded from Google Fonts; kid-friendly aesthetic
- **Animation:** Framer Motion for page transitions, animated blobs, and card animations; canvas-confetti for celebration effects
- **State & Data Fetching:** TanStack React Query for server state; local React state for in-game logic
- **Form Handling:** react-hook-form with Zod resolvers

**Key design decisions:**
- All game logic is client-side (question generation, word lists, spelling data are embedded in the frontend)
- The only server interaction is posting/fetching scores via `/api/scores`
- Animated floating background blobs (`BackgroundBlobs` component) appear on every page for a playful aesthetic
- Each tool is a separate page component under `client/src/pages/`

### Backend

- **Runtime:** Node.js with Express
- **Language:** TypeScript (compiled via esbuild for production, tsx for development)
- **API:** REST endpoints only — `GET /api/scores` and `POST /api/scores`
- **Validation:** Zod schemas defined in `shared/schema.ts` and `shared/routes.ts`, used on both client and server (type sharing)
- **Session/Auth:** No authentication — this is a public classroom tool

**Key files:**
- `server/index.ts` — Express app entry point
- `server/routes.ts` — API route registration
- `server/storage.ts` — Database access layer (`IStorage` interface + `DatabaseStorage` implementation)
- `server/db.ts` — Drizzle ORM connection to PostgreSQL via `pg` Pool

### Shared Code (`shared/`)

- `shared/schema.ts` — Drizzle table definitions and Zod insert schemas (scores table)
- `shared/routes.ts` — Typed API route descriptors shared between client hooks and server handlers; ensures client and server agree on paths, methods, and schemas

This pattern allows the `use-scores.ts` hook to reference `api.scores.create.path` directly rather than hardcoding strings.

### Data Storage

- **Database:** PostgreSQL (via `DATABASE_URL` environment variable)
- **ORM:** Drizzle ORM with `drizzle-kit` for migrations
- **Schema:** Single `scores` table:
  - `id` (serial PK)
  - `game` (text) — which game, e.g. `'mental-maths'`
  - `playerName` (text, default `'Player'`)
  - `score` (integer)
  - `totalQuestions` (integer)
  - `difficulty` (text) — `'support'`, `'core'`, or `'challenge'`
  - `createdAt` (timestamp, defaultNow)

### Build System

- **Dev:** Vite dev server proxied through Express (`server/vite.ts` sets up Vite middleware)
- **Production:** `script/build.ts` runs Vite for the client, then esbuild to bundle the server as a single CJS file (`dist/index.cjs`). Selected server deps are bundled inline (see allowlist in `script/build.ts`) to improve cold start times.
- **Path aliases:** `@/` → `client/src/`, `@shared/` → `shared/`, `@assets/` → `attached_assets/`

---

## External Dependencies

| Dependency | Purpose |
|---|---|
| PostgreSQL | Persistent storage for game scores |
| Drizzle ORM + drizzle-kit | Database query builder and schema migrations |
| TanStack React Query | Server state management and caching |
| Framer Motion | Animations (blobs, transitions, card effects) |
| canvas-confetti | Celebration animations on game completion |
| Radix UI / shadcn/ui | Accessible, composable UI primitives |
| Tailwind CSS | Utility-first styling |
| Wouter | Client-side routing (lightweight, no React Router) |
| Zod | Runtime validation shared between client and server |
| react-hook-form | Form state management |
| Google Fonts | Fredoka + Nunito typefaces (loaded via `<link>` in `index.html`) |
| Replit Vite plugins | `vite-plugin-runtime-error-modal`, `vite-plugin-cartographer`, `vite-plugin-dev-banner` (dev only) |

### Environment Variables Required

- `DATABASE_URL` — PostgreSQL connection string (must be set before starting; both `server/db.ts` and `drizzle.config.ts` throw if missing)