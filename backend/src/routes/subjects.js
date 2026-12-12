const express = require('express');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET all subjects
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT s.*, d.name AS department_name, d.code AS department_code,
              u.full_name AS teacher_name, t.employee_code
       FROM subjects s
       LEFT JOIN departments d ON s.department_id = d.id
       LEFT JOIN teachers t ON s.teacher_id = t.id
       LEFT JOIN users u ON t.user_id = u.id
       ORDER BY s.code ASC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch subjects.' });
  }
});

// POST create subject (Admin only)
router.post('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const {
      code,
      name,
      department_id,
      teacher_id,
      credit_hours,
      subject_type,
      requires_lab,
      requires_multimedia,
    } = req.body;

    if (!code || !name || !credit_hours) {
      return res.status(400).json({ error: 'Subject code, name, and credit hours are required.' });
    }

    const result = await db.query(
      `INSERT INTO subjects (code, name, department_id, teacher_id, credit_hours, subject_type, requires_lab, requires_multimedia)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        code.trim().toUpperCase(),
        name.trim(),
        department_id || null,
        teacher_id || null,
        credit_hours,
        subject_type || 'Theory',
        Boolean(requires_lab),
        Boolean(requires_multimedia),
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Subject code already exists.' });
    }
    res.status(500).json({ error: 'Failed to create subject.' });
  }
});

// PUT update subject (Admin only)
router.put('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { code, name, department_id, teacher_id, credit_hours, subject_type, requires_lab, requires_multimedia } =
      req.body;
    const result = await db.query(
      `UPDATE subjects
       SET code = COALESCE($1, code),
           name = COALESCE($2, name),
           department_id = COALESCE($3, department_id),
           teacher_id = COALESCE($4, teacher_id),
           credit_hours = COALESCE($5, credit_hours),
           subject_type = COALESCE($6, subject_type),
           requires_lab = COALESCE($7, requires_lab),
           requires_multimedia = COALESCE($8, requires_multimedia)
       WHERE id = $9 RETURNING *`,
      [
        code?.trim().toUpperCase(),
        name?.trim(),
        department_id,
        teacher_id,
        credit_hours,
        subject_type,
        requires_lab,
        requires_multimedia,
        req.params.id,
      ]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Subject not found.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update subject.' });
  }
});

// DELETE subject (Admin only)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const result = await db.query('DELETE FROM subjects WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Subject not found.' });
    }
    res.json({ message: 'Subject deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete subject.' });
  }
});

module.exports = router;
