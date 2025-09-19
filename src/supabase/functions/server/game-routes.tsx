import { Hono } from "npm:hono";
import { createClient } from "npm:@supabase/supabase-js@2.47.10";
import * as kv from "./kv_store.tsx";
import { 
  broadcastPlayerJoined, 
  broadcastPlayerLeft, 
  broadcastGameStarted, 
  broadcastQuestionStarted, 
  broadcastAnswerSubmitted, 
  broadcastQuestionEnded, 
  broadcastNextQuestion, 
  broadcastGameEnded, 
  broadcastPhaseChanged,
  broadcastParticipantJoined,
  broadcastParticipantUpdated,
  broadcastParticipantLeft
} from "./websocket-server.tsx";
import { sendGameNotification } from "./notifications-routes.tsx";

const gameRoutes = new Hono();

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

// Generate unique game PIN
function generateGamePin(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Create a new game session
gameRoutes.post('/create', async (c) => {
  try {
    const authHeader = c.req.header('Authorization');
    console.log('Auth header received for game creation:', authHeader ? 'present' : 'missing');
    
    const accessToken = authHeader?.split(' ')[1];
    
    if (!accessToken) {
      console.error('No access token provided for game creation');
      return c.json({ success: false, error: 'No authorization token provided' }, 401);
    }

    console.log('Attempting to authenticate user with token for game creation...');
    
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (authError) {
      console.error('Auth error during game creation:', authError);
      return c.json({ success: false, error: `Authentication failed: ${authError.message}` }, 401);
    }
    
    if (!user?.id) {
      console.error('No user ID found in token');
      return c.json({ success: false, error: 'Invalid user token' }, 401);
    }

    console.log(`Creating game for user: ${user.id}`);
    

    const { quizId, quizTitle, questions } = await c.req.json();
    
    if (!quizId || !quizTitle || !questions) {
      return c.json({ success: false, error: 'Missing required fields' }, 400);
    }

    const gamePin = generateGamePin();
    const gameId = `game_${gamePin}`;
    
    const gameSession = {
      id: gameId,
      pin: gamePin,
      hostId: user.id,
      quizId,
      quizTitle,
      questions,
      players: [],
      status: 'waiting', // waiting, playing, finished
      currentQuestion: 0,
      currentPhase: 'waiting', // waiting, question, leaderboard
      questionStartTime: null,
      questionTimeLimit: null,
      questionTimeRemaining: null,
      createdAt: new Date().toISOString(),
      startedAt: null,
      finishedAt: null
    };

    await kv.set(gameId, gameSession);
    await kv.set(`pin_${gamePin}`, gameId); // For quick PIN lookup

    console.log(`Game session created: ${gameId} with PIN: ${gamePin}`);

    return c.json({ 
      success: true, 
      data: { 
        gameId, 
        gamePin, 
        gameSession 
      } 
    });
  } catch (error) {
    console.error('Error creating game session:', error);
    return c.json({ success: false, error: 'Failed to create game session' }, 500);
  }
});

// Join a game with PIN
gameRoutes.post('/join', async (c) => {
  try {
    const { gamePin, playerName, playerAvatar } = await c.req.json();
    
    if (!gamePin || !playerName) {
      return c.json({ success: false, error: 'Game PIN and player name are required' }, 400);
    }

    // Find game by PIN
    const gameId = await kv.get(`pin_${gamePin}`);
    if (!gameId) {
      return c.json({ success: false, error: 'Game not found' }, 404);
    }

    const gameSession = await kv.get(gameId);
    if (!gameSession) {
      return c.json({ success: false, error: 'Game session not found' }, 404);
    }

    if (gameSession.status !== 'waiting') {
      return c.json({ success: false, error: 'Game has already started' }, 400);
    }

    // Check if player name already exists
    const existingPlayer = gameSession.players.find((p: any) => p.nickname?.toLowerCase() === playerName.toLowerCase() || p.name?.toLowerCase() === playerName.toLowerCase());
    if (existingPlayer) {
      return c.json({ success: false, error: 'Player name already taken' }, 400);
    }

    const player = {
      id: `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      nickname: playerName, // Use nickname for consistency with frontend
      name: playerName,     // Keep name for backward compatibility
      avatar: playerAvatar || '🎮',
      score: 0,
      correctAnswers: 0,
      totalAnswers: 0,
      averageTime: 0,
      streak: 0,
      joinedAt: Date.now(), // Use timestamp for easier handling
      isOnline: true
    };

    gameSession.players.push(player);
    await kv.set(gameId, gameSession);

    // Broadcast player joined event
    await broadcastPlayerJoined(gameId, {
      ...player,
      playersCount: gameSession.players.length
    });

    // Send notification to host
    await sendGameNotification(
      gameId,
      'player_joined',
      'New Player Joined',
      `${playerName} joined the game`,
      { playerName, playerAvatar: player.avatar }
    );

    console.log(`Player ${playerName} joined game ${gamePin}`);

    return c.json({ 
      success: true, 
      data: { 
        player,
        gameSession: {
          id: gameSession.id,
          pin: gameSession.pin,
          quizId: gameSession.quizId,
          quizTitle: gameSession.quizTitle,
          status: gameSession.status,
          playersCount: gameSession.players.length,
          questionsCount: gameSession.questions?.length || 0,
          questions: gameSession.questions || [],
          currentQuestion: gameSession.currentQuestion || 0
        }
      } 
    });
  } catch (error) {
    console.error('Error joining game:', error);
    return c.json({ success: false, error: 'Failed to join game' }, 500);
  }
});

// Join game with Dara ID (new enhanced endpoint)
gameRoutes.post('/join-dara-id', async (c) => {
  try {
    const { gamePin, daraId, passcode } = await c.req.json();
    
    if (!gamePin || !daraId || !passcode) {
      return c.json({ 
        success: false, 
        error: 'Game PIN, Dara ID, and passcode are required' 
      }, 400);
    }

    // Normalize Dara ID (phone number)
    const normalizedDaraId = daraId.replace(/\D/g, '');
    
    // Validate Dara ID format (should be 10 digits for Kazakhstan)
    if (!/^\d{10}$/.test(normalizedDaraId)) {
      return c.json({ 
        success: false, 
        error: 'Invalid Dara ID format' 
      }, 400);
    }

    // Find game by PIN
    const gameId = await kv.get(`pin_${gamePin}`);
    if (!gameId) {
      return c.json({ 
        success: false, 
        error: 'Game not found' 
      }, 404);
    }

    const gameSession = await kv.get(gameId);
    if (!gameSession) {
      return c.json({ 
        success: false, 
        error: 'Game session not found' 
      }, 404);
    }

    // Check game status
    if (gameSession.status !== 'waiting') {
      return c.json({ 
        success: false, 
        error: 'Game has already started' 
      }, 423);
    }

    // For now, we'll simulate student data
    // In a real app, this would query the database
    const studentData = {
      firstName: 'Студент',
      lastName: 'Тестовый',
      passcode: passcode,
      avatar: 'logical-explorer',
      thinkingStyle: {
        avatarType: 'logical-explorer'
      }
    };

    // For demo purposes, accept any passcode
    // In real app, verify passcode from database
    console.log('🔐 Student authentication:', { daraId: normalizedDaraId, passcode });

    // Check if student is already in this session
    const existingParticipant = gameSession.participants?.find((p: any) => p.daraId === normalizedDaraId);
    
    if (existingParticipant) {
      // Update existing participant status
      existingParticipant.status = 'connected';
      existingParticipant.lastSeenAt = new Date().toISOString();
      existingParticipant.rejoin = true;
      
      // Also update in players array for backward compatibility
      const existingPlayer = gameSession.players?.find((p: any) => p.participantId === existingParticipant.id);
      if (existingPlayer) {
        existingPlayer.isOnline = true;
        existingPlayer.status = 'reconnected';
      }
      
      await kv.set(gameId, gameSession);
      
      // Broadcast participant updated event
      await broadcastParticipantUpdated(gameId, {
        participantId: existingParticipant.id,
        firstName: existingParticipant.firstName,
        lastName: existingParticipant.lastName,
        avatarUrl: existingParticipant.avatarUrl,
        daraId: normalizedDaraId,
        status: 'reconnected',
        rejoin: true,
        playersCount: gameSession.participants?.length || 0
      });

      return c.json({ 
        success: true, 
        data: { 
          participantId: existingParticipant.id,
          firstName: existingParticipant.firstName,
          lastName: existingParticipant.lastName,
          avatarUrl: existingParticipant.avatarUrl,
          rejoin: true,
          gameSession: {
            id: gameSession.id,
            pin: gameSession.pin,
            quizId: gameSession.quizId,
            quizTitle: gameSession.quizTitle,
            status: gameSession.status,
            playersCount: gameSession.participants?.length || 0,
            questionsCount: gameSession.questions?.length || 0,
            questions: gameSession.questions || [],
            currentQuestion: gameSession.currentQuestion || 0
          }
        } 
      });
    }

    // Create new participant
    const participant = {
      id: `participant_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      daraId: normalizedDaraId,
      firstName: studentData.firstName,
      lastName: studentData.lastName,
      avatarUrl: getAvatarUrl(studentData.avatar || studentData.thinkingStyle?.avatarType),
      thinkingStyle: studentData.thinkingStyle,
      status: 'connected',
      joinedAt: new Date().toISOString(),
      lastSeenAt: new Date().toISOString(),
      rejoin: false
    };

    // Initialize participants array if it doesn't exist
    if (!gameSession.participants) {
      gameSession.participants = [];
    }
    
    // Also initialize players array for backward compatibility
    if (!gameSession.players) {
      gameSession.players = [];
    }

    gameSession.participants.push(participant);
    
    // Also add to players array for backward compatibility
    const player = {
      id: participant.id,
      nickname: `${participant.firstName} ${participant.lastName}`,
      name: `${participant.firstName} ${participant.lastName}`,
      avatar: participant.avatarUrl,
      score: 0,
      correctAnswers: 0,
      totalAnswers: 0,
      averageTime: 0,
      streak: 0,
      joinedAt: Date.now(),
      isOnline: true,
      // Enhanced fields
      firstName: participant.firstName,
      lastName: participant.lastName,
      avatarUrl: participant.avatarUrl,
      daraId: participant.daraId,
      status: participant.status,
      participantId: participant.id
    };
    
    gameSession.players.push(player);
    await kv.set(gameId, gameSession);

    // Broadcast participant joined event
    await broadcastParticipantJoined(gameId, {
      participantId: participant.id,
      firstName: participant.firstName,
      lastName: participant.lastName,
      avatarUrl: participant.avatarUrl,
      daraId: normalizedDaraId,
      status: 'connected',
      rejoin: false,
      playersCount: gameSession.participants.length
    });

    // Send notification to host
    await sendGameNotification(
      gameId,
      'participant_joined',
      'New Student Joined',
      `${participant.firstName} ${participant.lastName} joined the game`,
      { 
        participantId: participant.id,
        firstName: participant.firstName,
        lastName: participant.lastName,
        avatarUrl: participant.avatarUrl
      }
    );

    console.log(`Student ${participant.firstName} ${participant.lastName} (Dara ID: ${normalizedDaraId}) joined game ${gamePin}`);

    return c.json({ 
      success: true, 
      data: { 
        participantId: participant.id,
        firstName: participant.firstName,
        lastName: participant.lastName,
        avatarUrl: participant.avatarUrl,
        rejoin: false,
        gameSession: {
          id: gameSession.id,
          pin: gameSession.pin,
          quizId: gameSession.quizId,
          quizTitle: gameSession.quizTitle,
          status: gameSession.status,
          playersCount: gameSession.participants.length,
          questionsCount: gameSession.questions?.length || 0,
          questions: gameSession.questions || [],
          currentQuestion: gameSession.currentQuestion || 0
        }
      } 
    });
  } catch (error) {
    console.error('Error joining game with Dara ID:', error);
    return c.json({ 
      success: false, 
      error: 'Failed to join game' 
    }, 500);
  }
});

// Get participants for a game session
gameRoutes.get('/participants/:pin', async (c) => {
  try {
    const gamePin = c.req.param('pin');
    
    if (!gamePin) {
      return c.json({ 
        success: false, 
        error: 'Game PIN is required' 
      }, 400);
    }

    // Find game by PIN
    const gameId = await kv.get(`pin_${gamePin}`);
    if (!gameId) {
      return c.json({ 
        success: false, 
        error: 'Game not found' 
      }, 404);
    }

    const gameSession = await kv.get(gameId);
    if (!gameSession) {
      return c.json({ 
        success: false, 
        error: 'Game session not found' 
      }, 404);
    }

    // Return participants list
    const participants = gameSession.participants || [];
    
    return c.json({ 
      success: true, 
      data: participants.map((p: any) => ({
        participantId: p.id,
        firstName: p.firstName,
        lastName: p.lastName,
        avatarUrl: p.avatarUrl,
        daraId: p.daraId,
        status: p.status,
        joinedAt: p.joinedAt,
        lastSeenAt: p.lastSeenAt
      }))
    });
  } catch (error) {
    console.error('Error getting participants:', error);
    return c.json({ 
      success: false, 
      error: 'Failed to get participants' 
    }, 500);
  }
});

// Helper function to get avatar URL
function getAvatarUrl(avatarType: string): string {
  const avatarMap: Record<string, string> = {
    'creative-dreamer': '🎨',
    'logical-explorer': '🔬',
    'practical-experimenter': '🔧',
    'philosopher-thinker': '🤔'
  };
  
  return avatarMap[avatarType] || '🎮';
}

// Get game session details (for both host and players)
gameRoutes.get('/:gameId', async (c) => {
  try {
    const gameId = c.req.param('gameId');
    
    if (!gameId) {
      return c.json({ success: false, error: 'Game ID is required' }, 400);
    }

    const gameSession = await kv.get(gameId);
    if (!gameSession) {
      return c.json({ success: false, error: 'Game session not found' }, 404);
    }

    // Data integrity check - ensure questions array is valid
    if (!gameSession.questions || !Array.isArray(gameSession.questions) || gameSession.questions.length === 0) {
      console.error(`🚨 Game ${gameId} has invalid questions data:`, {
        hasQuestions: !!gameSession.questions,
        isArray: Array.isArray(gameSession.questions),
        length: gameSession.questions?.length || 0
      });
      
      // Return error to force client to handle this gracefully
      return c.json({ 
        success: false, 
        error: 'Game session has invalid question data' 
      }, 500);
    }

    // Validate current question index
    if (gameSession.currentQuestion < 0 || gameSession.currentQuestion >= gameSession.questions.length) {
      console.warn(`🚨 Game ${gameId} has invalid currentQuestion index:`, {
        currentQuestion: gameSession.currentQuestion,
        totalQuestions: gameSession.questions.length
      });
      
      // Auto-correct the current question index
      gameSession.currentQuestion = Math.max(0, Math.min(gameSession.currentQuestion, gameSession.questions.length - 1));
      await kv.set(gameId, gameSession);
    }

    // Validate question data integrity
    const currentQuestionIndex = gameSession.currentQuestion || 0;
    const currentQuestionData = gameSession.questions[currentQuestionIndex];
    
    if (gameSession.status === 'playing' && currentQuestionData) {
      // Ensure current question has valid structure
      if (!currentQuestionData.text || 
          !currentQuestionData.answers || 
          !Array.isArray(currentQuestionData.answers) || 
          currentQuestionData.answers.length < 2 ||
          typeof currentQuestionData.correctIndex !== 'number' ||
          currentQuestionData.correctIndex < 0 ||
          currentQuestionData.correctIndex >= currentQuestionData.answers.length) {
        
        console.error(`🚨 Game ${gameId} current question ${currentQuestionIndex} has invalid data:`, {
          hasText: !!currentQuestionData.text,
          hasAnswers: !!currentQuestionData.answers,
          answersLength: currentQuestionData.answers?.length || 0,
          correctIndex: currentQuestionData.correctIndex
        });
        
        // For now, we'll still return the data but flag it
        // In future, we might want to skip to next question or end game
      }
    }

    // Calculate real-time remaining time if question is active
    if (gameSession.questionStartTime && gameSession.questionTimeLimit && gameSession.currentPhase === 'question') {
      const now = new Date();
      const questionStart = new Date(gameSession.questionStartTime);
      const elapsedSeconds = Math.floor((now.getTime() - questionStart.getTime()) / 1000);
      const remainingTime = Math.max(0, gameSession.questionTimeLimit - elapsedSeconds);
      
      gameSession.questionTimeRemaining = remainingTime;
      
      // Auto-advance to leaderboard phase if time is up (with 1 second buffer for network latency)
      if (remainingTime <= 1 && gameSession.currentPhase === 'question') {
        gameSession.currentPhase = 'leaderboard';
        gameSession.questionTimeRemaining = 0;
        await kv.set(gameId, gameSession);
      }
    }

    return c.json({ success: true, data: gameSession });
  } catch (error) {
    console.error('Error getting game session:', error);
    return c.json({ success: false, error: 'Failed to get game session' }, 500);
  }
});

// Get game by PIN (for players)
gameRoutes.get('/pin/:gamePin', async (c) => {
  try {
    const gamePin = c.req.param('gamePin');
    
    if (!gamePin) {
      return c.json({ success: false, error: 'Game PIN is required' }, 400);
    }

    const gameId = await kv.get(`pin_${gamePin}`);
    if (!gameId) {
      return c.json({ success: false, error: 'Game not found' }, 404);
    }

    const gameSession = await kv.get(gameId);
    if (!gameSession) {
      return c.json({ success: false, error: 'Game session not found' }, 404);
    }

    // Return limited info for players
    return c.json({ 
      success: true, 
      data: {
        id: gameSession.id,
        pin: gameSession.pin,
        quizTitle: gameSession.quizTitle,
        status: gameSession.status,
        playersCount: gameSession.players.length,
        currentQuestion: gameSession.currentQuestion,
        totalQuestions: gameSession.questions?.length || 0
      }
    });
  } catch (error) {
    console.error('Error getting game by PIN:', error);
    return c.json({ success: false, error: 'Failed to get game' }, 500);
  }
});

// Start the game (host only)
gameRoutes.post('/:gameId/start', async (c) => {
  try {
    const authHeader = c.req.header('Authorization');
    console.log('Auth header received for game start:', authHeader ? 'present' : 'missing');
    
    const accessToken = authHeader?.split(' ')[1];
    
    if (!accessToken) {
      console.error('No access token provided for game start');
      return c.json({ success: false, error: 'No authorization token provided' }, 401);
    }

    console.log('Attempting to authenticate user with token for game start...');
    
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (authError) {
      console.error('Auth error during game start:', authError);
      return c.json({ success: false, error: `Authentication failed: ${authError.message}` }, 401);
    }
    
    if (!user?.id) {
      console.error('No user ID found in token for game start');
      return c.json({ success: false, error: 'Invalid user token' }, 401);
    }

    console.log(`Starting game for user: ${user.id}`);
    

    const gameId = c.req.param('gameId');
    const gameSession = await kv.get(gameId);
    
    if (!gameSession) {
      return c.json({ success: false, error: 'Game session not found' }, 404);
    }

    if (gameSession.hostId !== user.id) {
      return c.json({ success: false, error: 'Only the host can start the game' }, 403);
    }

    if (gameSession.status !== 'waiting') {
      return c.json({ success: false, error: 'Game has already started' }, 400);
    }

    if (!gameSession.players || gameSession.players.length === 0) {
      return c.json({ success: false, error: 'Cannot start game with no players' }, 400);
    }

    gameSession.status = 'playing';
    gameSession.startedAt = new Date().toISOString();
    gameSession.currentQuestion = 0;
    gameSession.currentPhase = 'question'; // Start with question phase
    
    // Initialize first question timing
    const firstQuestion = gameSession.questions[0];
    gameSession.questionStartTime = new Date().toISOString();
    gameSession.questionTimeLimit = firstQuestion?.timeLimit || 30;
    gameSession.questionTimeRemaining = gameSession.questionTimeLimit;

    await kv.set(gameId, gameSession);

    // Broadcast game started event
    await broadcastGameStarted(gameId, gameSession);

    // Send notification to all players
    await sendGameNotification(
      gameId,
      'game_started',
      'Game Started!',
      `The quiz "${gameSession.quizTitle}" has begun!`,
      { 
        quizTitle: gameSession.quizTitle,
        totalQuestions: gameSession.questions.length,
        playersCount: gameSession.players.length
      }
    );

    console.log(`Game ${gameId} started by host ${user.id}`);

    return c.json({ success: true, data: gameSession });
  } catch (error) {
    console.error('Error starting game:', error);
    return c.json({ success: false, error: 'Failed to start game' }, 500);
  }
});

// Submit answer (players only)
gameRoutes.post('/:gameId/answer', async (c) => {
  try {
    const gameId = c.req.param('gameId');
    const { playerId, questionIndex, answerIndex, timeToAnswer } = await c.req.json();
    
    if (!playerId || questionIndex === undefined || answerIndex === undefined) {
      return c.json({ success: false, error: 'Missing required fields' }, 400);
    }

    const gameSession = await kv.get(gameId);
    if (!gameSession) {
      return c.json({ success: false, error: 'Game session not found' }, 404);
    }

    // Handle finished games gracefully for answer submissions
    if (gameSession.status === 'finished') {
      console.log(`🏁 Answer submission to finished game ${gameId} by player ${playerId} - ignoring gracefully`);
      // Return success to avoid breaking student UI, but don't process the answer
      const player = gameSession.players.find((p: any) => p.id === playerId);
      return c.json({ 
        success: true, 
        data: { 
          points: 0,
          isCorrect: false,
          score: player?.score || 0,
          correctAnswers: player?.correctAnswers || 0,
          totalAnswers: player?.totalAnswers || 0,
          averageTime: player?.averageTime || 0,
          streak: player?.streak || 0,
          lastAnswerCorrect: false,
          gameFinished: true
        } 
      });
    }

    if (gameSession.status !== 'playing') {
      return c.json({ success: false, error: 'Game is not active' }, 400);
    }

    const player = gameSession.players.find((p: any) => p.id === playerId);
    if (!player) {
      return c.json({ success: false, error: 'Player not found' }, 404);
    }

    // Check if it's the current question
    if (questionIndex !== gameSession.currentQuestion) {
      console.log(`❌ Question mismatch: Player ${playerId} submitted answer for question ${questionIndex}, but current game question is ${gameSession.currentQuestion}, phase: ${gameSession.currentPhase}`);
      return c.json({ success: false, error: `Question mismatch: expected ${gameSession.currentQuestion}, got ${questionIndex}` }, 400);
    }
    
    console.log(`✅ Player ${playerId} answering question ${questionIndex} (current game question: ${gameSession.currentQuestion})`);

    const question = gameSession.questions[questionIndex];
    const isCorrect = answerIndex === question.correctIndex;
    
    // Calculate score based on correctness and speed
    let points = 0;
    if (isCorrect) {
      const timeBonus = Math.max(0, (question.timeLimit - (timeToAnswer || 30)) * 10);
      points = 500 + Math.floor(timeBonus);
      player.correctAnswers++;
      player.streak++;
    } else {
      player.streak = 0;
    }

    player.score += points;
    player.totalAnswers++;

    // Update average time
    if (player.totalAnswers > 0) {
      player.averageTime = ((player.averageTime * (player.totalAnswers - 1)) + (timeToAnswer || 30)) / player.totalAnswers;
    }

    // Check if player already answered this question
    if (player.hasAnswered) {
      console.log(`Player ${playerId} already answered question ${questionIndex}`);
      return c.json({ success: false, error: 'Answer already submitted for this question' }, 400);
    }

    // Mark player as answered
    player.hasAnswered = true;

    // Check if all players have answered
    const totalPlayers = gameSession.players.length;
    const answeredPlayers = gameSession.players.filter(p => p.hasAnswered).length;
    
    console.log(`Question ${questionIndex}: ${answeredPlayers}/${totalPlayers} players answered`);
    
    if (answeredPlayers >= totalPlayers && totalPlayers > 0) {
      // All players answered - automatically advance to leaderboard phase
      console.log(`All ${totalPlayers} players answered question ${questionIndex}, auto-advancing to leaderboard`);
      gameSession.currentPhase = 'leaderboard';
      gameSession.questionTimeRemaining = 0;
    }

    await kv.set(gameId, gameSession);

    console.log(`Player ${playerId} answered question ${questionIndex} in game ${gameId} (${answeredPlayers}/${totalPlayers} answered)`);

    return c.json({ 
      success: true, 
      data: { 
        points,
        isCorrect,
        score: player.score,
        correctAnswers: player.correctAnswers,
        totalAnswers: player.totalAnswers,
        averageTime: player.averageTime,
        streak: player.streak,
        lastAnswerCorrect: isCorrect
      } 
    });
  } catch (error) {
    console.error('Error submitting answer:', error);
    return c.json({ success: false, error: 'Failed to submit answer' }, 500);
  }
});

// Next question (host only)
gameRoutes.post('/:gameId/next', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ success: false, error: 'Unauthorized' }, 401);
    }

    const gameId = c.req.param('gameId');
    const gameSession = await kv.get(gameId);
    
    if (!gameSession) {
      return c.json({ success: false, error: 'Game session not found' }, 404);
    }

    if (gameSession.hostId !== user.id) {
      return c.json({ success: false, error: 'Only the host can advance questions' }, 403);
    }

    console.log(`🎯 Next question request for game ${gameId}: status=${gameSession.status}, phase=${gameSession.currentPhase}, currentQuestion=${gameSession.currentQuestion}/${gameSession.questions?.length || 0}`);
    
    // Handle finished games gracefully - return success with finished status
    if (gameSession.status === 'finished') {
      console.log(`🏁 Game ${gameId} is already finished, returning finished status`);
      return c.json({ 
        success: true, 
        data: {
          ...gameSession,
          status: 'finished',
          currentPhase: 'finished'
        }
      });
    }
    
    if (gameSession.status !== 'playing') {
      console.error(`❌ Game status check failed: expected 'playing', got '${gameSession.status}'`);
      return c.json({ success: false, error: `Game is not active (current status: ${gameSession.status})` }, 400);
    }

    const previousQuestion = gameSession.currentQuestion;
    gameSession.currentQuestion++;
    gameSession.currentPhase = 'question'; // Set to question phase for next question

    if (gameSession.currentQuestion >= gameSession.questions.length) {
      // Game finished
      gameSession.status = 'finished';
      gameSession.currentPhase = 'finished';
      gameSession.finishedAt = new Date().toISOString();
      gameSession.questionStartTime = null;
      gameSession.questionTimeLimit = null;
      gameSession.questionTimeRemaining = null;
      
      // Sort players by score
      gameSession.players.sort((a: any, b: any) => b.score - a.score);
    } else {
      // Initialize next question timing and reset answer flags
      const nextQuestion = gameSession.questions[gameSession.currentQuestion];
      gameSession.questionStartTime = new Date().toISOString();
      gameSession.questionTimeLimit = nextQuestion?.timeLimit || 30;
      gameSession.questionTimeRemaining = gameSession.questionTimeLimit;
      gameSession.currentPhase = 'question';
      
      // Reset hasAnswered flag for all players for new question
      gameSession.players.forEach(player => {
        player.hasAnswered = false;
      });
      
      console.log(`Question ${gameSession.currentQuestion} initialized, hasAnswered flags reset for ${gameSession.players.length} players`);
    }

    await kv.set(gameId, gameSession);

    console.log(`🎯 Game ${gameId} advanced from question ${previousQuestion} to question ${gameSession.currentQuestion}`);

    return c.json({ success: true, data: gameSession });
  } catch (error) {
    console.error('Error advancing question:', error);
    return c.json({ success: false, error: 'Failed to advance question' }, 500);
  }
});

