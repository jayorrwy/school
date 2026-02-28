# P4 Teaching Hub — Replit.md

## Overview

P4 Teaching Hub is an interactive whiteboard application built for Ashpark Primary School, designed to support classroom teaching for P4 (Primary 4) students. It provides seven main learning tools:

1. **Mental Maths** (`/mental-maths`) — Dynamically generated maths questions covering multiplication, division, fractions, time, inverse operations, and quick reasoning. Supports three difficulty levels (support/core/challenge) and a 5-day weekly grid mode.
2. **Flash & Recall** (`/flash-recall`) — Timed flashcard tool for P3 and P4 common words, with example sentences, sentence highlighting, pastel-coloured cards, configurable countdown timer (2s/3s/5s/10s or Hold mode), and scoring.
3. **Spelling Wall** (`/spelling-wall`) — Multi-mode spelling tool with Look & Learn, Dictation, Build the Word, Spot the Mistake, and other activities, organized by week and ability group.
4. **Writing Whiteboard** (`/writing`) — Writing prompts and scaffolds for 4 genres (Have-a-Go Prompts, Report, Discussion, Explanation). 10 curriculum packs per genre with Model Text, Annotate, Writing Frame and Live Canvas tabs. Support/Core/Challenge level selector.
5. **Grammar Toolkit** (`/grammar`) — 18 Write On Track grammar lessons across 7 categories (Sentence Basics, Nouns, Adjectives, Verbs, Conjunctions, Punctuation, Adverbs, Structure). 4-phase teaching flow: LI → I Do → We Do → You Do. Category filter tabs, starred favourites (localStorage), tap-to-reveal We Do, side-by-side broken/fixed I Do panel.
6. **P4 Games Hub** (`/games`) — Dark-navy interactive games page with two sub-hubs: Literacy Hub (Wordle, Country Guesser with SVG world map + heat-colour proximity, Sentence Fix with tap-to-correct error words) and Numeracy Hub (Factor Hunter, Inverse It, Fraction of a Number, Spot the Mistake, Time Trap). All game data is embedded client-side.
7. **Numeracy Teaching Toolkit** (`/numeracy`) — 6-module teaching tool: Daily Starter Generator (5 auto-generated questions per session), Arrays + Inverse Builder (interactive SVG dot grid with fact family), Fractions Lab (SVG Fraction Wall 8-row, SVG Fraction Pizzas, Fractions of Quantity with grouped dot display), Time Lab (large colour-coded SVG analogue clock with PAST/TO zones, random time generator, read/set pupil tasks), Calendar + Timetable Explorer, and Quick Checks (6 strand mini assessments). Support/Core/Challenge level saved to localStorage.

Game scores are saved to a PostgreSQL database via a REST API.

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