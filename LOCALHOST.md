# Run locally

## Prerequisites

- **Node.js 20+**
- **PostgreSQL** (local install, Docker, or a hosted provider such as Neon or Supabase)

## Setup

1. Copy environment template and edit values:

   ```bash
   copy .env.example .env
   ```

   On macOS/Linux: `cp .env.example .env`

   Set `DATABASE_URL` to your Postgres connection string. Optionally change `PORT` (default `5000`).

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create or update database tables (requires a reachable database):

   ```bash
   npm run db:push
   ```

## Development

```bash
npm run dev
```

Open **http://localhost:5000** (or your `PORT`). One process serves both the React app (Vite) and the API (Express).
Do not use a separate Vite preview/host for normal development unless you have explicitly set up a proxy.

## Production build (optional)

```bash
npm run build
npm start
```

## Troubleshooting

- **`DATABASE_URL must be set`** - Add `.env` in the project root with `DATABASE_URL=...`.
- **Connection refused / DB errors** - Confirm Postgres is running and the URL matches host, port, user, password, and database name.
- **Old homepage or broken `/api/*` responses** - Stop any old Node process already using port `5000`, then restart this repo with `npm run dev` and reopen `http://localhost:5000`.
- **Wrong host/port in the browser** - In local dev, always use the same origin as the API: `http://localhost:5000` (or the `PORT` from `.env`).
