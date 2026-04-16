-- Test data for DaraGame Quiz Platform
-- Run this after applying migrations

-- Insert test teacher
INSERT INTO teachers (id, email, password_hash, name, school) 
VALUES (
  '550e8400-e29b-41d4-a716-446655440000',
  'teacher@test.com',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password: "password"
  'Test Teacher',
  'Test School'
) ON CONFLICT (email) DO NOTHING;

-- Insert test quiz
INSERT INTO quizzes (id, teacher_id, title, description, questions, is_published)
VALUES (
  '550e8400-e29b-41d4-a716-446655440001',
  '550e8400-e29b-41d4-a716-446655440000',
  'Test Quiz',
  'A simple test quiz for development',
  '[
    {
      "id": "q1",
      "question": "What is 2 + 2?",
      "options": ["3", "4", "5", "6"],
      "correct": 1,
      "explanation": "2 + 2 = 4"
    },
    {
      "id": "q2", 
      "question": "What is the capital of France?",
      "options": ["London", "Berlin", "Paris", "Madrid"],
      "correct": 2,
      "explanation": "Paris is the capital of France"
    }
  ]'::jsonb,
  true
) ON CONFLICT DO NOTHING;

-- Insert test student
INSERT INTO students (id, dara_id, first_name, last_name, date_of_birth, gender, school, phone_number, passcode_hash, thinking_style)
VALUES (
  '550e8400-e29b-41d4-a716-446655440002',
  '7089080065',
  'Test',
  'Student',
  '2010-01-01',
  'male',
  'Test School',
  '+7 (708) 908-00-65',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password: "password"
  '{"style": "visual"}'::jsonb
) ON CONFLICT (dara_id) DO NOTHING;

-- Check if tables exist and have data
SELECT 'teachers' as table_name, COUNT(*) as row_count FROM teachers
UNION ALL
SELECT 'quizzes', COUNT(*) FROM quizzes  
UNION ALL
SELECT 'students', COUNT(*) FROM students;
