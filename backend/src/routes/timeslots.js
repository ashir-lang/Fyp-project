const express = require('express');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET all time slots (optionally filtered by semester_id)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { semester_id } = req.query;
    let query = `
      SELECT ts.*, s.name AS semester_name, s.academic_year
      FROM time_slots ts
      LEFT JOIN semesters s ON ts.semester_id = s.id
    `;
    const params = [];
    if (semester_id) {
      query += ' WHERE ts.semester_id = $1';
      params.push(semester_id);
    }
    query += ` ORDER BY CASE ts.day_of_week
      WHEN 'Monday' THEN 1
      WHEN 'Tuesday' THEN 2
      WHEN 'Wednesday' THEN 3
      WHEN 'Thursday' THEN 4
      WHEN 'Friday' THEN 5
      WHEN 'Saturday' THEN 6
      ELSE 7 END, ts.start_time ASC`;

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch time slots.' });
  }
});

// POST create time slot (Admin only)
router.post('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { semester_id, day_of_week, start_time, end_time, is_break, label } = req.body;
    if (!semester_id || !day_of_week || !start_time || !end_time) {
      return res.status(400).json({ error: 'Semester, day, start time, and end time are required.' });
    }

    const result = await db.query(
      `INSERT INTO time_slots (semester_id, day_of_week, start_time, end_time, is_break, label)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [semester_id, day_of_week, start_time, end_time, Boolean(is_break), label || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Time slot already exists for this semester and day.' });
    }
    res.status(500).json({ error: 'Failed to create time slot.' });
  }
});

// DELETE time slot (Admin only)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const result = await db.query('DELETE FROM time_slots WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Time slot not found.' });
    }
    res.json({ message: 'Time slot deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete time slot.' });
  }
});

module.exports = router;
