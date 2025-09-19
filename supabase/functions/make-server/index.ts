import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";

const app = new Hono();

// Enable CORS
app.use('*', cors({
  origin: "*",
  allowHeaders: ["Content-Type", "Authorization", "apikey"],
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
}));

// Health check
app.get("/", (c) => {
  return c.json({ message: 'DaraGame API Server Running!' });
});

// Game sessions
app.post('/game/sessions', async (c) => {
  try {
    const { quizId, teacherId } = await c.req.json();
    
    const gamePin = Math.floor(100000 + Math.random() * 900000).toString();
    
    return c.json({
      success: true,
      data: {
        gamePin,
        status: 'created',
        message: 'Game session created successfully'
      }
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to create game session',
      message: error.message
    }, 500);
  }
});

// Join game with Dara ID
app.post('/game/join-dara-id', async (c) => {
  try {
    const { gamePin, daraId, passcode } = await c.req.json();
    
    // Mock student data
    const mockStudents = {
      '7771234567': {
        daraId: '7771234567',
        passcode: '1234',
        firstName: 'Студент',
        lastName: 'Тестовый',
        avatarType: 'creative_dreamer',
        avatarUrl: '🎨',
        school: 'Тестовая школа',
        phone: '+77771234567'
      }
    };
    
    const student = mockStudents[daraId];
    if (!student) {
      return c.json({
        success: false,
        error: 'Student not found',
        message: 'Dara ID не найден'
      }, 404);
    }
    
    if (student.passcode !== passcode) {
      return c.json({
        success: false,
        error: 'Invalid passcode',
        message: 'Неверный пароль'
      }, 401);
    }
    
    const participantId = `participant_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    return c.json({
      success: true,
      data: {
        participantId,
        firstName: student.firstName,
        lastName: student.lastName,
        avatarUrl: student.avatarUrl,
        avatarType: student.avatarType,
        status: 'connected',
        message: 'Successfully joined the game'
      }
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to join game',
      message: error.message
    }, 500);
  }
});

// Get participants
app.get('/game/participants/:pin', async (c) => {
  try {
    const pin = c.req.param('pin');
    
    const participants = [
      {
        participantId: 'participant_1',
        daraId: '7771234567',
        firstName: 'Студент',
        lastName: 'Тестовый',
        avatarUrl: '🎨',
        avatarType: 'creative_dreamer',
        status: 'connected',
        joinedAt: new Date().toISOString()
      }
    ];
    
    return c.json({
      success: true,
      data: {
        participants,
        gamePin: pin,
        totalParticipants: participants.length
      }
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to get participants',
      message: error.message
    }, 500);
  }
});

// Check game
app.get('/game/check/:pin', async (c) => {
  try {
    const pin = c.req.param('pin');
    
    return c.json({
      success: true,
      data: {
        gamePin: pin,
        exists: true,
        status: 'waiting',
        message: 'Game exists and is waiting for participants'
      }
    });
  } catch (error) {
    return c.json({
      success: false,
      error: 'Failed to check game',
      message: error.message
    }, 500);
  }
});

Deno.serve(app.fetch);