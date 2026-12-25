# Architecture

![Architecture diagram](../assets/architecture.svg)

## Overview

The Learning Management System is a layered, multi-role e-learning platform.
It is deliberately built so the business rules can be read, tested and
reused independently of HTTP transport and of the storage engine.

```text
React + TypeScript frontend (frontend/src)
        │  REST + Bearer token
        ▼
Routes (src/routes) ── Auth middleware (src/middleware) ── RBAC (src/utils/rbac.js)
        ▼
Controllers (src/controllers)   HTTP concerns only
        ▼
Services (src/services)         All business rules, fully unit-tested
        ▼
Store (src/store)               In-memory demo store today,
                                PostgreSQL schema in db/ for production
```

## Layers

| Layer | Responsibility | Key files |
| --- | --- | --- |
| Routes | Map method + path patterns to controllers | `src/routes/router.js` |
| Middleware | Resolve the Bearer token to a user; shape error responses | `src/middleware/` |
| Controllers | Translate request context to service calls and status codes | `src/controllers/` |
| Services | Enrolment rules, grading, eligibility, analytics, notifications | `src/services/` |
| Store | Plain-object data shape shared by services and tests | `src/store/inMemoryStore.js` |
| Utilities | Validation, typed errors, security, RBAC, pagination | `src/utils/` |

`src/app.js` exposes a transport-independent `handleRequest` function. The
HTTP server (`src/server.js`) and the API tests both call it, so routing,
authentication and error behaviour are verified without opening a socket.

## Roles and authorisation (RBAC)

Three roles exist: `student`, `instructor` and `admin`.

- Students enrol in published courses, record lesson progress, attempt
  quizzes, submit assignments, join discussions and claim certificates.
- Instructors additionally create and manage **their own** courses, modules,
  lessons, quizzes and assignments, and grade submissions for those courses.
- Administrators can manage any course and read platform-wide analytics.
- Public self-registration can never create an administrator account.
- Ownership checks (`requireOwnerOrAdmin`) run inside services, not just in
  routes, so a future transport cannot bypass them.

## Security decisions

- Passwords are hashed with **scrypt** (`node:crypto`) with a per-user salt
  and compared with `timingSafeEqual`. Plain-text passwords are never stored
  or returned.
- Tokens are compact HMAC-SHA256 signed tokens with an expiry. The demo
  implements this with the standard library so the API has zero runtime
  dependencies; a production deployment would normally use a vetted JWT
  library and a long random `TOKEN_SECRET`.
- Login returns the same error for an unknown email and a wrong password to
  avoid account probing.
- The student view of a quiz never includes correct answers or explanations.
- Internal errors return a generic message; details are not leaked.

## Key business rules

- A course must contain at least one lesson before it can be published.
- Only published courses accept enrolments; a student cannot hold two active
  enrolments in the same course, but may re-enrol after withdrawing.
- Lesson progress is idempotent — completing a lesson twice counts once.
- Quizzes enforce a pass mark and a maximum number of attempts, and return a
  per-question breakdown with explanations after grading.
- Assignment resubmission clears the previous grade; late submissions are
  flagged against the due date.
- **Certificate eligibility** requires an active enrolment, 100% lesson
  progress and a passing attempt on every quiz in the course. The API
  explains exactly which condition is missing. Issuing is idempotent and each
  certificate carries a public verification code.
- Enrolments, quiz results, graded assignments and certificates generate
  in-app notifications.

## Data model

`db/schema.sql` defines the PostgreSQL model (users, courses, modules,
lessons, enrolments, lesson progress, quizzes, questions, attempts,
assignments, submissions, certificates, discussion posts, notifications)
with enums, check constraints, foreign keys and indexes. Versioned changes
live in `db/migrations/`. A partial unique index guarantees one active
enrolment per student per course at the database level as well as in the
service layer.

## Honest limits

- The runnable API uses the in-memory store with synthetic seed data; data
  resets on restart. The PostgreSQL schema, migrations, seed and Compose
  service are provided, but the repository layer that talks to PostgreSQL is
  the next step, not a finished feature.
- The React/TypeScript frontend is complete source (pages, components, typed
  API client) but is not built in CI, because CI intentionally installs no
  dependencies for the standard-library API.
- There is no email delivery, payment processing, file upload or video
  hosting. Notifications are in-app only.
