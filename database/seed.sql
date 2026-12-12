-- ============================================================================
-- Sample Seed Data for AI-Based University Timetable System
-- Password for all demo accounts: "Password123!"
-- ============================================================================

-- Admin & Teacher Users (bcrypt hash for 'Password123!')
INSERT INTO users (full_name, email, password_hash, role) VALUES
('Dr. Ayesha Khan (Admin)', 'admin@university.edu', '$2a$10$O4/UvU5wqdQxuar.fxsq7OZKxTF9fOXBIHSVSbElKcV3vOHpbToW2', 'admin'),
('Prof. Ali Raza', 'ali.raza@university.edu', '$2a$10$O4/UvU5wqdQxuar.fxsq7OZKxTF9fOXBIHSVSbElKcV3vOHpbToW2', 'teacher'),
('Dr. Sara Ahmed', 'sara.ahmed@university.edu', '$2a$10$O4/UvU5wqdQxuar.fxsq7OZKxTF9fOXBIHSVSbElKcV3vOHpbToW2', 'teacher'),
('Engr. Usman Tariq', 'usman.tariq@university.edu', '$2a$10$O4/UvU5wqdQxuar.fxsq7OZKxTF9fOXBIHSVSbElKcV3vOHpbToW2', 'teacher')
ON CONFLICT (email) DO NOTHING;

-- Departments
INSERT INTO departments (name, code, description) VALUES
('Computer Science', 'CS', 'Department of Computer Science and Software Engineering'),
('Electrical Engineering', 'EE', 'Department of Electrical and Computer Engineering'),
('Mathematics', 'MATH', 'Department of Pure and Applied Mathematics')
ON CONFLICT (code) DO NOTHING;

-- Teachers
INSERT INTO teachers (user_id, department_id, employee_code, designation, max_workload_hours, phone)
SELECT u.id, d.id, 'EMP-101', 'Professor', 18, '+92-300-1112233'
FROM users u, departments d WHERE u.email = 'ali.raza@university.edu' AND d.code = 'CS'
ON CONFLICT (employee_code) DO NOTHING;

INSERT INTO teachers (user_id, department_id, employee_code, designation, max_workload_hours, phone)
SELECT u.id, d.id, 'EMP-102', 'Associate Professor', 16, '+92-300-2223344'
FROM users u, departments d WHERE u.email = 'sara.ahmed@university.edu' AND d.code = 'CS'
ON CONFLICT (employee_code) DO NOTHING;

INSERT INTO teachers (user_id, department_id, employee_code, designation, max_workload_hours, phone)
SELECT u.id, d.id, 'EMP-103', 'Lecturer', 20, '+92-300-3334455'
FROM users u, departments d WHERE u.email = 'usman.tariq@university.edu' AND d.code = 'MATH'
ON CONFLICT (employee_code) DO NOTHING;

-- Subjects
INSERT INTO subjects (code, name, department_id, teacher_id, credit_hours, subject_type, requires_lab, requires_multimedia)
SELECT 'CS-301', 'Artificial Intelligence', d.id, t.id, 3, 'Theory', FALSE, TRUE
FROM departments d, teachers t WHERE d.code = 'CS' AND t.employee_code = 'EMP-101'
ON CONFLICT (code) DO NOTHING;

INSERT INTO subjects (code, name, department_id, teacher_id, credit_hours, subject_type, requires_lab, requires_multimedia)
SELECT 'CS-302L', 'Database Systems Lab', d.id, t.id, 2, 'Practical', TRUE, TRUE
FROM departments d, teachers t WHERE d.code = 'CS' AND t.employee_code = 'EMP-102'
ON CONFLICT (code) DO NOTHING;

INSERT INTO subjects (code, name, department_id, teacher_id, credit_hours, subject_type, requires_lab, requires_multimedia)
SELECT 'MATH-201', 'Linear Algebra', d.id, t.id, 3, 'Theory', FALSE, FALSE
FROM departments d, teachers t WHERE d.code = 'MATH' AND t.employee_code = 'EMP-103'
ON CONFLICT (code) DO NOTHING;

