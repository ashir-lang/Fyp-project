const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/login (Admin & Teacher Login)
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const result = await db.query(
      'SELECT id, full_name, email, password_hash, role, is_active FROM users WHERE email = $1',
      [email.trim().toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = result.rows[0];
    if (!user.is_active) {
      return res.status(403).json({ error: 'Account is deactivated. Contact administrator.' });
    }

    if (role && user.role !== role) {
      return res.status(403).json({ error: `This account does not have ${role} privileges.` });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    let teacherProfile = null;
    if (user.role === 'teacher') {
      const tRes = await db.query(
        `SELECT t.*, d.name AS department_name, d.code AS department_code
         FROM teachers t
         LEFT JOIN departments d ON t.department_id = d.id
         WHERE t.user_id = $1`,
        [user.id]
      );
      teacherProfile = tRes.rows[0] || null;
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        full_name: user.full_name,
        teacherId: teacherProfile ? teacherProfile.id : null,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        teacher: teacherProfile,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
});

// GET /api/auth/me
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const uRes = await db.query(
      'SELECT id, full_name, email, role, is_active, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (uRes.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const user = uRes.rows[0];
    if (user.role === 'teacher') {
      const tRes = await db.query(
        `SELECT t.*, d.name AS department_name, d.code AS department_code
         FROM teachers t
         LEFT JOIN departments d ON t.department_id = d.id
         WHERE t.user_id = $1`,
        [user.id]
      );
      user.teacher = tRes.rows[0] || null;
    }
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile.' });
  }
});

// PUT /api/auth/profile
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { full_name, current_password, new_password } = req.body;
    if (full_name) {
      await db.query(
        'UPDATE users SET full_name = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [full_name.trim(), req.user.id]
      );
    }

    if (new_password) {
      if (!current_password) {
        return res.status(400).json({ error: 'Current password is required to set a new password.' });
      }
      const uRes = await db.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
      const valid = await bcrypt.compare(current_password, uRes.rows[0].password_hash);
      if (!valid) {
        return res.status(400).json({ error: 'Current password is incorrect.' });
      }
      const hash = await bcrypt.hash(new_password, 10);
      await db.query('UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [
        hash,
        req.user.id,
      ]);
    }

    res.json({ message: 'Profile updated successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

module.exports = router;
