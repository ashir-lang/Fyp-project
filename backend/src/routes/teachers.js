const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET all teachers
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT t.*, u.full_name, u.email, u.is_active,
              d.name AS department_name, d.code AS department_code
       FROM teachers t
       LEFT JOIN users u ON t.user_id = u.id
       LEFT JOIN departments d ON t.department_id = d.id
       ORDER BY t.id DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch teachers.' });
  }
});

// POST create teacher + optional login account (Admin only)
router.post('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  const client = await db.pool.connect();
  try {
    const {
      full_name,
      email,
      password,
      department_id,
      employee_code,
      designation,
      max_workload_hours,
      availability,
      phone,
    } = req.body;

    if (!full_name || !email || !employee_code) {
      return res.status(400).json({ error: 'Full name, email, and employee code are required.' });
    }

    await client.query('BEGIN');

    const passwordHash = await bcrypt.hash(password || 'Password123!', 10);
    const userRes = await client.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, 'teacher') RETURNING id, full_name, email, role`,
      [full_name.trim(), email.trim().toLowerCase(), passwordHash]
    );

    const teacherRes = await client.query(
      `INSERT INTO teachers (user_id, department_id, employee_code, designation, max_workload_hours, availability, phone)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [
        userRes.rows[0].id,
        department_id || null,
        employee_code.trim().toUpperCase(),
        designation || 'Lecturer',
        max_workload_hours || 18,
        JSON.stringify(
          availability || {
            Monday: ['08:00-17:00'],
            Tuesday: ['08:00-17:00'],
            Wednesday: ['08:00-17:00'],
            Thursday: ['08:00-17:00'],
            Friday: ['08:00-17:00'],
          }
        ),
        phone || null,
      ]
    );

    await client.query('COMMIT');
    res.status(201).json({ ...teacherRes.rows[0], ...userRes.rows[0], id: teacherRes.rows[0].id });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Email or employee code already exists.' });
    }
    res.status(500).json({ error: 'Failed to create teacher.' });
  } finally {
    client.release();
  }
});

// PUT update teacher (Admin only, or teacher updating own availability)
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { full_name, department_id, designation, max_workload_hours, availability, phone } = req.body;

    if (req.user.role !== 'admin' && req.user.teacherId !== Number(req.params.id)) {
      return res.status(403).json({ error: 'Unauthorized to edit this teacher.' });
    }

    const tRes = await db.query(
      `UPDATE teachers
       SET department_id = COALESCE($1, department_id),
           designation = COALESCE($2, designation),
           max_workload_hours = COALESCE($3, max_workload_hours),
           availability = COALESCE($4, availability),
           phone = COALESCE($5, phone)
       WHERE id = $6 RETURNING *`,
      [
        department_id,
        designation,
        max_workload_hours,
        availability ? JSON.stringify(availability) : null,
        phone,
        req.params.id,
      ]
    );

    if (tRes.rows.length === 0) {
      return res.status(404).json({ error: 'Teacher not found.' });
    }

    if (full_name && tRes.rows[0].user_id) {
      await db.query('UPDATE users SET full_name = $1 WHERE id = $2', [full_name.trim(), tRes.rows[0].user_id]);
    }

    res.json(tRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update teacher.' });
  }
});

// DELETE teacher (Admin only)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const tRes = await db.query('SELECT user_id FROM teachers WHERE id = $1', [req.params.id]);
    if (tRes.rows.length === 0) {
      return res.status(404).json({ error: 'Teacher not found.' });
    }
    const userId = tRes.rows[0].user_id;
    await db.query('DELETE FROM teachers WHERE id = $1', [req.params.id]);
    if (userId) {
      await db.query('DELETE FROM users WHERE id = $1', [userId]);
    }
    res.json({ message: 'Teacher deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete teacher.' });
  }
});

module.exports = router;
