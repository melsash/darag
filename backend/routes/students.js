const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');

const router = express.Router();

// Helper to check if a column exists on a table
async function hasColumn(tableName, columnName) {
  const col = await pool.query(
    `SELECT 1 FROM information_schema.columns WHERE table_name = $1 AND column_name = $2 LIMIT 1`,
    [tableName, columnName]
  );
  return col.rowCount > 0;
}

// POST /api/students/register - register new student
router.post('/register', [
  body('firstName').trim().isLength({ min: 1, max: 100 }),
  body('lastName').trim().isLength({ min: 1, max: 100 }),
  body('dateOfBirth').isISO8601().toDate(),
  body('gender').isIn(['male', 'female', 'other']),
  body('school').trim().isLength({ min: 1, max: 200 }),
  body('phoneNumber').trim().isLength({ min: 10, max: 20 }),
  body('passcode').isLength({ min: 4, max: 50 }),
  body('thinkingStyleAnswers').optional().isObject()
], async (req, res) => {
  try {
    console.log('🎓 Student registration attempt:', { 
      firstName: req.body.firstName, 
      lastName: req.body.lastName,
      phoneNumber: req.body.phoneNumber 
    });

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.error('❌ Registration validation failed:', errors.array());
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { 
      firstName, 
      lastName, 
      dateOfBirth, 
      gender, 
      school, 
      phoneNumber, 
      passcode,
      thinkingStyleAnswers 
    } = req.body;

    // Normalize phone number
    const phoneDigits = String(phoneNumber).replace(/\D/g, '');
    const normalizedPhone = phoneDigits.startsWith('8') ? 
      '+7' + phoneDigits.slice(1) : 
      (phoneDigits.startsWith('7') ? '+' + phoneDigits : '+7' + phoneDigits);

    // Check if student already exists
    const phoneCol = (await hasColumn('students', 'phone_number')) ? 'phone_number' : 
                    ((await hasColumn('students', 'phone')) ? 'phone' : null);
    
    if (!phoneCol) {
      console.error('❌ Students table missing phone column');
      return res.status(500).json({ success: false, error: 'Database configuration error' });
    }

    const existingStudent = await pool.query(
      `SELECT id FROM students WHERE regexp_replace(${phoneCol}, '\\D', '', 'g') = regexp_replace($1, '\\D', '', 'g') LIMIT 1`,
      [normalizedPhone]
    );

    if (existingStudent.rows.length > 0) {
      console.error('❌ Student already exists with phone:', normalizedPhone);
      return res.status(409).json({
        success: false,
        error: 'Student with this phone number already exists'
      });
    }

    // Hash password
    const saltRounds = 10;
    const passcodeHash = await bcrypt.hash(passcode, saltRounds);
    console.log('🔐 Password hashed successfully');

    // Prepare thinking style data
    const thinkingStyle = thinkingStyleAnswers ? JSON.stringify(thinkingStyleAnswers) : JSON.stringify({});

    // Insert student into database
    const insertQuery = `
      INSERT INTO students (
        dara_id, first_name, last_name, date_of_birth, gender, school, 
        phone_number, passcode_hash, thinking_style, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
      RETURNING id, dara_id, first_name, last_name, phone_number, created_at
    `;

    const insertParams = [
      normalizedPhone.replace(/\D/g, ''), // dara_id (digits only)
      firstName,
      lastName,
      dateOfBirth,
      gender,
      school,
      normalizedPhone,
      passcodeHash,
      thinkingStyle
    ];

    console.log('💾 Inserting student into database...');
    const result = await pool.query(insertQuery, insertParams);
    const student = result.rows[0];

    // Generate JWT token
    const token = jwt.sign(
      { studentId: student.id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    console.log('✅ Student registered successfully:', { 
      studentId: student.id, 
      daraId: student.dara_id 
    });

    res.status(201).json({
      success: true,
      data: {
        studentId: student.id,
        daraId: student.dara_id,
        firstName: student.first_name,
        lastName: student.last_name,
        phoneNumber: student.phone_number,
        createdAt: student.created_at
      },
      token
    });

  } catch (error) {
    console.error('❌ Student registration error:', error);
    console.error('❌ Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail
    });
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// POST /api/students/login - login student
router.post('/login', [
  body('phoneNumber').trim().isLength({ min: 10, max: 20 }),
  body('passcode').isLength({ min: 4, max: 50 })
], async (req, res) => {
  try {
    console.log('🔑 Student login attempt:', { phoneNumber: req.body.phoneNumber });

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.error('❌ Login validation failed:', errors.array());
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { phoneNumber, passcode } = req.body;

    // Normalize phone number
    const phoneDigits = String(phoneNumber).replace(/\D/g, '');
    const normalizedPhone = phoneDigits.startsWith('8') ? 
      '+7' + phoneDigits.slice(1) : 
      (phoneDigits.startsWith('7') ? '+' + phoneDigits : '+7' + phoneDigits);

    // Find student by phone
    const phoneCol = (await hasColumn('students', 'phone_number')) ? 'phone_number' : 
                    ((await hasColumn('students', 'phone')) ? 'phone' : null);
    
    if (!phoneCol) {
      console.error('❌ Students table missing phone column');
      return res.status(500).json({ success: false, error: 'Database configuration error' });
    }

    const studentResult = await pool.query(
      `SELECT id, dara_id, first_name, last_name, phone_number, passcode_hash, created_at
       FROM students 
       WHERE regexp_replace(${phoneCol}, '\\D', '', 'g') = regexp_replace($1, '\\D', '', 'g') 
       LIMIT 1`,
      [normalizedPhone]
    );

    if (studentResult.rows.length === 0) {
      console.error('❌ Student not found for phone:', normalizedPhone);
      return res.status(401).json({
        success: false,
        error: 'Invalid phone number or password'
      });
    }

    const student = studentResult.rows[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(passcode, student.passcode_hash);
    if (!isValidPassword) {
      console.error('❌ Invalid password for student:', student.id);
      return res.status(401).json({
        success: false,
        error: 'Invalid phone number or password'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { studentId: student.id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    console.log('✅ Student login successful:', { 
      studentId: student.id, 
      daraId: student.dara_id 
    });

    res.json({
      success: true,
      data: {
        studentId: student.id,
        daraId: student.dara_id,
        firstName: student.first_name,
        lastName: student.last_name,
        phoneNumber: student.phone_number,
        createdAt: student.created_at
      },
      token
    });

  } catch (error) {
    console.error('❌ Student login error:', error);
    console.error('❌ Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail
    });
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// GET /api/students/profile/:studentId - get student profile
router.get('/profile/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;

    const result = await pool.query(
      `SELECT id, dara_id, first_name, last_name, date_of_birth, gender, school, 
              phone_number, thinking_style, created_at, last_active_at
       FROM students WHERE id = $1`,
      [studentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Student not found'
      });
    }

    const student = result.rows[0];
    res.json({
      success: true,
      data: {
        studentId: student.id,
        daraId: student.dara_id,
        firstName: student.first_name,
        lastName: student.last_name,
        dateOfBirth: student.date_of_birth,
        gender: student.gender,
        school: student.school,
        phoneNumber: student.phone_number,
        thinkingStyle: student.thinking_style,
        createdAt: student.created_at,
        lastActiveAt: student.last_active_at
      }
    });

  } catch (error) {
    console.error('❌ Get student profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

module.exports = router;
