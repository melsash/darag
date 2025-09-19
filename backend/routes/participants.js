const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');

const router = express.Router();

// Join game (public endpoint - no auth required)
router.post('/join', [
  body('gamePin').isLength({ min: 6, max: 6 }),
  body('name').trim().isLength({ min: 1, max: 255 }),
  body('avatar').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { gamePin, name, avatar = '👤' } = req.body;

    // Check if game session exists and is waiting
    const sessionResult = await pool.query(
      'SELECT id, status FROM game_sessions WHERE game_pin = $1',
      [gamePin]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Game not found'
      });
    }

    const session = sessionResult.rows[0];

    if (session.status !== 'waiting') {
      return res.status(400).json({
        success: false,
        error: 'Game is not accepting new participants'
      });
    }

    // Check if participant already exists with same name in this session
    const existingParticipant = await pool.query(
      'SELECT id FROM participants WHERE session_id = $1 AND name = $2',
      [session.id, name]
    );

    if (existingParticipant.rows.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'Name already taken in this game'
      });
    }

    // Create participant
    const participantResult = await pool.query(
      'INSERT INTO participants (session_id, name, avatar) VALUES ($1, $2, $3) RETURNING *',
      [session.id, name, avatar]
    );

    const participant = participantResult.rows[0];

    res.status(201).json({
      success: true,
      data: {
        participantId: participant.id,
        name: participant.name,
        avatar: participant.avatar,
        score: participant.score,
        joinedAt: participant.joined_at
      },
      message: 'Successfully joined the game'
    });

  } catch (error) {
    console.error('Join game error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Submit answer
router.post('/answer', [
  body('participantId').isUUID(),
  body('gamePin').optional().isLength({ min: 6, max: 6 }),
  body('gameId').optional().isUUID(),
  body('questionIndex').isInt({ min: 0 }),
  body('answerIndex').isInt({ min: 0 }),
  body('timeToAnswer').isFloat({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { participantId, gamePin, gameId, questionIndex, answerIndex, timeToAnswer } = req.body;

    // Get game session and verify participant belongs to it
    let sessionResult;
    if (gamePin) {
      sessionResult = await pool.query(
        `SELECT gs.id as session_id, gs.quiz_id, gs.status, gs.current_question,
                q.questions
         FROM game_sessions gs
         JOIN quizzes q ON gs.quiz_id = q.id
         WHERE gs.game_pin = $1`,
        [gamePin]
      );
    } else if (gameId) {
      sessionResult = await pool.query(
        `SELECT gs.id as session_id, gs.quiz_id, gs.status, gs.current_question,
                q.questions
         FROM game_sessions gs
         JOIN quizzes q ON gs.quiz_id = q.id
         WHERE gs.id = $1`,
        [gameId]
      );
    } else {
      return res.status(400).json({
        success: false,
        error: 'Either gamePin or gameId is required'
      });
    }

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Game session not found'
      });
    }

    const session = sessionResult.rows[0];

    if (session.status !== 'active') {
      return res.status(400).json({
        success: false,
        error: 'Game is not active'
      });
    }

    // Verify participant belongs to this session
    const participantResult = await pool.query(
      'SELECT id, name, score, correct_answers, total_answers, average_time, streak FROM participants WHERE id = $1 AND session_id = $2',
      [participantId, session.session_id]
    );

    if (participantResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Participant not found in this game'
      });
    }

    const participant = participantResult.rows[0];

    // Check if question exists and get correct answer
    const questions = session.questions;
    if (questionIndex >= questions.length) {
      return res.status(400).json({
        success: false,
        error: 'Invalid question index'
      });
    }

    const question = questions[questionIndex];
    const isCorrect = answerIndex === question.correctIndex;

    // Calculate score based on correctness and speed
    let pointsEarned = 0;
    if (isCorrect) {
      // Base points + speed bonus
      const maxTime = question.timeLimit || 30;
      const speedBonus = Math.max(0, (maxTime - timeToAnswer) / maxTime);
      pointsEarned = Math.round(100 + (speedBonus * 100));
    }

    // Update participant stats
    const newScore = participant.score + pointsEarned;
    const newCorrectAnswers = participant.correct_answers + (isCorrect ? 1 : 0);
    const newTotalAnswers = participant.total_answers + 1;
    const newAverageTime = ((participant.average_time * participant.total_answers) + timeToAnswer) / newTotalAnswers;
    const newStreak = isCorrect ? participant.streak + 1 : 0;

    await pool.query(
      `UPDATE participants 
       SET score = $1, correct_answers = $2, total_answers = $3, 
           average_time = $4, streak = $5, last_seen = NOW()
       WHERE id = $6`,
      [newScore, newCorrectAnswers, newTotalAnswers, newAverageTime, newStreak, participantId]
    );

    // Record answer
    await pool.query(
      'INSERT INTO participant_answers (participant_id, session_id, question_index, answer_index, is_correct, time_to_answer) VALUES ($1, $2, $3, $4, $5, $6)',
      [participantId, session.session_id, questionIndex, answerIndex, isCorrect, timeToAnswer]
    );

    res.json({
      success: true,
      data: {
        isCorrect,
        pointsEarned,
        newScore,
        newStreak,
        timeToAnswer
      },
      message: 'Answer submitted successfully'
    });

  } catch (error) {
    console.error('Submit answer error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Get participant leaderboard
router.get('/leaderboard/:gamePin', async (req, res) => {
  try {
    const { gamePin } = req.params;

    // Get game session
    const sessionResult = await pool.query(
      'SELECT id FROM game_sessions WHERE game_pin = $1',
      [gamePin]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Game session not found'
      });
    }

    const session = sessionResult.rows[0];

    // Get leaderboard
    const leaderboardResult = await pool.query(
      `SELECT id, name, avatar, score, correct_answers, total_answers, 
              average_time, streak, joined_at, is_online
       FROM participants 
       WHERE session_id = $1 
       ORDER BY score DESC, joined_at ASC`,
      [session.id]
    );

    const leaderboard = leaderboardResult.rows.map((p, index) => ({
      position: index + 1,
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
    }));

    res.json({
      success: true,
      data: {
        leaderboard,
        totalParticipants: leaderboard.length
      }
    });

  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

module.exports = router;
