-- Fix test data with correct password hashes

-- Update teacher password (password: "password")
UPDATE teachers SET password_hash = '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi' WHERE email = 'teacher@test.com';

-- Update student password (password: "password") 
UPDATE students SET passcode_hash = '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi' WHERE dara_id = '7089080065';

-- Verify data
SELECT 'teachers' as table_name, email, name FROM teachers WHERE email = 'teacher@test.com'
UNION ALL
SELECT 'students', dara_id, first_name || ' ' || last_name FROM students WHERE dara_id = '7089080065';
