const express = require('express');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET all classes with assigned subjects
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [classesRes, csRes] = await Promise.all([
      db.query(
        `SELECT c.*, d.name AS department_name, d.code AS department_code
         FROM classes c
         LEFT JOIN departments d ON c.department_id = d.id
         ORDER BY c.name ASC, c.section ASC`
      ),
      db.query(
        `SELECT cs.class_id, s.id, s.code, s.name, s.credit_hours
         FROM class_subjects cs
         JOIN subjects s ON cs.subject_id = s.id`
      ),
    ]);

    const subjectsByClass = {};
    for (const row of csRes.rows) {
      if (!subjectsByClass[row.class_id]) subjectsByClass[row.class_id] = [];
      subjectsByClass[row.class_id].push({
        id: row.id,
        code: row.code,
        name: row.name,
        credit_hours: row.credit_hours,
      });
    }

    const classes = classesRes.rows.map((c) => ({
      ...c,
      subjects: subjectsByClass[c.id] || [],
    }));

    res.json(classes);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch classes.' });
  }
});

// POST create class & assign subjects (Admin only)
router.post('/', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  const client = await db.pool.connect();
  try {
    const { department_id, name, section, student_strength, semester_number, subject_ids } = req.body;
    if (!name || !section || !student_strength) {
      return res.status(400).json({ error: 'Class name, section, and student strength are required.' });
    }

    await client.query('BEGIN');
    const cRes = await client.query(
      `INSERT INTO classes (department_id, name, section, student_strength, semester_number)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [department_id || null, name.trim(), section.trim().toUpperCase(), student_strength, semester_number || 1]
    );

    const classId = cRes.rows[0].id;
    if (Array.isArray(subject_ids) && subject_ids.length > 0) {
      for (const sid of subject_ids) {
        await client.query(
          'INSERT INTO class_subjects (class_id, subject_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [classId, sid]
        );
      }
    }

    await client.query('COMMIT');
    res.status(201).json(cRes.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Class and section combination already exists.' });
    }
    res.status(500).json({ error: 'Failed to create class.' });
  } finally {
    client.release();
  }
});

// PUT update class & subjects (Admin only)
router.put('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  const client = await db.pool.connect();
  try {
    const { department_id, name, section, student_strength, semester_number, subject_ids } = req.body;
    await client.query('BEGIN');

    const cRes = await client.query(
      `UPDATE classes
       SET department_id = COALESCE($1, department_id),
           name = COALESCE($2, name),
           section = COALESCE($3, section),
           student_strength = COALESCE($4, student_strength),
           semester_number = COALESCE($5, semester_number)
       WHERE id = $6 RETURNING *`,
      [department_id, name?.trim(), section?.trim().toUpperCase(), student_strength, semester_number, req.params.id]
    );

    if (cRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Class not found.' });
    }

    if (Array.isArray(subject_ids)) {
      await client.query('DELETE FROM class_subjects WHERE class_id = $1', [req.params.id]);
      for (const sid of subject_ids) {
        await client.query(
          'INSERT INTO class_subjects (class_id, subject_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [req.params.id, sid]
        );
      }
    }

    await client.query('COMMIT');
    res.json(cRes.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Failed to update class.' });
  } finally {
    client.release();
  }
});

// DELETE class (Admin only)
router.delete('/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const result = await db.query('DELETE FROM classes WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Class not found.' });
    }
    res.json({ message: 'Class deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete class.' });
  }
});

module.exports = router;
