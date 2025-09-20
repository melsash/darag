const express = require('express');
const { body, param, validationResult } = require('express-validator');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Helpers
const handleValidation = (req, res) => {
	const errors = validationResult(req);
	if (!errors.isEmpty()) {
		return res.status(400).json({
			success: false,
			error: 'Validation failed',
			details: errors.array()
		});
	}
};

const mapParticipant = (p) => ({
	id: p.id,
	name: p.name,
	avatar: p.avatar,
	score: p.score,
	correctAnswers: p.correct_answers,
	totalAnswers: p.total_answers,
	averageTime: parseFloat(p.average_time),
	streak: p.streak,
	joinedAt: p.joined_at,
	isOnline: p.is_online
});

// POST /api/games/sessions - create a game session (teacher only)
router.post('/sessions', authenticateToken, [
	body('quizId').isUUID(),
	body('quizTitle').optional().isString(),
	body('questions').optional().isArray()
], async (req, res) => {
	try {
		console.log('🎮 Creating game session - req.teacher:', req.teacher ? { id: req.teacher.id, email: req.teacher.email } : 'undefined');
		
		const validation = handleValidation(req, res);
		if (validation) return validation;

		const { quizId } = req.body;
		const teacherId = (req.user && req.user.teacherId) || (req.teacher && req.teacher.id);
		
		console.log('🎮 Teacher ID resolved:', teacherId);
		console.log('🎮 Quiz ID from request:', quizId);

		if (!teacherId) {
			console.error('❌ No teacher ID found in request');
			return res.status(401).json({ success: false, error: 'Unauthorized: missing teacherId' });
		}

		// Verify quiz exists and belongs to the teacher
		console.log('🔍 Checking quiz existence for teacher...');
		const quizResult = await pool.query(
			'SELECT id, title, questions FROM quizzes WHERE id = $1 AND teacher_id = $2',
			[quizId, teacherId]
		);
		
		console.log('🔍 Quiz query result:', { rowCount: quizResult.rowCount, rows: quizResult.rows.length });
		
		if (quizResult.rows.length === 0) {
			console.error('❌ Quiz not found or not owned by teacher:', { quizId, teacherId });
			return res.status(404).json({ success: false, error: 'Quiz not found' });
		}
		
		const quiz = quizResult.rows[0];
		const totalQuestions = Array.isArray(quiz.questions) ? quiz.questions.length : (quiz.questions?.length || 0);
		console.log('📊 Quiz questions count:', totalQuestions);

		// Generate unique game PIN using DB function
		console.log('🎲 Generating game PIN...');
		const pinResult = await pool.query('SELECT generate_game_pin() AS pin');
		const gamePin = pinResult.rows[0].pin;
		console.log('🎲 Generated PIN:', gamePin);

		// Create session
		console.log('💾 Creating game session...');
		const insertResult = await pool.query(
			`INSERT INTO game_sessions (quiz_id, teacher_id, game_pin, status, current_question, total_questions, started_at, ended_at)
			 VALUES ($1, $2, $3, 'waiting', 0, $4, NULL, NULL)
			 RETURNING id, game_pin`,
			[quiz.id, teacherId, gamePin, totalQuestions]
		);

		const session = insertResult.rows[0];
		console.log('✅ Game session created successfully:', { sessionId: session.id, gamePin: session.game_pin });
		
		return res.status(201).json({ success: true, gamePin: session.game_pin, sessionId: session.id });
	} catch (error) {
		console.error('❌ Create game session error:', error);
		console.error('❌ Error details:', {
			message: error.message,
			code: error.code,
			detail: error.detail,
			hint: error.hint
		});
		return res.status(400).json({ success: false, error: `Failed to create game: ${error.message}` });
	}
});

