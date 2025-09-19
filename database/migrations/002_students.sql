-- Migration: 002_students.sql
-- Description: Add students domain and link to participants

-- Enable UUID extension (safe if already exists)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Students table
CREATE TABLE IF NOT EXISTS students (
	id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
	dara_id VARCHAR(20) UNIQUE NOT NULL,
	first_name VARCHAR(100) NOT NULL,
	last_name VARCHAR(100) NOT NULL,
	date_of_birth DATE NOT NULL,
	gender VARCHAR(20) NOT NULL,
	school VARCHAR(200) NOT NULL,
	phone_number VARCHAR(20) NOT NULL,
	passcode_hash VARCHAR(255) NOT NULL,
	thinking_style JSONB NOT NULL,
	coins INTEGER DEFAULT 0,
	created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
	last_active_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Student quiz history
CREATE TABLE IF NOT EXISTS student_quiz_history (
	id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
	student_id UUID REFERENCES students(id) ON DELETE CASCADE,
	game_id VARCHAR(100) NOT NULL,
	quiz_title VARCHAR(200) NOT NULL,
	subject VARCHAR(100) NOT NULL,
	score INTEGER NOT NULL,
	total_questions INTEGER NOT NULL,
	correct_answers INTEGER NOT NULL,
	coins_earned INTEGER NOT NULL,
	completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
	thinking_style_used VARCHAR(50) NOT NULL
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_students_dara_id ON students(dara_id);
CREATE INDEX IF NOT EXISTS idx_students_phone ON students(phone_number);
CREATE INDEX IF NOT EXISTS idx_quiz_history_student ON student_quiz_history(student_id);

-- Participants link to student
ALTER TABLE participants
	ADD COLUMN IF NOT EXISTS student_id UUID NULL REFERENCES students(id) ON DELETE SET NULL;