-- Classes
INSERT INTO classes (department_id, name, section, student_strength, semester_number)
SELECT d.id, 'BSCS-5', 'A', 45, 5 FROM departments d WHERE d.code = 'CS'
ON CONFLICT (name, section) DO NOTHING;

INSERT INTO classes (department_id, name, section, student_strength, semester_number)
SELECT d.id, 'BSCS-5', 'B', 42, 5 FROM departments d WHERE d.code = 'CS'
ON CONFLICT (name, section) DO NOTHING;

-- Assign Subjects to Classes
INSERT INTO class_subjects (class_id, subject_id)
SELECT c.id, s.id FROM classes c, subjects s WHERE c.name = 'BSCS-5' AND c.section = 'A'
ON CONFLICT (class_id, subject_id) DO NOTHING;

INSERT INTO class_subjects (class_id, subject_id)
SELECT c.id, s.id FROM classes c, subjects s WHERE c.name = 'BSCS-5' AND c.section = 'B' AND s.code IN ('CS-301', 'MATH-201')
ON CONFLICT (class_id, subject_id) DO NOTHING;

-- Rooms
INSERT INTO rooms (room_number, building, room_type, capacity, has_multimedia) VALUES
('CR-101', 'Academic Block A', 'Classroom', 60, TRUE),
('CR-102', 'Academic Block A', 'Classroom', 50, FALSE),
('LAB-201', 'CS Block', 'Laboratory', 50, TRUE),
('LT-01', 'Main Auditorium', 'Lecture Theatre', 120, TRUE)
ON CONFLICT (room_number) DO NOTHING;

-- Active Semester
INSERT INTO semesters (name, academic_year, working_days, is_active, start_date, end_date) VALUES
('Fall 2026', '2026-2027', '["Monday","Tuesday","Wednesday","Thursday","Friday"]'::jsonb, TRUE, '2026-09-01', '2027-01-15')
ON CONFLICT (name, academic_year) DO NOTHING;

-- Time Slots for Fall 2026 (Morning 08:00-14:00 & Evening 14:00-19:00, 50-min class + 10-min break)
INSERT INTO time_slots (semester_id, day_of_week, start_time, end_time, is_break, label)
SELECT s.id, d.day_name, t.st::time, t.et::time, t.brk, t.lbl
FROM semesters s,
(VALUES ('Monday'), ('Tuesday'), ('Wednesday'), ('Thursday'), ('Friday')) AS d(day_name),
(VALUES
    ('08:00', '08:50', FALSE, 'Morning 1'),
    ('08:50', '09:00', TRUE,  '10-Min Break'),
    ('09:00', '09:50', FALSE, 'Morning 2'),
    ('09:50', '10:00', TRUE,  '10-Min Break'),
    ('10:00', '10:50', FALSE, 'Morning 3'),
    ('10:50', '11:00', TRUE,  '10-Min Break'),
    ('11:00', '11:50', FALSE, 'Morning 4'),
    ('11:50', '12:00', TRUE,  '10-Min Break'),
    ('12:00', '12:50', FALSE, 'Morning 5'),
    ('12:50', '13:00', TRUE,  '10-Min Break'),
    ('13:00', '13:50', FALSE, 'Morning 6'),
    ('14:00', '14:50', FALSE, 'Evening 1'),
    ('14:50', '15:00', TRUE,  '10-Min Break'),
    ('15:00', '15:50', FALSE, 'Evening 2'),
    ('15:50', '16:00', TRUE,  '10-Min Break'),
    ('16:00', '16:50', FALSE, 'Evening 3'),
    ('16:50', '17:00', TRUE,  '10-Min Break'),
    ('17:00', '17:50', FALSE, 'Evening 4'),
    ('17:50', '18:00', TRUE,  '10-Min Break'),
    ('18:00', '18:50', FALSE, 'Evening 5')
) AS t(st, et, brk, lbl)
WHERE s.name = 'Fall 2026' AND s.academic_year = '2026-2027'
ON CONFLICT (semester_id, day_of_week, start_time, end_time) DO NOTHING;