// Get question results (host only)
gameRoutes.get('/:gameId/question/:questionIndex/results', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ success: false, error: 'Unauthorized' }, 401);
    }

    const gameId = c.req.param('gameId');
    const questionIndex = parseInt(c.req.param('questionIndex') || '0');
    
    const gameSession = await kv.get(gameId);
    if (!gameSession) {
      return c.json({ success: false, error: 'Game session not found' }, 404);
    }

    if (gameSession.hostId !== user.id) {
      return c.json({ success: false, error: 'Only the host can view results' }, 403);
    }

    // Return current player standings (sorted by score) with answer status
    const sortedPlayers = [...gameSession.players].sort((a: any, b: any) => b.score - a.score);

    return c.json({ 
      success: true, 
      data: { 
        players: sortedPlayers,
        questionIndex,
        totalQuestions: gameSession.questions.length,
        answeredCount: gameSession.players.filter(p => p.hasAnswered).length,
        totalPlayers: gameSession.players.length
      } 
    });
  } catch (error) {
    console.error('Error getting question results:', error);
    return c.json({ success: false, error: 'Failed to get question results' }, 500);
  }
});

// Start question with synchronized timing (host only)
gameRoutes.post('/:gameId/start-question', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      console.error('No access token provided for question start');
      return c.json({ success: false, error: 'No authorization token provided' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (authError) {
      console.error('Auth error during question start:', authError);
      return c.json({ success: false, error: `Authentication failed: ${authError.message}` }, 401);
    }
    
    if (!user?.id) {
      console.error('No user ID found in token for question start');
      return c.json({ success: false, error: 'Invalid user token' }, 401);
    }

    console.log(`Starting question for user: ${user.id}`);
    

    const gameId = c.req.param('gameId');
    const { questionIndex } = await c.req.json();
    
    const gameSession = await kv.get(gameId);
    
    if (!gameSession) {
      return c.json({ success: false, error: 'Game session not found' }, 404);
    }

    if (gameSession.hostId !== user.id) {
      return c.json({ success: false, error: 'Only the host can start questions' }, 403);
    }

    if (gameSession.status !== 'playing') {
      return c.json({ success: false, error: 'Game is not active' }, 400);
    }

    if (questionIndex < 0 || questionIndex >= gameSession.questions.length) {
      return c.json({ success: false, error: 'Invalid question index' }, 400);
    }

    // Set question timing
    const question = gameSession.questions[questionIndex];
    gameSession.currentQuestion = questionIndex;
    gameSession.currentPhase = 'question';
    gameSession.questionStartTime = new Date().toISOString();
    gameSession.questionTimeLimit = question?.timeLimit || 30;
    gameSession.questionTimeRemaining = gameSession.questionTimeLimit;
    
    // Reset hasAnswered flag for all players for new question
    gameSession.players.forEach(player => {
      player.hasAnswered = false;
    });

    await kv.set(gameId, gameSession);

    console.log(`Question ${questionIndex} started in game ${gameId} at ${gameSession.questionStartTime}`);

    return c.json({ success: true, data: gameSession });
  } catch (error) {
    console.error('Error starting question:', error);
    return c.json({ success: false, error: 'Failed to start question' }, 500);
  }
});

