# Testing

## Running the suite

```bash
npm test
# equivalent to:
node --test tests/*.test.js
```

No dependencies need to be installed: the suite uses Node's built-in test
runner (`node:test`) and `node:assert/strict`. It runs on Node.js 20 and 22
in GitHub Actions (`.github/workflows/ci.yml`), which also builds the Docker
image.

## What is covered

| File | Focus |
| --- | --- |
| `tests/auth.test.js` | scrypt hashing, registration rules, login, token expiry/tampering, password change |
| `tests/courses.test.js` | Course creation, slug/level validation, publish rules, search/filter, structure totals, ownership |
| `tests/enrolments-progress.test.js` | Enrol/withdraw/re-enrol, duplicate and draft rejection, progress percentages, next lesson |
| `tests/quizzes-assignments.test.js` | Answer-key hiding, grading and pass marks, attempt limits, late flags, resubmission, grading bounds |
| `tests/certificates-discussion.test.js` | Eligibility reasons, idempotent issuing, verification codes, forum replies/moderation, notifications |
| `tests/analytics-api.test.js` | Admin/course/instructor analytics plus end-to-end API flows through `handleRequest` |
| `tests/validation.test.js` | Email/slug/score/date validation, pagination clamping, RBAC helpers |

Each test builds a fresh synthetic seed store (`tests/helpers.js`), so tests
are independent and order-free. The API tests call the same
`handleRequest` function the HTTP server uses, covering routing,
authentication, authorisation and error shapes without sockets or mocks.

## Design choices worth noting

- **No mocking library.** Services are pure functions over a plain-object
  store, so tests exercise real business rules with real data shapes.
- **Security behaviour is tested, not assumed**: hashed passwords differ per
  salt, tampered/expired tokens are rejected, quiz answer keys never reach
  the student view, and admin self-registration is blocked.
- **Idempotency is tested**: completing a lesson twice counts once, and
  issuing a certificate twice returns the same certificate.

## Not covered (honest limits)

- The React frontend has no automated tests yet; it is type-checked with
  `npm run typecheck` inside `frontend/` once dependencies are installed.
- PostgreSQL schema files are reviewed SQL, not executed against a live
  database in CI.
- Load, accessibility and browser end-to-end testing are future work.
