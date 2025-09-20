const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// Enforce a single source of truth for JWT secret
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('FATAL: JWT_SECRET is missing in environment');
  process.exit(1);
}

const authenticateStudentToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  console.log('🎓 Incoming Student Authorization header:', authHeader || '<none>');
  
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    // No token provided - this is OK for anonymous participants
    console.log('🎓 No student token provided - anonymous participant allowed');
    req.student = null;
    return next();
  }

  try {
    // Log decoded payload (unverified) for debugging
    const preview = jwt.decode(token);
    if (preview) {
      console.log('🔍 Student JWT decoded (unverified):', { studentId: preview.studentId, iat: preview.iat, exp: preview.exp });
    }

    console.log('🔐 Verifying student JWT with configured secret (len=%d)', JWT_SECRET.length);
    const decoded = jwt.verify(token, JWT_SECRET);
    console.log('✅ Student JWT verified:', { studentId: decoded.studentId, iat: decoded.iat, exp: decoded.exp });

    // Verify student still exists in database
    const result = await pool.query(
      'SELECT id, dara_id, first_name, last_name, phone_number FROM students WHERE id = $1',
      [decoded.studentId]
    );

    if (result.rows.length === 0) {
      console.error('❌ Student not found in database:', decoded.studentId);
      return res.status(401).json({ 
        success: false, 
        error: 'Student not found' 
      });
    }

    req.student = result.rows[0];
    console.log('✅ Student authenticated:', { id: req.student.id, daraId: req.student.dara_id });
    next();
  } catch (error) {
    console.error('❌ Student JWT verification failed:', error && error.message ? error.message : error);
    return res.status(401).json({ 
      success: false, 
      error: 'INVALID_STUDENT_TOKEN',
      message: error && error.message ? error.message : 'Invalid or expired student token'
    });
  }
};

module.exports = {
  authenticateStudentToken
};
