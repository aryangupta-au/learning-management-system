# Learning Management System

![Learning Management System banner](assets/banner.svg)

A company-grade learning management system (LMS) for students, instructors
and administrators: course catalogue and authoring, enrolments, lesson
progress tracking, auto-graded quizzes, assignments with instructor grading,
verifiable certificates, discussion forums, notifications and admin
analytics — with role-based access control throughout.

Built by **Aryan Gupta** as a portfolio project for Australian software
developer, IT support, network support and entry-level cybersecurity roles.
All sample data is **synthetic and fictional**; there are no real learners,
clients or statistics anywhere in this repository.

![Learner dashboard mockup](assets/dashboard-mockup.svg)

## Features

| Area | What it does |
| --- | --- |
| Authentication | Registration and login, scrypt password hashing with per-user salts, HMAC-signed expiring tokens, password change, admin self-signup blocked |
| Roles (RBAC) | Student, instructor and admin roles with ownership checks inside the service layer |
| Courses | Draft/published/archived lifecycle, slug generation, search + category + level filters, pagination, publish requires at least one lesson |
| Modules & lessons | Ordered course structure with durations, preview lessons and totals |
| Enrolments | Enrol/withdraw/re-enrol, duplicate and draft-course protection, enrolment notifications |
| Progress tracking | Idempotent lesson completion, percentage progress, next-lesson resume point, cross-course summary |
| Quizzes | Instructor-authored questions, answer key never exposed to students, automatic grading with explanations, pass marks and attempt limits |
| Assignments | Due dates, late flagging, resubmission (clears prior grade), instructor grading with feedback |
| Certificates | Eligibility rules with explicit reasons, idempotent issuing, public verification codes |
| Discussion | Per-course forums with replies and author/instructor/admin moderation |
| Notifications | In-app notifications for enrolments, quiz results, grading and certificates, with unread counts |
| Admin analytics | Platform overview, per-course and per-instructor metrics (enrolments, completion, quiz pass rates) |
| Frontend | React + TypeScript source: dashboard, catalogue, course detail and quiz pages with a typed API client |
| Database | PostgreSQL schema, versioned migrations, constraints, indexes and synthetic seed |
| Delivery | Dockerfile, docker-compose (API + PostgreSQL), OpenAPI 3.0 contract, GitHub Actions CI |

## Architecture

![System architecture](assets/architecture.svg)

```text
React + TypeScript frontend (frontend/src)
        │  REST + Bearer token
        ▼
Routes → Controllers → Services → Store
                              ├─ in-memory demo store (runnable today)
                              └─ PostgreSQL schema in db/ (production model)
```

Business rules live in `src/services/` and are tested directly; controllers
only translate HTTP context; `src/app.js` exposes a transport-independent
request handler shared by the HTTP server and the API tests. Full detail in
[docs/architecture.md](docs/architecture.md).

## Tech stack

- **Backend:** Node.js 20+ (standard library only — zero runtime dependencies)
- **Frontend:** React 18, TypeScript, Vite (`frontend/`)
- **Database:** PostgreSQL 16 schema, migrations and seed (`db/`)
- **API contract:** OpenAPI 3.0 (`openapi.yaml`)
- **Testing:** Node's built-in `node:test` runner
- **DevOps:** Docker, docker-compose, GitHub Actions CI

## Setup and run

### API (no install needed)

```bash
npm start
# Learning Management System API listening on http://localhost:3000
curl http://localhost:3000/health
curl http://localhost:3000/api/courses
```

### Synthetic demo accounts

These fictional accounts exist only in the local in-memory seed store. The
passwords are hashed at start-up; never reuse them anywhere real.

| Role | Email | Demo password (synthetic) |
| --- | --- | --- |
| Admin | `admin@example.edu.au` | `DemoAdmin123` |
| Instructor | `instructor@example.edu.au` | `DemoTeach123` |
| Student | `student@example.edu.au` | `DemoLearn123` |

```bash
# Log in and call an authenticated endpoint
curl -s -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"student@example.edu.au","password":"DemoLearn123"}'
curl -s http://localhost:3000/api/me/enrolments -H 'Authorization: Bearer <token>'
```

### Frontend

```bash
cd frontend
npm install
npm run dev    # http://localhost:5173, proxies /api to the backend on :3000
```

### Docker / Docker Compose

