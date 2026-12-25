-- Migration 002: indexes and enrolment integrity
-- Adds lookup indexes for the hot query paths (catalogue, my enrolments,
-- progress, attempts, unread notifications) and guarantees a student can
-- never hold two active enrolments in the same course.

BEGIN;

CREATE UNIQUE INDEX enrolments_one_active_per_student_course
    ON enrolments (student_id, course_id) WHERE status = 'active';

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

COMMIT;
