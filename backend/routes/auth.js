const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');
const { generateToken } = require('../middleware/auth');

const router = express.Router();

// Helper to check if a column exists on a table
async function hasColumn(tableName, columnName) {
  const col = await pool.query(
    `SELECT 1 FROM information_schema.columns WHERE table_name = $1 AND column_name = $2 LIMIT 1`,
    [tableName, columnName]
  );
  return col.rowCount > 0;
}

// Register teacher
router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('name').trim().isLength({ min: 2 }),
  body('school').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email, password, name, school } = req.body;

    // Check if teacher already exists
    const existingTeacher = await pool.query(
      'SELECT id FROM teachers WHERE email = $1',
      [email]
    );

    if (existingTeacher.rows.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'Teacher with this email already exists'
      });
    }

    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Insert using password column; include school only if column exists
    const schoolColumnExists = await hasColumn('teachers', 'school');
    let result;
    if (schoolColumnExists) {
      result = await pool.query(
        'INSERT INTO teachers (email, password, name, school) VALUES ($1, $2, $3, $4) RETURNING id, email, name, created_at',
        [email, passwordHash, name, school || null]
      );
    } else {
      result = await pool.query(
        'INSERT INTO teachers (email, password, name) VALUES ($1, $2, $3) RETURNING id, email, name, created_at',
        [email, passwordHash, name]
      );
    }

    const teacher = result.rows[0];
    const token = generateToken(teacher.id);
    const decoded = jwt.decode(token);
    const expiresAt = decoded && decoded.exp ? decoded.exp * 1000 : null;

    res.status(201).json({
      success: true,
      data: {
        teacher: {
          id: teacher.id,
          email: teacher.email,
          name: teacher.name
        },
        token,
        expiresAt
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Login teacher
router.post('/login', [
  body('email').optional().isEmail().normalizeEmail(),
  body('phone').optional(),
  body('password').notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email, password, phone } = req.body;

    let teacher = null;
    // Priority: email
    if (email) {
      const byEmail = await pool.query(
        'SELECT id, email, password, name FROM teachers WHERE email = $1 LIMIT 1',
        [email]
      );
      if (byEmail.rows.length > 0) {
        teacher = byEmail.rows[0];
      }
    }

    // Fallback: phone (if column exists)
    if (!teacher && phone) {
      const phoneColumnExists = await hasColumn('teachers', 'phone');
      if (phoneColumnExists) {
        const byPhone = await pool.query(
          'SELECT id, email, password, name FROM teachers WHERE phone = $1 LIMIT 1',
          [phone]
        );
        if (byPhone.rows.length > 0) {
          teacher = byPhone.rows[0];
        }
      }
    }

    if (!teacher) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      });
    }

    // Verify password using bcrypt
    const isValidPassword = await bcrypt.compare(password, teacher.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      });
    }

    // Create JWT with configured secret and expiry
    const token = jwt.sign(
      { teacherId: teacher.id, email: teacher.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    return res.json({ success: true, token });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Get current teacher profile
router.get('/profile', async (req, res) => {
  try {
    // This route should be protected by authenticateToken middleware
    res.json({
      success: true,
      data: {
        teacher: req.teacher
      }
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

module.exports = router;