// Set game phase (host only) - for synchronizing UI state
gameRoutes.post('/:gameId/phase', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ success: false, error: 'Unauthorized' }, 401);
    }

    const gameId = c.req.param('gameId');
    const { phase } = await c.req.json();
    
    if (!phase || !['question', 'leaderboard', 'finished'].includes(phase)) {
      return c.json({ success: false, error: 'Invalid phase' }, 400);
    }

    const gameSession = await kv.get(gameId);
    
    if (!gameSession) {
      return c.json({ success: false, error: 'Game session not found' }, 404);
    }

    if (gameSession.hostId !== user.id) {
      return c.json({ success: false, error: 'Only the host can change phase' }, 403);
    }

    if (gameSession.status !== 'playing') {
      return c.json({ success: false, error: 'Game is not active' }, 400);
    }

    gameSession.currentPhase = phase;
    await kv.set(gameId, gameSession);

    console.log(`Game ${gameId} phase changed to ${phase} by host ${user.id}`);

    return c.json({ success: true, data: gameSession });
  } catch (error) {
    console.error('Error changing game phase:', error);
    return c.json({ success: false, error: 'Failed to change game phase' }, 500);
  }
});

// End game (host only)
gameRoutes.post('/:gameId/end', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ success: false, error: 'Unauthorized' }, 401);
    }

    const gameId = c.req.param('gameId');
    const gameSession = await kv.get(gameId);
    
    if (!gameSession) {
      return c.json({ success: false, error: 'Game session not found' }, 404);
    }

    if (gameSession.hostId !== user.id) {
      return c.json({ success: false, error: 'Only the host can end the game' }, 403);
    }

    gameSession.status = 'finished';
    gameSession.currentPhase = 'finished';
    gameSession.finishedAt = new Date().toISOString();
    
    // Sort players by score
    gameSession.players.sort((a: any, b: any) => b.score - a.score);

    await kv.set(gameId, gameSession);

    console.log(`Game ${gameId} ended by host ${user.id}`);

    return c.json({ success: true, data: gameSession });
  } catch (error) {
    console.error('Error ending game:', error);
    return c.json({ success: false, error: 'Failed to end game' }, 500);
  }
});

// Finish game with animation trigger (host only)
gameRoutes.post('/:gameId/finish', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ success: false, error: 'Unauthorized' }, 401);
    }

    const gameId = c.req.param('gameId');
    const gameSession = await kv.get(gameId);
    
    if (!gameSession) {
      return c.json({ success: false, error: 'Game session not found' }, 404);
    }

    if (gameSession.hostId !== user.id) {
      return c.json({ success: false, error: 'Only the host can finish the game' }, 403);
    }

    // Set status to finished to trigger client-side animation
    gameSession.status = 'finished';
    gameSession.currentPhase = 'finished';
    gameSession.finishedAt = new Date().toISOString();
    gameSession.questionStartTime = null;
    gameSession.questionTimeLimit = null;
    gameSession.questionTimeRemaining = null;
    
    // Final sort of players by score
    gameSession.players.sort((a: any, b: any) => b.score - a.score);

    await kv.set(gameId, gameSession);

    console.log(`Game ${gameId} finished by host ${user.id} with animation trigger`);

    return c.json({ success: true, data: gameSession });
  } catch (error) {
    console.error('Error finishing game:', error);
    return c.json({ success: false, error: 'Failed to finish game' }, 500);
  }
});

export default gameRoutes;