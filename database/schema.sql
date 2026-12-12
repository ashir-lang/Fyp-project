-- ============================================================================
-- AI-Based University Timetable & Smart Slot Exchange System
-- Module 10: PostgreSQL Database Design (11 Core Tables + Junction)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users Table (Authentication & RBAC)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'teacher')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Departments Table
CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) UNIQUE NOT NULL,
    code VARCHAR(20) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Teachers Table
CREATE TABLE IF NOT EXISTS teachers (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
    employee_code VARCHAR(30) UNIQUE NOT NULL,
    designation VARCHAR(80) DEFAULT 'Lecturer',
    max_workload_hours INTEGER NOT NULL DEFAULT 18 CHECK (max_workload_hours > 0 AND max_workload_hours <= 40),
    availability JSONB NOT NULL DEFAULT '{"Monday":["08:00-17:00"],"Tuesday":["08:00-17:00"],"Wednesday":["08:00-17:00"],"Thursday":["08:00-17:00"],"Friday":["08:00-17:00"]}'::jsonb,
    phone VARCHAR(30),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Subjects Table
CREATE TABLE IF NOT EXISTS subjects (
    id SERIAL PRIMARY KEY,
    code VARCHAR(30) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
    teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
    credit_hours INTEGER NOT NULL CHECK (credit_hours > 0 AND credit_hours <= 6),
    subject_type VARCHAR(20) NOT NULL CHECK (subject_type IN ('Theory', 'Practical')),
    requires_lab BOOLEAN NOT NULL DEFAULT FALSE,
    requires_multimedia BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Classes Table (Class & Section)
CREATE TABLE IF NOT EXISTS classes (
    id SERIAL PRIMARY KEY,
    department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
    name VARCHAR(100) NOT NULL,
    section VARCHAR(20) NOT NULL,
    student_strength INTEGER NOT NULL CHECK (student_strength > 0),
    semester_number INTEGER DEFAULT 1 CHECK (semester_number >= 1 AND semester_number <= 12),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (name, section)
);

-- Class <-> Subject Assignment (Many-to-Many)
CREATE TABLE IF NOT EXISTS class_subjects (
    id SERIAL PRIMARY KEY,
    class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    UNIQUE (class_id, subject_id)
);

-- 6. Rooms Table
CREATE TABLE IF NOT EXISTS rooms (
    id SERIAL PRIMARY KEY,
    room_number VARCHAR(40) UNIQUE NOT NULL,
    building VARCHAR(80) DEFAULT 'Main Block',
    room_type VARCHAR(30) NOT NULL CHECK (room_type IN ('Classroom', 'Laboratory', 'Lecture Theatre')),
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    has_multimedia BOOLEAN NOT NULL DEFAULT FALSE,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Semesters Table
CREATE TABLE IF NOT EXISTS semesters (
    id SERIAL PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    academic_year VARCHAR(20) NOT NULL,
    working_days JSONB NOT NULL DEFAULT '["Monday","Tuesday","Wednesday","Thursday","Friday"]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    start_date DATE,
    end_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (name, academic_year)
);

-- 8. Time Slots Table
CREATE TABLE IF NOT EXISTS time_slots (
    id SERIAL PRIMARY KEY,
    semester_id INTEGER REFERENCES semesters(id) ON DELETE CASCADE,
    day_of_week VARCHAR(15) NOT NULL CHECK (day_of_week IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday')),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_break BOOLEAN NOT NULL DEFAULT FALSE,
    label VARCHAR(60),
    CHECK (end_time > start_time),
    UNIQUE (semester_id, day_of_week, start_time, end_time)
);

-- 9. Timetable Table
CREATE TABLE IF NOT EXISTS timetable (
    id SERIAL PRIMARY KEY,
    semester_id INTEGER NOT NULL REFERENCES semesters(id) ON DELETE CASCADE,
    class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    time_slot_id INTEGER NOT NULL REFERENCES time_slots(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    -- Prevent teacher, room, or class double-booking in the same semester & time slot
    UNIQUE (semester_id, time_slot_id, teacher_id),
    UNIQUE (semester_id, time_slot_id, room_id),
    UNIQUE (semester_id, time_slot_id, class_id)
);

-- 10. Slot Exchange Requests Table
CREATE TABLE IF NOT EXISTS slot_exchange_requests (
    id SERIAL PRIMARY KEY,
    requester_teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    target_teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    requester_timetable_id INTEGER NOT NULL REFERENCES timetable(id) ON DELETE CASCADE,
    target_timetable_id INTEGER REFERENCES timetable(id) ON DELETE SET NULL,
    class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    reason TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMP WITH TIME ZONE,
    CHECK (requester_teacher_id <> target_teacher_id)
);

-- 11. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(30) DEFAULT 'info',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_timetable_semester ON timetable(semester_id);
CREATE INDEX IF NOT EXISTS idx_timetable_teacher ON timetable(teacher_id);
CREATE INDEX IF NOT EXISTS idx_timetable_class ON timetable(class_id);
CREATE INDEX IF NOT EXISTS idx_exchange_requester ON slot_exchange_requests(requester_teacher_id);
CREATE INDEX IF NOT EXISTS idx_exchange_target ON slot_exchange_requests(target_teacher_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
