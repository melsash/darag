const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Mock data storage
let gameSessions = {};
let students = {};

// Mock student data
const mockStudents = {
  '7771234567': {
    id: 'student_1',
    daraId: '7771234567',
    firstName: 'Студент',
    lastName: 'Тестовый',
    dateOfBirth: '2010-01-01',
    gender: 'male',
    school: 'Тестовая школа',
    phoneNumber: '7771234567',
    passcode: '1234',
    thinkingStyle: {
      creative: 2,
      analytical: 3,
      practical: 2,
      philosophical: 3,
      dominantStyle: 'analytical',
      avatarType: 'logical-explorer'
    },
    avatar: 'logical-explorer',
    coins: 0,
    quizHistory: [],
    createdAt: new Date().toISOString(),
    lastActiveAt: new Date().toISOString()
  }
};

// Game sessions endpoint
app.post('/game/sessions', (req, res) => {
  const { quizId, quizTitle } = req.body;
  const gamePin = Math.floor(100000 + Math.random() * 900000).toString();
  
  gameSessions[gamePin] = {
    pin: gamePin,
    quizId,
    quizTitle,
    status: 'waiting',
    participants: [],
    players: [],
    createdAt: new Date().toISOString()
  };
  
  console.log(`Created game session: ${gamePin}`);
  res.json({ gamePin, status: 'created' });
});

// Join game with Dara ID endpoint
app.post('/game/join-dara-id', (req, res) => {
  const { gamePin, daraId, passcode } = req.body;
  
  console.log(`🎮 Join request: PIN=${gamePin}, DaraID=${daraId}, Passcode=${passcode}`);
  console.log(`📊 Available games:`, Object.keys(gameSessions));
  
  // Check if game exists
  if (!gameSessions[gamePin]) {
    console.log(`❌ Game ${gamePin} not found`);
    return res.status(404).json({ error: 'Game not found' });
  }
  
  // Check if game has started
  if (gameSessions[gamePin].status !== 'waiting') {
    return res.status(400).json({ error: 'Game has already started' });
  }
  
  // Authenticate student
  const student = mockStudents[daraId];
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }
  
  if (student.passcode !== passcode) {
    return res.status(401).json({ error: 'Invalid passcode' });
  }
  
  // Check if student already joined
  const existingParticipant = gameSessions[gamePin].participants.find(p => p.daraId === daraId);
  if (existingParticipant) {
    // Update existing participant
    existingParticipant.status = 'online';
    existingParticipant.lastSeen = new Date().toISOString();
    
    return res.json({
      success: true,
      participantId: existingParticipant.participantId,
      firstName: student.firstName,
      lastName: student.lastName,
      avatarUrl: getAvatarUrl(student.avatar),
      daraId: student.daraId,
      status: 'reconnected'
    });
  }
  
  // Add new participant
  const participantId = `participant_${Date.now()}`;
  const participant = {
    participantId,
    daraId: student.daraId,
    firstName: student.firstName,
    lastName: student.lastName,
    avatarUrl: getAvatarUrl(student.avatar),
    status: 'online',
    joinedAt: new Date().toISOString(),
    lastSeen: new Date().toISOString()
  };
  
  gameSessions[gamePin].participants.push(participant);
  gameSessions[gamePin].players.push(participant);
  
  console.log(`Student joined: ${student.firstName} ${student.lastName}`);
  
  res.json({
    success: true,
    participantId,
    firstName: student.firstName,
    lastName: student.lastName,
    avatarUrl: getAvatarUrl(student.avatar),
    daraId: student.daraId,
    status: 'joined'
  });
});

// Get game participants endpoint
app.get('/game/participants/:pin', (req, res) => {
  const { pin } = req.params;
  
  if (!gameSessions[pin]) {
    return res.status(404).json({ error: 'Game not found' });
  }
  
  res.json({
    participants: gameSessions[pin].participants.map(p => ({
      participantId: p.participantId,
      firstName: p.firstName,
      lastName: p.lastName,
      avatarUrl: p.avatarUrl,
      daraId: p.daraId,
      status: p.status
    }))
  });
});

// Check game by PIN endpoint
app.get('/game/check/:pin', (req, res) => {
  const { pin } = req.params;
  
  console.log(`🔍 Game check request: PIN=${pin}`);
  console.log(`📊 Available games:`, Object.keys(gameSessions));
  
  if (!gameSessions[pin]) {
    console.log(`❌ Game ${pin} not found`);
    return res.json({
      exists: false,
      gamePin: pin,
      status: 'not_found'
    });
  }
  
  console.log(`✅ Game ${pin} found`);
  res.json({
    exists: true,
    gamePin: pin,
    status: gameSessions[pin].status
  });
});

