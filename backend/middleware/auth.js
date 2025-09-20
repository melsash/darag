const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// Enforce a single source of truth for JWT secret and expiry
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('FATAL: JWT_SECRET is missing in environment');
  process.exit(1);
}
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  console.log('🔐 Incoming Authorization header:', authHeader || '<none>');
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      error: 'Access token required' 
    });
  }

  try {
    // Log decoded payload (unverified) for debugging exp/iat
    const preview = jwt.decode(token);
    if (preview) {
      console.log('🔍 JWT decoded (unverified):', { iat: preview.iat, exp: preview.exp });
    }

    console.log('🔐 Verifying JWT with configured secret (len=%d)', JWT_SECRET.length);
    const decoded = jwt.verify(token, JWT_SECRET);
    console.log('✅ JWT verified:', { teacherId: decoded.teacherId, iat: decoded.iat, exp: decoded.exp });

    // Verify teacher still exists in database
    const result = await pool.query(
      'SELECT id, email, name FROM teachers WHERE id = $1',
      [decoded.teacherId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ 
        success: false, 
        error: 'Teacher not found' 
      });
    }

    req.teacher = result.rows[0];
    next();
  } catch (error) {
    console.error('❌ JWT verification failed:', error && error.message ? error.message : error);
    return res.status(401).json({ 
      success: false, 
      error: 'INVALID_TOKEN',
      message: error && error.message ? error.message : 'Invalid or expired token'
    });
  }
};

const generateToken = (teacherId) => {
  console.log('🔐 Signing JWT with configured secret (len=%d), expiresIn=%s', JWT_SECRET.length, JWT_EXPIRES_IN);
  return jwt.sign(
    { teacherId },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

module.exports = {
  authenticateToken,
  generateToken
};


