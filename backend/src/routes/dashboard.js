const express = require('express');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard/overview
router.get('/overview', authenticateToken, async (req, res) => {
  try {
    const [teachers, departments, subjects, rooms, classes, activeSemester, timetableCount] = await Promise.all([
      db.query('SELECT COUNT(*)::int AS count FROM teachers'),
      db.query('SELECT COUNT(*)::int AS count FROM departments'),
      db.query('SELECT COUNT(*)::int AS count FROM subjects'),
      db.query('SELECT COUNT(*)::int AS count FROM rooms'),
      db.query('SELECT COUNT(*)::int AS count FROM classes'),
      db.query('SELECT * FROM semesters WHERE is_active = TRUE ORDER BY id DESC LIMIT 1'),
      db.query('SELECT COUNT(*)::int AS count FROM timetable'),
    ]);

    res.json({
      stats: {
        totalTeachers: teachers.rows[0].count,
        totalDepartments: departments.rows[0].count,
        totalSubjects: subjects.rows[0].count,
        totalClassrooms: rooms.rows[0].count,
        totalClasses: classes.rows[0].count,
        totalScheduledSlots: timetableCount.rows[0].count,
      },
      activeSemester: activeSemester.rows[0] || null,
    });
  } catch (err) {
    console.error('Dashboard overview error:', err);
    res.status(500).json({ error: 'Failed to load dashboard overview.' });
  }
});

// GET /api/dashboard/notifications
router.get('/notifications', authenticateToken, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load notifications.' });
  }
});

module.exports = router;
