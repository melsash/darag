const express = require('express');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { authenticateStudentToken } = require('../middleware/studentAuth');

const router = express.Router();

// Helper to check if a column exists on a table
async function hasColumn(tableName, columnName) {
  const col = await pool.query(
    `SELECT 1 FROM information_schema.columns WHERE table_name = $1 AND column_name = $2 LIMIT 1`,
    [tableName, columnName]
  );
  return col.rowCount > 0;
}

// Join game (public endpoint - student auth optional)
router.post('/join', authenticateStudentToken, [
  body('pin').optional().isInt({ min: 0 }).toInt(),
  body('gamePin').optional().isLength({ min: 6, max: 6 }),
  body('phone').optional().isString().isLength({ min: 5 }),
  body('password').optional().isString().isLength({ min: 3 }),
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

    console.log('🎮 Join game request - student auth:', req.student ? { id: req.student.id, daraId: req.student.dara_id } : 'anonymous');

    // Accept both pin and gamePin for compatibility
    const pinParam = typeof req.body.pin === 'number' ? String(req.body.pin).padStart(6, '0') : req.body.gamePin;
    const { phone, password, avatar = '👤' } = req.body;

    // If student is authenticated via JWT, use their data
    let student = req.student;
    let resolvedName = 'Guest';
    let studentId = null;

    if (student) {
      // Authenticated student - use their data
      resolvedName = `${student.first_name} ${student.last_name}`.trim();
      studentId = student.id;
      console.log('✅ Using authenticated student data:', { studentId, name: resolvedName });
    } else if (phone && password) {
      // Anonymous user trying to authenticate with phone/password
      console.log('🔍 Anonymous user attempting phone/password authentication...');
      
      // Normalize phone number: strip non-digits, ensure +7 prefix
      let phoneDigits = String(phone || '').replace(/\D/g, '');
      if (phoneDigits.startsWith('8')) {
        phoneDigits = '7' + phoneDigits.slice(1);
      }
      if (!phoneDigits.startsWith('7')) {
        phoneDigits = '7' + phoneDigits;
      }
      const normalizedPhone = '+' + phoneDigits;

      // Resolve students table column names for compatibility
      const hasPhoneNumber = await hasColumn('students', 'phone_number');
      const phoneCol = hasPhoneNumber ? 'phone_number' : ((await hasColumn('students', 'phone')) ? 'phone' : null);
      const passCol = (await hasColumn('students', 'passcode_hash')) ? 'passcode_hash' : ((await hasColumn('students', 'password_hash')) ? 'password_hash' : ((await hasColumn('students', 'password')) ? 'password' : null));
      const hasNameCol = await hasColumn('students', 'name');
      const hasFirstCol = await hasColumn('students', 'first_name');
      const hasLastCol = await hasColumn('students', 'last_name');

      if (!phoneCol || !passCol) {
        return res.status(500).json({ success: false, error: 'Students table is missing required columns' });
      }

      // Find student by phone (normalize to digits-only for robust matching)
      let selectFields = 'id';
      if (hasNameCol) selectFields += ', name';
      if (hasFirstCol) selectFields += ', first_name';
      if (hasLastCol) selectFields += ', last_name';
      selectFields += `, ${passCol} AS password_hash`;

      let studentQuery;
      let studentParams;
      if (hasPhoneNumber && phoneCol === 'phone_number') {
        // Compare normalized phone numbers: strip non-digits from both sides
        studentQuery = `SELECT ${selectFields} FROM students WHERE regexp_replace(phone_number, '\\D', '', 'g') = regexp_replace($1, '\\D', '', 'g') LIMIT 1`;
        studentParams = [normalizedPhone];
      } else {
        studentQuery = `SELECT ${selectFields} FROM students WHERE ${phoneCol} = $1 LIMIT 1`;
        studentParams = [normalizedPhone];
      }
      const studentRes = await pool.query(studentQuery, studentParams);

      if (studentRes.rows.length === 0) {
        return res.status(401).json({ success: false, error: 'Invalid phone or password' });
      }

      const foundStudent = studentRes.rows[0];
      const passwordOk = await bcrypt.compare(password, String(foundStudent.password_hash));
      if (!passwordOk) {
        return res.status(401).json({ success: false, error: 'Invalid phone or password' });
      }

      resolvedName = foundStudent.name || [foundStudent.first_name, foundStudent.last_name].filter(Boolean).join(' ').trim() || 'Student';
      studentId = foundStudent.id;
      console.log('✅ Anonymous user authenticated:', { studentId, name: resolvedName });
    } else {
      // Completely anonymous user
      console.log('👤 Anonymous guest joining game');
    }

    // Validate pin
    const pinNum = parseInt(pinParam, 10);
    if (!pinParam || !Number.isFinite(pinNum) || pinParam.length !== 6) {
      return res.status(400).json({ success: false, error: 'Invalid PIN' });
    }

    // Check if game session exists and is waiting
    const sessionResult = await pool.query(
      `SELECT id, quiz_id, status FROM game_sessions WHERE game_pin = $1 AND status IN ('waiting','active')`,
      [pinParam]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Game not found' });
    }

    const session = sessionResult.rows[0];

    if (session.status !== 'waiting') {
      return res.status(400).json({
        success: false,
        error: 'Game is not accepting new participants'
      });
    }


    // Get quiz questions count
    const quizResult = await pool.query(
      'SELECT questions FROM quizzes WHERE id = $1',
      [session.quiz_id]
    );
    const questionsCount = quizResult.rows.length > 0 ? 
      (Array.isArray(quizResult.rows[0].questions) ? quizResult.rows[0].questions.length : 0) : 0;

    // Check if participant already exists with same name in this session
    const existingParticipant = await pool.query(
      `SELECT id, name, joined_at FROM participants WHERE session_id = $1 AND name = $2 ORDER BY joined_at DESC LIMIT 1`,
      [session.id, resolvedName]
    );

    // Create participant
    let participant;
    if (existingParticipant.rows.length > 0) {
      participant = existingParticipant.rows[0];
      console.log('🔄 Using existing participant:', { participantId: participant.id, name: participant.name });
    } else {
      // Include student_id if column exists for better linkage
      const hasParticipantStudentId = await hasColumn('participants', 'student_id');
      let insertSql, insertParams;
      if (hasParticipantStudentId && studentId) {
        insertSql = 'INSERT INTO participants (session_id, name, avatar, student_id) VALUES ($1, $2, $3, $4) RETURNING *';
        insertParams = [session.id, resolvedName, avatar, studentId];
        console.log('👤 Creating participant with student_id:', { studentId, name: resolvedName });
      } else {
        insertSql = 'INSERT INTO participants (session_id, name, avatar) VALUES ($1, $2, $3) RETURNING *';
        insertParams = [session.id, resolvedName, avatar];
        console.log('👤 Creating anonymous participant:', { name: resolvedName });
      }
      const participantResult = await pool.query(insertSql, insertParams);
      participant = participantResult.rows[0];
      console.log('✅ Participant created:', { participantId: participant.id, name: participant.name });
    }

    // Prepare response data
    const responseData = {
      participantId: participant.id,
      firstName: student ? student.first_name || 'Student' : 'Guest',
      lastName: student ? student.last_name || '' : '',
      avatarUrl: participant.avatar,
      rejoin: existingParticipant.rows.length > 0,
      gameSession: {
        id: session.id,
        pin: Number(pinParam),
        quizId: session.quiz_id,
        status: session.status,
        questionsCount: questionsCount
      }
    };

    // Add student info if authenticated
    if (student) {
      responseData.studentId = student.id;
      responseData.daraId = student.dara_id;
    }

    console.log('✅ Join game response prepared:', { 
      participantId: responseData.participantId,
      studentId: responseData.studentId || 'anonymous',
      rejoin: responseData.rejoin 
    });

    res.status(201).json({
      success: true,
      data: responseData,
      participant: {
        id: participant.id,
        name: resolvedName
      },
      session: {
        id: session.id,
        pin: Number(pinParam),
        quizId: session.quiz_id
      }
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
