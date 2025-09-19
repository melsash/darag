-- Create Dara ID system tables
-- Migration: 20250917180000_create_dara_id_tables.sql

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create students table for Dara ID system
CREATE TABLE IF NOT EXISTS students (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dara_id VARCHAR(20) UNIQUE NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE NOT NULL,
    gender VARCHAR(20) NOT NULL CHECK (gender IN ('male', 'female', 'other')),
    school VARCHAR(200) NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    passcode VARCHAR(10) NOT NULL,
    thinking_style JSONB NOT NULL,
    avatar_type VARCHAR(50) NOT NULL,
    avatar_url VARCHAR(200),
    coins INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_active_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create quiz_history table
CREATE TABLE IF NOT EXISTS quiz_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    quiz_id VARCHAR(100) NOT NULL,
    quiz_title VARCHAR(200) NOT NULL,
    score INTEGER NOT NULL DEFAULT 0,
    total_questions INTEGER NOT NULL DEFAULT 0,
    correct_answers INTEGER NOT NULL DEFAULT 0,
    time_spent INTEGER NOT NULL DEFAULT 0, -- in seconds
    completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create game_sessions table
CREATE TABLE IF NOT EXISTS game_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    game_pin VARCHAR(10) UNIQUE NOT NULL,
    quiz_id VARCHAR(100) NOT NULL,
    quiz_title VARCHAR(200),
    teacher_id VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'active', 'completed', 'cancelled')),
    max_participants INTEGER DEFAULT 100,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    started_at TIMESTAMP WITH TIME ZONE,
    ended_at TIMESTAMP WITH TIME ZONE
);

-- Create game_participants table
CREATE TABLE IF NOT EXISTS game_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    game_session_id UUID NOT NULL REFERENCES game_sessions(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    participant_id VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'connected' CHECK (status IN ('connected', 'disconnected', 'waiting')),
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    left_at TIMESTAMP WITH TIME ZONE,
    final_score INTEGER DEFAULT 0,
    position INTEGER,
    UNIQUE(game_session_id, student_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_students_dara_id ON students(dara_id);
CREATE INDEX IF NOT EXISTS idx_students_phone_number ON students(phone_number);
CREATE INDEX IF NOT EXISTS idx_quiz_history_student_id ON quiz_history(student_id);
CREATE INDEX IF NOT EXISTS idx_quiz_history_completed_at ON quiz_history(completed_at);
CREATE INDEX IF NOT EXISTS idx_game_sessions_game_pin ON game_sessions(game_pin);
CREATE INDEX IF NOT EXISTS idx_game_sessions_status ON game_sessions(status);
CREATE INDEX IF NOT EXISTS idx_game_participants_game_session_id ON game_participants(game_session_id);
CREATE INDEX IF NOT EXISTS idx_game_participants_student_id ON game_participants(student_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON students
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data for testing
INSERT INTO students (
    dara_id, first_name, last_name, date_of_birth, gender, school, 
    phone_number, passcode, thinking_style, avatar_type, avatar_url, coins
) VALUES (
    '7771234567', 'Студент', 'Тестовый', '2010-01-01', 'male', 'Тестовая школа',
    '+77771234567', '1234', 
    '{"creative": 2, "analytical": 3, "practical": 2, "philosophical": 3, "dominantStyle": "analytical", "avatarType": "logical-explorer"}',
    'logical-explorer', '🔬', 0
) ON CONFLICT (dara_id) DO NOTHING;

-- Create RLS (Row Level Security) policies
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_participants ENABLE ROW LEVEL SECURITY;

-- Allow public access for now (for testing)
CREATE POLICY "Allow public access to students" ON students FOR ALL USING (true);
CREATE POLICY "Allow public access to quiz_history" ON quiz_history FOR ALL USING (true);
CREATE POLICY "Allow public access to game_sessions" ON game_sessions FOR ALL USING (true);
CREATE POLICY "Allow public access to game_participants" ON game_participants FOR ALL USING (true);


