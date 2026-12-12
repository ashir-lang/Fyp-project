const express = require('express');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET exchange requests (for logged-in teacher: sent & received, or all for admin)
router.get('/', authenticateToken, async (req, res) => {
  try {
    let whereClause = '';
    const params = [];

    if (req.user.role === 'teacher') {
      if (!req.user.teacherId) {
        return res.status(400).json({ error: 'Teacher profile not linked.' });
      }
      params.push(req.user.teacherId);
      whereClause = 'WHERE ser.requester_teacher_id = $1 OR ser.target_teacher_id = $1';
    }

    const result = await db.query(
      `SELECT ser.*,
              req_u.full_name AS requester_name,
              tgt_u.full_name AS target_name,
              c.name AS class_name, c.section AS class_section,
              req_s.code AS requester_subject_code, req_s.name AS requester_subject_name,
              req_ts.day_of_week AS requester_day, req_ts.start_time AS requester_start_time, req_ts.end_time AS requester_end_time,
              req_r.room_number AS requester_room
       FROM slot_exchange_requests ser
       JOIN teachers req_t ON ser.requester_teacher_id = req_t.id
       JOIN users req_u ON req_t.user_id = req_u.id
       JOIN teachers tgt_t ON ser.target_teacher_id = tgt_t.id
       JOIN users tgt_u ON tgt_t.user_id = tgt_u.id
       JOIN classes c ON ser.class_id = c.id
       JOIN timetable req_tt ON ser.requester_timetable_id = req_tt.id
       JOIN subjects req_s ON req_tt.subject_id = req_s.id
       JOIN time_slots req_ts ON req_tt.time_slot_id = req_ts.id
       JOIN rooms req_r ON req_tt.room_id = req_r.id
       ${whereClause}
       ORDER BY ser.created_at DESC`,
      params
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Fetch exchanges error:', err);
    res.status(500).json({ error: 'Failed to fetch slot exchange requests.' });
  }
});

// POST create slot exchange request (Teacher only)
router.post('/', authenticateToken, authorizeRoles('teacher'), async (req, res) => {
  try {
    const requesterTeacherId = req.user.teacherId;
    const { target_teacher_id, requester_timetable_id, target_timetable_id, class_id, reason } = req.body;

    if (!target_teacher_id || !requester_timetable_id || !class_id) {
      return res.status(400).json({ error: 'Target teacher, your timetable slot, and class are required.' });
    }

    if (Number(target_teacher_id) === requesterTeacherId) {
      return res.status(400).json({ error: 'You cannot request a slot exchange with yourself.' });
    }

    // Rule 8: Maximum Two Successful Exchanges Rule
    const countRes = await db.query(
      `SELECT COUNT(*)::int AS accepted_count
       FROM slot_exchange_requests
       WHERE (requester_teacher_id = $1 OR target_teacher_id = $1)
         AND status = 'accepted'`,
      [requesterTeacherId]
    );

    if (countRes.rows[0].accepted_count >= 2) {
      return res.status(400).json({
        error: 'Exchange limit reached: You have already completed the maximum of 2 successful slot exchanges.',
      });
    }

    // Basic Conflict Validation: check if target teacher is already busy in requester's time slot
    const reqSlotRes = await db.query('SELECT semester_id, time_slot_id FROM timetable WHERE id = $1', [
      requester_timetable_id,
    ]);
    if (reqSlotRes.rows.length === 0) {
      return res.status(404).json({ error: 'Selected timetable slot not found.' });
    }

    const { semester_id, time_slot_id } = reqSlotRes.rows[0];
    const conflictRes = await db.query(
      `SELECT id FROM timetable
       WHERE semester_id = $1 AND time_slot_id = $2 AND teacher_id = $3`,
      [semester_id, time_slot_id, target_teacher_id]
    );

    if (conflictRes.rows.length > 0 && !target_timetable_id) {
      return res.status(409).json({
        error: 'Basic Conflict Validation Failed: Target teacher already has another class in this time slot.',
      });
    }

    const insertRes = await db.query(
      `INSERT INTO slot_exchange_requests
       (requester_teacher_id, target_teacher_id, requester_timetable_id, target_timetable_id, class_id, reason)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [requesterTeacherId, target_teacher_id, requester_timetable_id, target_timetable_id || null, class_id, reason || null]
    );

    // Notify target teacher
    const tgtUserRes = await db.query('SELECT user_id FROM teachers WHERE id = $1', [target_teacher_id]);
    if (tgtUserRes.rows[0]?.user_id) {
      await db.query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, $2, $3, 'exchange_request')`,
        [
          tgtUserRes.rows[0].user_id,
          'New Slot Exchange Request',
          `${req.user.full_name} has requested a slot exchange with you.`,
        ]
      );
    }

    res.status(201).json(insertRes.rows[0]);
  } catch (err) {
    console.error('Create exchange error:', err);
    res.status(500).json({ error: 'Failed to create slot exchange request.' });
  }
});

// PUT /api/exchanges/:id/respond (Accept or Decline by target teacher)
router.put('/:id/respond', authenticateToken, authorizeRoles('teacher'), async (req, res) => {
  try {
    const { status } = req.body;
    if (!['accepted', 'declined'].includes(status)) {
      return res.status(400).json({ error: 'Status must be accepted or declined.' });
    }

    const reqRes = await db.query('SELECT * FROM slot_exchange_requests WHERE id = $1', [req.params.id]);
    if (reqRes.rows.length === 0) {
      return res.status(404).json({ error: 'Exchange request not found.' });
    }

    const exchange = reqRes.rows[0];
    if (exchange.target_teacher_id !== req.user.teacherId) {
      return res.status(403).json({ error: 'Only the target teacher can respond to this request.' });
    }

    if (exchange.status !== 'pending') {
      return res.status(400).json({ error: `Request has already been ${exchange.status}.` });
    }

    if (status === 'accepted') {
      // Check max 2 successful exchanges rule for target teacher as well
      const countRes = await db.query(
        `SELECT COUNT(*)::int AS accepted_count
         FROM slot_exchange_requests
         WHERE (requester_teacher_id = $1 OR target_teacher_id = $1)
           AND status = 'accepted'`,
        [req.user.teacherId]
      );
      if (countRes.rows[0].accepted_count >= 2) {
        return res.status(400).json({
          error: 'You have already reached the maximum of 2 successful exchanges.',
        });
      }
    }

    const updateRes = await db.query(
      `UPDATE slot_exchange_requests
       SET status = $1, responded_at = CURRENT_TIMESTAMP
       WHERE id = $2 RETURNING *`,
      [status, req.params.id]
    );

    res.json(updateRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to respond to exchange request.' });
  }
});

module.exports = router;