// GET /api/games/:id - get session state (public)
router.get('/:id', [param('id').isUUID()], async (req, res) => {
	try {
		const validation = handleValidation(req, res);
		if (validation) return validation;

		const { id } = req.params;
		const sessionResult = await pool.query(
			`SELECT gs.id, gs.quiz_id, gs.teacher_id, gs.game_pin, gs.status, gs.current_question, gs.total_questions, gs.started_at, gs.ended_at, gs.created_at,
			        q.title AS quiz_title, q.questions
			 FROM game_sessions gs
			 JOIN quizzes q ON gs.quiz_id = q.id
			 WHERE gs.id = $1`,
			[id]
		);
		if (sessionResult.rows.length === 0) {
			return res.status(404).json({ success: false, error: 'Game session not found' });
		}
		const s = sessionResult.rows[0];

		const participantsResult = await pool.query(
			`SELECT id, name, avatar, score, correct_answers, total_answers, average_time, streak, joined_at, is_online
			 FROM participants WHERE session_id = $1 ORDER BY score DESC, joined_at ASC`,
			[s.id]
		);
		const participants = participantsResult.rows.map(mapParticipant);

		return res.json({
			success: true,
			data: {
				gameSession: {
					id: s.id,
					quizId: s.quiz_id,
					quizTitle: s.quiz_title,
					gamePin: s.game_pin,
					status: s.status,
					currentQuestion: s.current_question,
					totalQuestions: s.total_questions,
					startedAt: s.started_at,
					endedAt: s.ended_at,
					createdAt: s.created_at
				},
				participants,
				players: participants // legacy alias used by some frontend code
			}
		});
	} catch (error) {
		console.error('Get game session error:', error);
		return res.status(500).json({ success: false, error: 'Internal server error' });
	}
});

// GET /api/games/check/:gamePin - get session by PIN (public)
router.get('/check/:gamePin', async (req, res) => {
	try {
    // Normalize and validate PIN: allow digits with optional spaces/formatting
    const raw = String(req.params.gamePin || '').trim();
    const digitsOnly = raw.replace(/\D/g, '');
    const pinParam = digitsOnly.padStart(6, '0').slice(-6);
    if (digitsOnly.length === 0 || pinParam.length !== 6) {
      return res.status(400).json({ success: false, error: 'Invalid PIN' });
    }

		const sessionResult = await pool.query(
			`SELECT gs.id, gs.quiz_id, gs.teacher_id, gs.game_pin, gs.status, gs.current_question, gs.total_questions, gs.started_at, gs.ended_at, gs.created_at,
        q.title AS quiz_title
			 FROM game_sessions gs
			 JOIN quizzes q ON gs.quiz_id = q.id
     WHERE gs.game_pin = $1`,
			[pinParam]
		);
    if (sessionResult.rows.length === 0) {
			return res.status(404).json({ success: false, error: 'Game not found' });
		}
    const s = sessionResult.rows[0];
    if (s.status !== 'waiting' && s.status !== 'active') {
      return res.status(400).json({ success: false, error: 'Game is not joinable' });
    }
		const session = {
			id: s.id,
			pin: Number(s.game_pin),
			quizId: s.quiz_id,
			status: s.status,
			quizTitle: s.quiz_title,
			currentQuestion: s.current_question,
			totalQuestions: s.total_questions,
			startedAt: s.started_at,
			endedAt: s.ended_at,
			createdAt: s.created_at
		};
		return res.json({ success: true, session, data: { gameSession: session } });
	} catch (error) {
		console.error('Check game by PIN error:', error);
		return res.status(500).json({ success: false, error: 'Server error' });
	}
});

// POST /api/games/:id/start - set status active (teacher only)
router.post('/:id/start', authenticateToken, [param('id').isUUID()], async (req, res) => {
	try {
		const validation = handleValidation(req, res);
		if (validation) return validation;

		const { id } = req.params;
		const result = await pool.query(
			`UPDATE game_sessions SET status = 'active', started_at = COALESCE(started_at, NOW())
			 WHERE id = $1 AND teacher_id = $2
			 RETURNING id, status, started_at`,
			[id, req.teacher.id]
		);
		if (result.rows.length === 0) {
			return res.status(404).json({ success: false, error: 'Game session not found or not owned by teacher' });
		}
		return res.json({ success: true, data: { id: result.rows[0].id, status: result.rows[0].status, startedAt: result.rows[0].started_at }, message: 'Game started' });
	} catch (error) {
		console.error('Start game error:', error);
		return res.status(500).json({ success: false, error: 'Internal server error' });
	}
});

// POST /api/games/:id/finish - set status completed (teacher only)
router.post('/:id/finish', authenticateToken, [param('id').isUUID()], async (req, res) => {
	try {
		const validation = handleValidation(req, res);
		if (validation) return validation;

		const { id } = req.params;
		const result = await pool.query(
			`UPDATE game_sessions SET status = 'completed', ended_at = NOW()
			 WHERE id = $1 AND teacher_id = $2
			 RETURNING id, status, ended_at`,
			[id, req.teacher.id]
		);
		if (result.rows.length === 0) {
			return res.status(404).json({ success: false, error: 'Game session not found or not owned by teacher' });
		}
		return res.json({ success: true, data: { id: result.rows[0].id, status: result.rows[0].status, endedAt: result.rows[0].ended_at }, message: 'Game finished' });
	} catch (error) {
		console.error('Finish game error:', error);
		return res.status(500).json({ success: false, error: 'Internal server error' });
	}
});

