const jwt = require('jsonwebtoken');
const pool = require('../config/database');

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      error: 'Access token required' 
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Verify teacher still exists in database
    const result = await pool.query(
      'SELECT id, email, name, school FROM teachers WHERE id = $1',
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
    console.error('JWT verification error:', error);
    return res.status(401).json({ 
      success: false, 
      error: 'Invalid or expired token' 
    });
  }
};

const generateToken = (teacherId) => {
  const secret = process.env.JWT_SECRET || 'dev_insecure_secret_change_me';
  if (!process.env.JWT_SECRET) {
    console.warn('JWT_SECRET is not set. Using an insecure default secret for development.');
  }
  return jwt.sign(
    { teacherId },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
};

module.exports = {
  authenticateToken,
  generateToken
};


