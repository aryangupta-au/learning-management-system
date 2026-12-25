-- Learning Management System — PostgreSQL schema
-- Production data model. The runnable demo API uses an in-memory store with
-- the same shape (src/store/inMemoryStore.js); this schema is the target
-- for a PostgreSQL repository layer. Apply migrations in db/migrations/
-- for a versioned setup, or run this file for a fresh database.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE user_role AS ENUM ('student', 'instructor', 'admin');
CREATE TYPE course_level AS ENUM ('beginner', 'intermediate', 'advanced', 'all-levels');
CREATE TYPE course_status AS ENUM ('draft', 'published', 'archived');
CREATE TYPE enrolment_status AS ENUM ('active', 'withdrawn', 'completed');
CREATE TYPE submission_status AS ENUM ('submitted', 'resubmitted', 'graded');

CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name          TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 120),
    email         TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
    password_hash TEXT NOT NULL,
    role          user_role NOT NULL DEFAULT 'student',
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE courses (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    instructor_id   UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    title           TEXT NOT NULL CHECK (char_length(title) BETWEEN 3 AND 160),
    slug            TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    description     TEXT NOT NULL CHECK (char_length(description) BETWEEN 10 AND 2000),
    category        TEXT NOT NULL,
    level           course_level NOT NULL DEFAULT 'all-levels',
    status          course_status NOT NULL DEFAULT 'draft',
    estimated_hours NUMERIC(5, 1) NOT NULL DEFAULT 0 CHECK (estimated_hours >= 0),
    published_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE modules (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id  UUID NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    title      TEXT NOT NULL,
    position   INTEGER NOT NULL CHECK (position > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (course_id, position)
);

CREATE TABLE lessons (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id        UUID NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    module_id        UUID NOT NULL REFERENCES modules (id) ON DELETE CASCADE,
    title            TEXT NOT NULL,
    content          TEXT NOT NULL DEFAULT '',
    duration_minutes INTEGER NOT NULL DEFAULT 0 CHECK (duration_minutes >= 0),
    position         INTEGER NOT NULL CHECK (position > 0),
    is_preview       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (module_id, position)
);

CREATE TABLE enrolments (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id   UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    course_id    UUID NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    status       enrolment_status NOT NULL DEFAULT 'active',
    enrolled_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ,
    withdrawn_at TIMESTAMPTZ
);
-- A student may re-enrol after withdrawing, but never hold two active rows.
CREATE UNIQUE INDEX enrolments_one_active_per_student_course
    ON enrolments (student_id, course_id) WHERE status = 'active';

CREATE TABLE lesson_progress (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id   UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    course_id    UUID NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    lesson_id    UUID NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (student_id, lesson_id)
);

CREATE TABLE quizzes (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id         UUID NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    title             TEXT NOT NULL,
    pass_mark_percent INTEGER NOT NULL DEFAULT 60 CHECK (pass_mark_percent BETWEEN 0 AND 100),
    max_attempts      INTEGER NOT NULL DEFAULT 3 CHECK (max_attempts >= 1),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE quiz_questions (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id       UUID NOT NULL REFERENCES quizzes (id) ON DELETE CASCADE,
    prompt        TEXT NOT NULL,
    options       JSONB NOT NULL CHECK (jsonb_typeof(options) = 'array'),
    correct_index INTEGER NOT NULL CHECK (correct_index >= 0),
    points        INTEGER NOT NULL DEFAULT 1 CHECK (points >= 1),
    explanation   TEXT NOT NULL DEFAULT '',
    position      INTEGER NOT NULL CHECK (position > 0),
    UNIQUE (quiz_id, position)
);

CREATE TABLE quiz_attempts (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id     UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    quiz_id        UUID NOT NULL REFERENCES quizzes (id) ON DELETE CASCADE,
    course_id      UUID NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    attempt_number INTEGER NOT NULL CHECK (attempt_number >= 1),
    score          INTEGER NOT NULL CHECK (score >= 0),
    max_score      INTEGER NOT NULL CHECK (max_score > 0),
    percent        INTEGER NOT NULL CHECK (percent BETWEEN 0 AND 100),
    passed         BOOLEAN NOT NULL,
    breakdown      JSONB NOT NULL DEFAULT '[]'::jsonb,
    submitted_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (student_id, quiz_id, attempt_number)
);

CREATE TABLE assignments (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id    UUID NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    title        TEXT NOT NULL,
    instructions TEXT NOT NULL,
    due_at       TIMESTAMPTZ NOT NULL,
    max_score    INTEGER NOT NULL DEFAULT 100 CHECK (max_score >= 1),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE assignment_submissions (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id UUID NOT NULL REFERENCES assignments (id) ON DELETE CASCADE,
    course_id     UUID NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    student_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    content       TEXT NOT NULL,
    submitted_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    is_late       BOOLEAN NOT NULL DEFAULT FALSE,
    status        submission_status NOT NULL DEFAULT 'submitted',
    score         INTEGER CHECK (score >= 0),
    feedback      TEXT,
    graded_at     TIMESTAMPTZ,
    graded_by     UUID REFERENCES users (id) ON DELETE SET NULL,
    UNIQUE (assignment_id, student_id)
);

CREATE TABLE certificates (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id        UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    course_id         UUID NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    verification_code TEXT NOT NULL UNIQUE,
    issued_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (student_id, course_id)
);

CREATE TABLE discussion_posts (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id  UUID NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    author_id  UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    parent_id  UUID REFERENCES discussion_posts (id) ON DELETE CASCADE,
    title      TEXT NOT NULL,
    body       TEXT NOT NULL,
    is_pinned  BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE notifications (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    type       TEXT NOT NULL,
    title      TEXT NOT NULL,
    message    TEXT NOT NULL,
    read_at    TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_courses_status_category ON courses (status, category);
CREATE INDEX idx_courses_instructor ON courses (instructor_id);
CREATE INDEX idx_lessons_course ON lessons (course_id);
CREATE INDEX idx_enrolments_student ON enrolments (student_id, status);
CREATE INDEX idx_enrolments_course ON enrolments (course_id, status);
CREATE INDEX idx_progress_student_course ON lesson_progress (student_id, course_id);
CREATE INDEX idx_attempts_student_quiz ON quiz_attempts (student_id, quiz_id);
CREATE INDEX idx_submissions_assignment ON assignment_submissions (assignment_id);
CREATE INDEX idx_discussion_course ON discussion_posts (course_id, parent_id);
CREATE INDEX idx_notifications_user_unread ON notifications (user_id) WHERE read_at IS NULL;
