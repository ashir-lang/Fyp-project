const express = require('express');
const axios = require('axios');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET timetable (optionally filtered by semester_id, class_id, teacher_id)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { semester_id, class_id, teacher_id } = req.query;
    const conditions = [];
    const params = [];

    if (semester_id) {
      params.push(semester_id);
      conditions.push(`tt.semester_id = $${params.length}`);
    }
    if (class_id) {
      params.push(class_id);
      conditions.push(`tt.class_id = $${params.length}`);
    }
    if (teacher_id) {
      params.push(teacher_id);
      conditions.push(`tt.teacher_id = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await db.query(
      `SELECT tt.*,
              c.name AS class_name, c.section AS class_section, c.student_strength,
              s.code AS subject_code, s.name AS subject_name, s.credit_hours, s.subject_type, s.requires_lab, s.requires_multimedia,
              u.full_name AS teacher_name, t.employee_code,
              r.room_number, r.building, r.room_type, r.capacity AS room_capacity, r.has_multimedia,
              ts.day_of_week, ts.start_time, ts.end_time, ts.label AS slot_label,
              sem.name AS semester_name, sem.academic_year
       FROM timetable tt
       JOIN classes c ON tt.class_id = c.id
       JOIN subjects s ON tt.subject_id = s.id
       JOIN teachers t ON tt.teacher_id = t.id
       JOIN users u ON t.user_id = u.id
       JOIN rooms r ON tt.room_id = r.id
       JOIN time_slots ts ON tt.time_slot_id = ts.id
       JOIN semesters sem ON tt.semester_id = sem.id
       ${whereClause}
       ORDER BY CASE ts.day_of_week
         WHEN 'Monday' THEN 1
         WHEN 'Tuesday' THEN 2
         WHEN 'Wednesday' THEN 3
         WHEN 'Thursday' THEN 4
         WHEN 'Friday' THEN 5
         WHEN 'Saturday' THEN 6
         ELSE 7 END, ts.start_time ASC`,
      params
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Fetch timetable error:', err);
    res.status(500).json({ error: 'Failed to fetch timetable.' });
  }
});

// POST /api/timetable/generate (Admin only) - Calls Python FastAPI OR-Tools Service
router.post('/generate', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  const client = await db.pool.connect();
  try {
    const { semester_id } = req.body;
    if (!semester_id) {
      return res.status(400).json({ error: 'semester_id is required to generate timetable.' });
    }

    // Gather all required data from PostgreSQL
    const [teachersRes, subjectsRes, classesRes, classSubjectsRes, roomsRes, slotsRes] = await Promise.all([
      db.query(
        `SELECT t.id, u.full_name, t.max_workload_hours, t.availability
         FROM teachers t JOIN users u ON t.user_id = u.id`
      ),
      db.query('SELECT * FROM subjects'),
      db.query('SELECT * FROM classes'),
      db.query('SELECT * FROM class_subjects'),
      db.query('SELECT * FROM rooms WHERE is_available = TRUE'),
      db.query('SELECT * FROM time_slots WHERE semester_id = $1 AND is_break = FALSE', [semester_id]),
    ]);

    if (slotsRes.rows.length === 0) {
      return res.status(400).json({ error: 'No non-break time slots found for the selected semester.' });
    }
    if (roomsRes.rows.length === 0) {
      return res.status(400).json({ error: 'No available rooms found.' });
    }
    if (classSubjectsRes.rows.length === 0) {
      return res.status(400).json({ error: 'No subjects assigned to classes. Assign subjects to classes first.' });
    }

    const payload = {
      semester_id: Number(semester_id),
      teachers: teachersRes.rows,
      subjects: subjectsRes.rows,
      classes: classesRes.rows,
      class_subjects: classSubjectsRes.rows,
      rooms: roomsRes.rows,
      time_slots: slotsRes.rows,
    };

    const aiUrl = `${process.env.AI_SERVICE_URL || 'http://localhost:8000'}/generate-timetable`;
    const aiResponse = await axios.post(aiUrl, payload, { timeout: 30000 });

    const { status, schedule, message } = aiResponse.data;
    if (status !== 'success' || !Array.isArray(schedule)) {
      return res.status(422).json({ error: message || 'AI solver could not find a feasible timetable.' });
    }

    // Save generated timetable to PostgreSQL in a transaction
    await client.query('BEGIN');
    await client.query('DELETE FROM timetable WHERE semester_id = $1', [semester_id]);

    for (const entry of schedule) {
      await client.query(
        `INSERT INTO timetable (semester_id, class_id, subject_id, teacher_id, room_id, time_slot_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [semester_id, entry.class_id, entry.subject_id, entry.teacher_id, entry.room_id, entry.time_slot_id]
      );
    }
    await client.query('COMMIT');

    res.json({
      message: `Timetable generated and saved successfully (${schedule.length} slots scheduled).`,
      scheduledCount: schedule.length,
      schedule,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('AI Timetable generation error:', err.response?.data || err.message);
    if (err.code === 'ECONNREFUSED') {
      return res.status(503).json({
        error: 'Python AI Service is not running. Start the FastAPI service on port 8000.',
      });
    }
    res.status(500).json({
      error: err.response?.data?.detail || 'Failed to generate timetable.',
    });
  } finally {
    client.release();
  }
});

module.exports = router;
