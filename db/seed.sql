-- Synthetic demo seed data for PostgreSQL.
-- Every person and course below is fictional sample data.
-- Password hashes are placeholders: replace them by registering real users
-- through the API (which hashes passwords with scrypt) before any real use.
-- Do NOT use these rows as working login credentials.

BEGIN;

INSERT INTO users (id, name, email, password_hash, role) VALUES
    ('11111111-1111-1111-1111-111111111111', 'Demo Administrator (synthetic)', 'admin@example.edu.au', 'scrypt:replace-me:replace-me', 'admin'),
    ('22222222-2222-2222-2222-222222222222', 'Demo Instructor (synthetic)', 'instructor@example.edu.au', 'scrypt:replace-me:replace-me', 'instructor'),
    ('33333333-3333-3333-3333-333333333333', 'Demo Student (synthetic)', 'student@example.edu.au', 'scrypt:replace-me:replace-me', 'student')
ON CONFLICT (email) DO NOTHING;

INSERT INTO courses (id, instructor_id, title, slug, description, category, level, status, estimated_hours, published_at) VALUES
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222',
     'Cybersecurity Foundations', 'cybersecurity-foundations',
     'Core security concepts for Australian workplaces: threats, controls, identity and incident basics.',
     'Cybersecurity', 'beginner', 'published', 6, now()),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222',
     'Networking Essentials', 'networking-essentials',
     'TCP/IP, DNS, routing and troubleshooting skills for entry-level network support roles.',
     'Networking', 'beginner', 'published', 8, now())
ON CONFLICT (slug) DO NOTHING;

INSERT INTO modules (id, course_id, title, position) VALUES
    ('c1111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Security mindset', 1),
    ('c2222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Identity and access', 2)
ON CONFLICT DO NOTHING;

INSERT INTO lessons (course_id, module_id, title, content, duration_minutes, position, is_preview) VALUES
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1111111-1111-1111-1111-111111111111', 'The CIA triad', 'Confidentiality, integrity and availability explained with workplace examples.', 20, 1, TRUE),
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c1111111-1111-1111-1111-111111111111', 'Common threat types', 'Phishing, malware and social engineering, and how staff can spot them.', 25, 2, FALSE),
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c2222222-2222-2222-2222-222222222222', 'Passwords and MFA', 'Strong passphrases, password managers and multi-factor authentication.', 20, 1, FALSE)
ON CONFLICT DO NOTHING;

INSERT INTO enrolments (student_id, course_id, status) VALUES
    ('33333333-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'active')
ON CONFLICT DO NOTHING;

COMMIT;
