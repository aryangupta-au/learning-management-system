# Deployment

## Option 1 — Node.js directly (fastest)

Requirements: Node.js 20 or newer. There are no runtime dependencies to
install.

```bash
npm start            # API on http://localhost:3000
PORT=8080 npm start  # custom port
```

The API starts with synthetic seed data in the in-memory store, so it is
ready to explore immediately. Data resets when the process stops.

## Option 2 — Docker

```bash
docker build -t learning-management-system .
docker run --rm -p 3000:3000 \
  -e TOKEN_SECRET="replace-with-a-long-random-value" \
  learning-management-system
curl http://localhost:3000/health
```

The image runs as the non-root `node` user and includes a health check
against `/health`.

## Option 3 — Docker Compose (API + PostgreSQL)

```bash
docker compose up --build
```

This starts the API on port 3000 and PostgreSQL 16 on port 5432. The files
in `db/migrations/` are mounted into the database container's init directory,
so a fresh volume is created with the full schema. Replace every
`replace-me` placeholder in `docker-compose.yml` before any real use.

Note: the demo API still reads and writes its in-memory store. PostgreSQL is
provisioned for the schema and the future repository layer; it is not yet
the API's live data source. This limit is stated plainly rather than hidden.

## Applying the schema manually

```bash
createdb learning_management_system
psql learning_management_system -f db/migrations/001_initial_schema.sql
psql learning_management_system -f db/migrations/002_indexes_and_constraints.sql
psql learning_management_system -f db/seed.sql   # optional synthetic sample data
```

Or, for a fresh database in one step: `psql learning_management_system -f db/schema.sql`.

## Frontend

```bash
cd frontend
npm install
npm run dev     # Vite dev server on http://localhost:5173, proxies /api to :3000
npm run build   # type-checks, then produces frontend/dist
```

The frontend is source-complete but is not built in CI (see
`docs/architecture.md` for why). Serve `frontend/dist` from any static host
and point it at the API origin in a real deployment.

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | API listen port |
| `TOKEN_SECRET` | development-only fallback | HMAC secret for auth tokens — **must** be set to a long random value in production |
| `DATABASE_URL` | empty | PostgreSQL connection string for the future repository layer |

Copy `.env.example` to `.env` for local values. Never commit a real `.env`.

## Production checklist (before real learners)

- Set a long random `TOKEN_SECRET` and serve everything over HTTPS.
- Replace the in-memory store with the PostgreSQL repository layer.
- Add rate limiting and request logging at the edge or in middleware.
- Add email verification and password-reset flows.
- Back up the database and test restores.
- Review privacy obligations for learner data (for example, the Australian
  Privacy Act) before collecting real personal information.
