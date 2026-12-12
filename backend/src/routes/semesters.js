const express = require('express');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET all semesters
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM semesters ORDER BY is_active DESC, id DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch semesters.' });
  }
});

// POST create semester (Admin only)
router.post('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { name, academic_year, working_days, is_active, start_date, end_date } = req.body;
    if (!name || !academic_year) {
      return res.status(400).json({ error: 'Semester name and academic year are required.' });
    }

    if (is_active) {
      await db.query('UPDATE semesters SET is_active = FALSE');
    }

    const result = await db.query(
      `INSERT INTO semesters (name, academic_year, working_days, is_active, start_date, end_date)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [
        name.trim(),
        academic_year.trim(),
        JSON.stringify(working_days || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']),
        is_active !== undefined ? Boolean(is_active) : true,
        start_date || null,
        end_date || null,
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Semester and academic year already exist.' });
    }
    res.status(500).json({ error: 'Failed to create semester.' });
  }
});

// DELETE semester (Admin only)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const result = await db.query('DELETE FROM semesters WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Semester not found.' });
    }
    res.json({ message: 'Semester deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete semester.' });
  }
});

module.exports = router;