// POST /api/games/:id/next - increment current_question (teacher only)
router.post('/:id/next', authenticateToken, [param('id').isUUID()], async (req, res) => {
	try {
		const validation = handleValidation(req, res);
		if (validation) return validation;

		const { id } = req.params;
		// Fetch session first
		const sRes = await pool.query('SELECT id, current_question, total_questions FROM game_sessions WHERE id = $1 AND teacher_id = $2', [id, req.teacher.id]);
		if (sRes.rows.length === 0) {
			return res.status(404).json({ success: false, error: 'Game session not found or not owned by teacher' });
		}
		const s = sRes.rows[0];
		const nextIndex = Math.min(s.current_question + 1, Math.max(0, s.total_questions - 1));
		const upd = await pool.query('UPDATE game_sessions SET current_question = $1 WHERE id = $2 RETURNING id, current_question', [nextIndex, id]);
		return res.json({ success: true, data: { id: upd.rows[0].id, currentQuestion: upd.rows[0].current_question }, message: 'Moved to next question' });
	} catch (error) {
		console.error('Next question error:', error);
		return res.status(500).json({ success: false, error: 'Internal server error' });
	}
});

// GET /api/games/participants/:gamePin - list participants (public)
router.get('/participants/:gamePin', [param('gamePin').isLength({ min: 6, max: 6 })], async (req, res) => {
	try {
		const validation = handleValidation(req, res);
		if (validation) return validation;

		const { gamePin } = req.params;
		const sRes = await pool.query('SELECT id FROM game_sessions WHERE game_pin = $1', [gamePin]);
		if (sRes.rows.length === 0) {
			return res.status(404).json({ success: false, error: 'Game session not found' });
		}
		const sessionId = sRes.rows[0].id;
		const pRes = await pool.query(
			`SELECT id, name, avatar, score, correct_answers, total_answers, average_time, streak, joined_at, is_online
			 FROM participants WHERE session_id = $1 ORDER BY score DESC, joined_at ASC`,
			[sessionId]
		);
		const participants = pRes.rows.map(mapParticipant);
		return res.json({ success: true, data: { participants, totalParticipants: participants.length } });
	} catch (error) {
		console.error('List participants error:', error);
		return res.status(500).json({ success: false, error: 'Internal server error' });
	}
});

// Legacy compatibility: POST /game/:id/phase (no-op persistence, acknowledge)
// Since this router is mounted at both '/api/games' and '/game', using '/:id/phase' works for both
router.post('/:id/phase', [param('id').isUUID(), body('phase').isString()], async (req, res) => {
	try {
		const validation = handleValidation(req, res);
		if (validation) return validation;
		// We acknowledge phase changes without persisting (schema may not have a phase column)
		return res.json({ success: true, data: { id: req.params.id, phase: req.body.phase }, message: 'Phase updated (no-op)' });
	} catch (error) {
		console.error('Set phase error:', error);
		return res.status(500).json({ success: false, error: 'Internal server error' });
	}
});

// Legacy compatibility: GET /game/:id/question/:index/results
router.get('/:id/question/:index/results', [param('id').isUUID(), param('index').isInt({ min: 0 })], async (req, res) => {
	try {
		const validation = handleValidation(req, res);
		if (validation) return validation;

		const { id, index } = req.params;
		// Verify session exists
		const sRes = await pool.query('SELECT id FROM game_sessions WHERE id = $1', [id]);
		if (sRes.rows.length === 0) {
			return res.status(404).json({ success: false, error: 'Game session not found' });
		}

		// Aggregate results for given question index
		const aRes = await pool.query(
			`SELECT answer_index, COUNT(*) AS count, BOOL_OR(is_correct) FILTER (WHERE is_correct) AS any_correct
			 FROM participant_answers
			 WHERE session_id = $1 AND question_index = $2
			 GROUP BY answer_index
			 ORDER BY answer_index ASC`,
			[id, parseInt(index, 10)]
		);

		const results = aRes.rows.map(r => ({ answerIndex: parseInt(r.answer_index, 10), count: parseInt(r.count, 10), anyCorrect: !!r.any_correct }));
		return res.json({ success: true, data: { questionIndex: parseInt(index, 10), results } });
	} catch (error) {
		console.error('Question results error:', error);
		return res.status(500).json({ success: false, error: 'Internal server error' });
	}
});

module.exports = router;