```bash
docker build -t learning-management-system .
docker run --rm -p 3000:3000 -e TOKEN_SECRET="replace-with-a-long-random-value" learning-management-system

docker compose up --build   # API + PostgreSQL with migrations applied
```

See [docs/deployment.md](docs/deployment.md) for environment variables and a
production checklist.

## API summary

Full contract: [`openapi.yaml`](openapi.yaml) · readable summary:
[docs/api.md](docs/api.md)

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Courses:** `GET/POST /api/courses`, `GET/PATCH /api/courses/:id`,
  `POST /api/courses/:id/status`, `GET /api/courses/:id/structure`,
  modules and lessons under `/api/courses/:id/modules`
- **Learning:** `POST /api/courses/:id/enrol`, `POST /api/lessons/:id/complete`,
  `GET /api/me/progress`, `GET /api/me/enrolments`
- **Assessment:** `POST /api/courses/:id/quizzes`, `POST /api/quizzes/:id/submit`,
  `POST /api/assignments/:id/submit`, `POST /api/submissions/:id/grade`
- **Certificates:** `GET /api/me/courses/:id/certificate-eligibility`,
  `POST /api/me/courses/:id/certificate`, `GET /api/certificates/verify/:code`
- **Community:** `GET/POST /api/courses/:id/discussion`, `GET /api/me/notifications`
- **Admin:** `GET /api/admin/analytics/overview`,
  `GET /api/admin/analytics/courses/:id`

Errors always return `{ "error": { "code": "…", "message": "…" } }` with a
matching HTTP status (400 validation, 401 unauthenticated, 403 forbidden,
404 not found, 409 conflict).

## Testing

```bash
npm test
```

The suite (Node's built-in runner, no dependencies to install) covers
authentication and token security, RBAC and ownership, course lifecycle
rules, enrolments, progress maths, quiz grading and attempt limits,
assignment late/resubmission/grading rules, certificate eligibility,
discussion moderation, notifications, analytics and end-to-end API flows.
See [docs/testing.md](docs/testing.md).

## Project structure

```text
├── assets/                 Original SVG banner, architecture diagram, dashboard mockup
├── db/                     PostgreSQL schema, migrations, synthetic seed
├── docs/                   Architecture, API, deployment and testing guides
├── frontend/               React + TypeScript source (pages, components, API client)
├── src/
│   ├── controllers/        HTTP translation layer
│   ├── middleware/         Auth resolution, error shaping
│   ├── routes/             Method + path routing table
│   ├── services/           Business rules (auth, courses, quizzes, …)
│   ├── store/              In-memory store + synthetic seed data
│   └── utils/              Validation, errors, security, RBAC, pagination
├── tests/                  node:test suite
├── openapi.yaml            OpenAPI 3.0 contract
├── Dockerfile
└── docker-compose.yml
```

## Sample data note

Every person, course, quiz result and certificate in the seed data, SQL seed,
mockups and examples is **synthetic and fictional**, created only so the
system can be explored immediately. Demo passwords belong to those fictional
accounts, are hashed at start-up, and must never be reused. There are no
real users, clients, reviews or usage statistics in this project.

## Honest limits

- The runnable API uses an **in-memory store** with synthetic seed data;
  data resets on restart. The PostgreSQL schema, migrations, seed and
  Compose service are provided, but wiring the API to PostgreSQL through a
  repository layer is the next step, not a finished feature.
- The **frontend is complete source** (pages, components, typed client) but
  is **not built in CI**, because CI intentionally installs no dependencies
  for the standard-library API. Run `npm install && npm run dev` in
  `frontend/` to use it.
- Tokens are HMAC-signed with the standard library for the zero-dependency
  demo; production should use a vetted JWT library, HTTPS, rate limiting and
  a long random `TOKEN_SECRET`.
- No email delivery, payments, file uploads or video hosting. Notifications
  are in-app only.

## What I learned

- Designing business rules as pure services over a plain data shape makes
  them fast to test and independent of transport and storage choices.
- Authorisation belongs in the service layer: route-level checks alone are
  easy to bypass when a second transport or caller appears.
- Small integrity rules matter — idempotent progress and certificate
  issuing, one active enrolment per course, and never exposing a quiz answer
  key are the details that make an LMS feel trustworthy.
- Modelling the PostgreSQL schema alongside the demo store (enums, partial
  unique indexes, check constraints) keeps the production path honest.
- Writing the OpenAPI contract and docs as I built each module kept the API
  surface consistent across backend, frontend types and tests.

## Licence

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Aryan Gupta.
