const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateToken);

// Create quiz
router.post('/', [
  body('title').trim().isLength({ min: 1, max: 255 }),
  body('description').optional().trim(),
  body('questions').isArray({ min: 1 }),
  body('questions.*.text').trim().isLength({ min: 1 }),
  body('questions.*.answers').isArray({ min: 2 }),
  body('questions.*.correctIndex').isInt({ min: 0 }),
  body('questions.*.timeLimit').isInt({ min: 5, max: 300 })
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

    const { title, description, questions, settings = {} } = req.body;

    // Validate questions structure
    for (let i = 0; i < questions.length; i++) {
      const question = questions[i];
      if (question.correctIndex >= question.answers.length) {
        return res.status(400).json({
          success: false,
          error: `Question ${i + 1}: correctIndex must be less than answers length`
        });
      }
    }

    const result = await pool.query(
      'INSERT INTO quizzes (teacher_id, title, description, questions, settings) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [req.teacher.id, title, description, JSON.stringify(questions), JSON.stringify(settings)]
    );

    const quiz = result.rows[0];

    res.status(201).json({
      success: true,
      data: {
        quiz: {
          id: quiz.id,
          title: quiz.title,
          description: quiz.description,
          questions: quiz.questions,
          settings: quiz.settings,
          is_published: quiz.is_published,
          created_at: quiz.created_at,
          updated_at: quiz.updated_at
        }
      },
      message: 'Quiz created successfully'
    });

  } catch (error) {
    console.error('Create quiz error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Get all quizzes for teacher
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, title, description, questions, settings, is_published, created_at, updated_at FROM quizzes WHERE teacher_id = $1 ORDER BY created_at DESC',
      [req.teacher.id]
    );

    const quizzes = result.rows.map(quiz => ({
      id: quiz.id,
      title: quiz.title,
      description: quiz.description,
      questions: quiz.questions,
      settings: quiz.settings,
      is_published: quiz.is_published,
      questions_count: quiz.questions.length,
      created_at: quiz.created_at,
      updated_at: quiz.updated_at
    }));

    res.json({
      success: true,
      data: { quizzes },
      message: 'Quizzes retrieved successfully'
    });

  } catch (error) {
    console.error('Get quizzes error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Get single quiz
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'SELECT id, title, description, questions, settings, is_published, created_at, updated_at FROM quizzes WHERE id = $1 AND teacher_id = $2',
      [id, req.teacher.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Quiz not found'
      });
    }

    const quiz = result.rows[0];

    res.json({
      success: true,
      data: {
        quiz: {
          id: quiz.id,
          title: quiz.title,
          description: quiz.description,
          questions: quiz.questions,
          settings: quiz.settings,
          is_published: quiz.is_published,
          questions_count: quiz.questions.length,
          created_at: quiz.created_at,
          updated_at: quiz.updated_at
        }
      },
      message: 'Quiz retrieved successfully'
    });

  } catch (error) {
    console.error('Get quiz error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Update quiz
router.put('/:id', [
  body('title').optional().trim().isLength({ min: 1, max: 255 }),
  body('description').optional().trim(),
  body('questions').optional().isArray({ min: 1 }),
  body('settings').optional().isObject()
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

    const { id } = req.params;
    const updates = req.body;

    // Check if quiz exists and belongs to teacher
    const existingQuiz = await pool.query(
      'SELECT id FROM quizzes WHERE id = $1 AND teacher_id = $2',
      [id, req.teacher.id]
    );

    if (existingQuiz.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Quiz not found'
      });
    }

    // Build dynamic update query
    const updateFields = [];
    const values = [];
    let paramCount = 1;

    if (updates.title) {
      updateFields.push(`title = $${paramCount++}`);
      values.push(updates.title);
    }
    if (updates.description !== undefined) {
      updateFields.push(`description = $${paramCount++}`);
      values.push(updates.description);
    }
    if (updates.questions) {
      updateFields.push(`questions = $${paramCount++}`);
      values.push(JSON.stringify(updates.questions));
    }
    if (updates.settings) {
      updateFields.push(`settings = $${paramCount++}`);
      values.push(JSON.stringify(updates.settings));
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No valid fields to update'
      });
    }

    updateFields.push(`updated_at = NOW()`);
    values.push(id);

    const result = await pool.query(
      `UPDATE quizzes SET ${updateFields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    const quiz = result.rows[0];

    res.json({
      success: true,
      data: {
        quiz: {
          id: quiz.id,
          title: quiz.title,
          description: quiz.description,
          questions: quiz.questions,
          settings: quiz.settings,
          is_published: quiz.is_published,
          created_at: quiz.created_at,
          updated_at: quiz.updated_at
        }
      },
      message: 'Quiz updated successfully'
    });

  } catch (error) {
    console.error('Update quiz error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Delete quiz
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM quizzes WHERE id = $1 AND teacher_id = $2 RETURNING id',
      [id, req.teacher.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Quiz not found'
      });
    }

    res.json({
      success: true,
      message: 'Quiz deleted successfully'
    });

  } catch (error) {
    console.error('Delete quiz error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

module.exports = router;



