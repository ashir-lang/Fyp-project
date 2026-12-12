const express = require('express');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET all departments
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, name, code, description, created_at FROM departments ORDER BY name ASC'
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch departments.' });
  }
});

// POST create department (Admin only)
router.post('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { name, code, description } = req.body;
    if (!name || !code) {
      return res.status(400).json({ error: 'Department name and code are required.' });
    }
    const result = await db.query(
      'INSERT INTO departments (name, code, description) VALUES ($1, $2, $3) RETURNING *',
      [name.trim(), code.trim().toUpperCase(), description || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Department name or code already exists.' });
    }
    res.status(500).json({ error: 'Failed to create department.' });
  }
});

// PUT update department (Admin only)
router.put('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { name, code, description } = req.body;
    const result = await db.query(
      `UPDATE departments
       SET name = COALESCE($1, name),
           code = COALESCE($2, code),
           description = COALESCE($3, description)
       WHERE id = $4 RETURNING *`,
      [name?.trim(), code?.trim().toUpperCase(), description, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Department not found.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update department.' });
  }
});

// DELETE department (Admin only)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const result = await db.query('DELETE FROM departments WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Department not found.' });
    }
    res.json({ message: 'Department deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete department.' });
  }
});

module.exports = router;
