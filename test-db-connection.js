const { Pool } = require('pg');
require('dotenv').config({ path: './backend/.env' });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function testConnection() {
  try {
    console.log('🔍 Testing database connection...');
    console.log('📝 Connection string:', process.env.DATABASE_URL);
    
    const result = await pool.query('SELECT 1 as test');
    console.log('✅ Database connection successful:', result.rows[0]);
    
    // Test teachers table
    const teachers = await pool.query('SELECT COUNT(*) as count FROM teachers');
    console.log('👨‍🏫 Teachers count:', teachers.rows[0].count);
    
    // Test specific teacher
    const teacher = await pool.query('SELECT id, email, name FROM teachers WHERE email = $1', ['teacher@test.com']);
    console.log('👨‍🏫 Test teacher:', teacher.rows[0] || 'Not found');
    
    await pool.end();
    console.log('✅ Connection test completed successfully');
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    await pool.end();
  }
}

testConnection();
