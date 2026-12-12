const express = require('express');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET all rooms
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM rooms ORDER BY room_number ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch rooms.' });
  }
});

// POST create room (Admin only)
router.post('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { room_number, building, room_type, capacity, has_multimedia, is_available } = req.body;
    if (!room_number || !room_type || !capacity) {
      return res.status(400).json({ error: 'Room number, type, and capacity are required.' });
    }
    const result = await db.query(
      `INSERT INTO rooms (room_number, building, room_type, capacity, has_multimedia, is_available)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [
        room_number.trim().toUpperCase(),
        building || 'Main Block',
        room_type,
        capacity,
        Boolean(has_multimedia),
        is_available !== undefined ? Boolean(is_available) : true,
      ]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Room number already exists.' });
    }
    res.status(500).json({ error: 'Failed to create room.' });
  }
});

// PUT update room (Admin only)
router.put('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { room_number, building, room_type, capacity, has_multimedia, is_available } = req.body;
    const result = await db.query(
      `UPDATE rooms
       SET room_number = COALESCE($1, room_number),
           building = COALESCE($2, building),
           room_type = COALESCE($3, room_type),
           capacity = COALESCE($4, capacity),
           has_multimedia = COALESCE($5, has_multimedia),
           is_available = COALESCE($6, is_available)
       WHERE id = $7 RETURNING *`,
      [room_number?.trim().toUpperCase(), building, room_type, capacity, has_multimedia, is_available, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Room not found.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update room.' });
  }
});

// DELETE room (Admin only)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const result = await db.query('DELETE FROM rooms WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Room not found.' });
    }
    res.json({ message: 'Room deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete room.' });
  }
});

module.exports = router;