// Get avatar URL helper
function getAvatarUrl(avatarType) {
  const avatarMap = {
    'creative-dreamer': '🎨',
    'logical-explorer': '🔬',
    'practical-experimenter': '🔧',
    'philosopher-thinker': '🤔'
  };
  return avatarMap[avatarType] || '❓';
}

// Additional endpoints for compatibility
app.post('/game/create', (req, res) => {
  const { quizId, quizTitle } = req.body;
  const gamePin = Math.floor(100000 + Math.random() * 900000).toString();
  
  gameSessions[gamePin] = {
    pin: gamePin,
    quizId,
    quizTitle,
    status: 'waiting',
    participants: [],
    players: [],
    createdAt: new Date().toISOString()
  };
  
  console.log(`Created game: ${gamePin}`);
  res.json({ success: true, gamePin, status: 'created' });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Auth endpoints (mock)
app.post('/auth/signup', (req, res) => {
  res.json({ success: true, message: 'User registered successfully' });
});

app.post('/auth/reconfirm-email', (req, res) => {
  res.json({ success: true, message: 'Email confirmation sent' });
});

app.get('/auth/profile', (req, res) => {
  res.json({ 
    success: true, 
    data: { 
      id: 'teacher_1', 
      email: 'teacher@example.com', 
      name: 'Test Teacher' 
    } 
  });
});

// Quiz endpoints (mock)
app.post('/quiz/save', (req, res) => {
  res.json({ success: true, message: 'Quiz saved successfully' });
});

app.get('/quiz/list', (req, res) => {
  res.json({ success: true, data: [] });
});

app.delete('/quiz/delete/:id', (req, res) => {
  res.json({ success: true, message: 'Quiz deleted successfully' });
});

app.put('/quiz/update/:id', (req, res) => {
  res.json({ success: true, message: 'Quiz updated successfully' });
});

app.post('/quiz/session/save', (req, res) => {
  res.json({ success: true, message: 'Game session saved successfully' });
});

app.get('/quiz/sessions', (req, res) => {
  res.json({ success: true, data: [] });
});

app.post('/quiz/upload-image', (req, res) => {
  res.json({ success: true, data: { url: 'https://example.com/image.jpg' } });
});

// Student endpoints (mock)
app.post('/student/auth', (req, res) => {
  res.json({ success: true, message: 'Student authenticated successfully' });
});

app.post('/student/register', (req, res) => {
  res.json({ success: true, message: 'Student registered successfully' });
});

app.get('/student/profile/:daraId', (req, res) => {
  const { daraId } = req.params;
  const student = mockStudents[daraId];
  if (student) {
    res.json({ success: true, data: student });
  } else {
    res.status(404).json({ success: false, error: 'Student not found' });
  }
});

// Game management endpoints (mock)
app.get('/game/:id', (req, res) => {
  res.json({ success: true, data: { id: req.params.id, status: 'waiting' } });
});

app.post('/game/:id/start', (req, res) => {
  res.json({ success: true, message: 'Game started successfully' });
});

app.post('/game/:id/start-question', (req, res) => {
  res.json({ success: true, message: 'Question started successfully' });
});

app.post('/game/:id/answer', (req, res) => {
  res.json({ success: true, message: 'Answer submitted successfully' });
});

app.get('/game/:id/question/:questionIndex/results', (req, res) => {
  res.json({ success: true, data: { results: [] } });
});

app.post('/game/:id/next', (req, res) => {
  res.json({ success: true, message: 'Next question started' });
});

app.post('/game/:id/phase', (req, res) => {
  res.json({ success: true, message: 'Game phase updated' });
});

app.post('/game/:id/end', (req, res) => {
  res.json({ success: true, message: 'Game ended successfully' });
});

app.post('/game/:id/finish', (req, res) => {
  res.json({ success: true, message: 'Game finished successfully' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Mock API server running on http://localhost:${PORT}`);
  console.log(`📝 Available endpoints:`);
  console.log(`   POST /game/sessions - Create game session`);
  console.log(`   POST /game/join-dara-id - Join game with Dara ID`);
  console.log(`   GET /game/participants/:pin - Get game participants`);
  console.log(`   GET /game/check/:pin - Check game by PIN`);
  console.log(`   GET /health - Health check`);
  console.log(`\n🎮 Test with:`);
  console.log(`   Dara ID: 7771234567`);
  console.log(`   Passcode: 1234`);
});
