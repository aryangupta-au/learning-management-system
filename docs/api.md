# API reference

The full machine-readable contract is in [`openapi.yaml`](../openapi.yaml)
(OpenAPI 3.0). This page summarises the surface for quick reading.

Base URL (local): `http://localhost:3000`

Authentication: send `Authorization: Bearer <token>` where the token comes
from `POST /api/auth/login`. Errors always use this shape:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "…", "details": ["…"] } }
```

## Auth

| Method | Path | Who | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create a student/instructor account |
| POST | `/api/auth/login` | Public | Log in, receive a token |
| GET | `/api/auth/me` | Any signed-in user | Current profile |
| POST | `/api/auth/change-password` | Any signed-in user | Change password |

## Courses

| Method | Path | Who | Purpose |
| --- | --- | --- | --- |
| GET | `/api/courses` | Public | Published catalogue (search/category/level/pagination) |
| POST | `/api/courses` | Instructor, admin | Create a draft course |
| GET | `/api/courses/:courseId` | Public | One course |
| PATCH | `/api/courses/:courseId` | Owner, admin | Update course details |
| POST | `/api/courses/:courseId/status` | Owner, admin | Draft / publish / archive |
| GET | `/api/courses/:courseId/structure` | Public | Modules + lessons in order |
| POST | `/api/courses/:courseId/modules` | Owner, admin | Add a module |
| POST | `/api/courses/:courseId/modules/:moduleId/lessons` | Owner, admin | Add a lesson |
| GET | `/api/courses/:courseId/students` | Instructor, admin | Enrolled students |

## Learning

| Method | Path | Who | Purpose |
| --- | --- | --- | --- |
| POST | `/api/courses/:courseId/enrol` | Student | Enrol in a published course |
| POST | `/api/courses/:courseId/withdraw` | Student | Withdraw |
| GET | `/api/me/enrolments` | Student | My enrolments |
| POST | `/api/lessons/:lessonId/complete` | Enrolled student | Mark lesson complete |
| GET | `/api/me/courses/:courseId/progress` | Student | Progress + next lesson |
| GET | `/api/me/progress` | Student | Progress across all courses |
| GET | `/api/me/courses/:courseId/certificate-eligibility` | Student | Eligibility with reasons |
| POST | `/api/me/courses/:courseId/certificate` | Student | Issue certificate (idempotent) |
| GET | `/api/me/certificates` | Student | My certificates |
| GET | `/api/certificates/verify/:code` | Public | Verify a certificate code |
| GET/POST | `/api/courses/:courseId/discussion` | Participants | Read / post in the forum |
| DELETE | `/api/discussion/:postId` | Author, instructor, admin | Moderate a post |
| GET | `/api/me/notifications` | Any signed-in user | Notifications + unread count |
| POST | `/api/me/notifications/:id/read` | Owner | Mark one as read |
| POST | `/api/me/notifications/read-all` | Owner | Mark all as read |

## Assessment

| Method | Path | Who | Purpose |
| --- | --- | --- | --- |
| POST | `/api/courses/:courseId/quizzes` | Owner, admin | Create a quiz |
| GET | `/api/quizzes/:quizId` | Signed-in user | Student view (no answer key) |
| POST | `/api/quizzes/:quizId/submit` | Enrolled student | Auto-graded attempt |
| GET | `/api/me/quiz-attempts` | Student | My attempts |
| GET/POST | `/api/courses/:courseId/assignments` | Signed-in / owner | List / create assignments |
| POST | `/api/assignments/:assignmentId/submit` | Enrolled student | Submit or resubmit |
| POST | `/api/submissions/:submissionId/grade` | Owner, admin | Grade with feedback |

## Admin analytics

| Method | Path | Who | Purpose |
| --- | --- | --- | --- |
| GET | `/api/admin/analytics/overview` | Admin | Platform totals, completion and quiz averages |
| GET | `/api/admin/analytics/courses/:courseId` | Owner, admin | Per-course metrics |
| GET | `/api/admin/analytics/instructors/:instructorId` | Instructor (self), admin | Per-instructor metrics |

## Example session (synthetic demo account)

```bash
# Log in as the synthetic demo student
curl -s -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"student@example.edu.au","password":"DemoLearn123"}'

# Use the returned token
curl -s http://localhost:3000/api/me/enrolments \
  -H 'Authorization: Bearer <token>'

# Complete a lesson and see updated progress
curl -s -X POST http://localhost:3000/api/lessons/lesson_cyber_1/complete \
  -H 'Authorization: Bearer <token>'
```

The demo password above belongs to a fictional seed account that only exists
in the local in-memory store. Never reuse it anywhere real.
