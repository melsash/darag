# DaraGame Quiz Platform - Backend API Documentation

## Overview

The DaraGame Quiz Platform backend is built using Supabase Edge Functions with Hono framework, providing a comprehensive API for managing quizzes, game sessions, real-time communication, analytics, and notifications.

## Architecture

- **Framework**: Hono (Deno runtime)
- **Database**: Supabase PostgreSQL with KV store
- **Authentication**: Supabase Auth
- **Real-time**: WebSocket connections
- **Storage**: Supabase Storage for images
- **Deployment**: Supabase Edge Functions

## API Endpoints

### Base URL
```
https://rginswwnhwklgogthjnr.supabase.co/functions/v1/make-server-cada28c1
```

### Authentication Endpoints

#### POST /auth/signup
Register a new teacher account.

**Request Body:**
```json
{
  "email": "teacher@example.com",
  "password": "password123",
  "name": "John Doe",
  "school": "Example School"
}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "id": "user_id",
    "email": "teacher@example.com",
    "name": "John Doe",
    "school": "Example School"
  }
}
```

#### GET /auth/profile
Get teacher profile information.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "user": {
    "id": "user_id",
    "email": "teacher@example.com",
    "name": "John Doe",
    "school": "Example School",
    "totalQuizzes": 5,
    "totalSessions": 12
  }
}
```

#### POST /auth/reconfirm-email
Reconfirm email for existing users.

**Request Body:**
```json
{
  "email": "teacher@example.com"
}
```

### Quiz Management Endpoints

#### POST /quiz/save
Save a new quiz.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "title": "Math Quiz",
  "description": "Basic math questions",
  "questions": [
    {
      "text": "What is 2 + 2?",
      "answers": ["3", "4", "5", "6"],
      "correctIndex": 1,
      "timeLimit": 30,
      "imageUrl": "optional_image_url"
    }
  ],
  "settings": {
    "shuffleQuestions": false,
    "showCorrectAnswers": true
  }
}
```

#### GET /quiz/list
Get all quizzes for the authenticated teacher.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "quizzes": [
      {
        "id": "quiz_id",
        "title": "Math Quiz",
        "description": "Basic math questions",
        "questions": [...],
        "createdAt": "2024-01-01T00:00:00Z",
        "timesPlayed": 5
      }
    ]
  }
}
```

#### DELETE /quiz/delete/:quizId
Delete a quiz.

**Headers:**
```
Authorization: Bearer <access_token>
```

#### PUT /quiz/update/:quizId
Update an existing quiz.

**Headers:**
```
Authorization: Bearer <access_token>
```

#### POST /quiz/upload-image
Upload an image for quiz questions.

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Request Body:**
```
image: <file>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "imageUrl": "https://...",
    "fileName": "image.jpg",
    "originalName": "photo.jpg",
    "size": 1024000,
    "contentType": "image/jpeg"
  }
}
```

### Game Session Endpoints

#### POST /game/create
Create a new game session.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "quizId": "quiz_id",
  "quizTitle": "Math Quiz",
  "questions": [...]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "gameId": "game_123456",
    "gamePin": "123456",
    "gameSession": {...}
  }
}
```

#### POST /game/join
Join a game with PIN.

**Request Body:**
```json
{
  "gamePin": "123456",
  "playerName": "Student Name",
  "playerAvatar": "🎮"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "player": {
      "id": "player_id",
      "nickname": "Student Name",
      "avatar": "🎮",
      "score": 0
    },
    "gameSession": {...}
  }
}
```

#### GET /game/:gameId
Get game session details.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "game_id",
    "pin": "123456",
    "status": "waiting",
    "players": [...],
    "currentQuestion": 0,
    "questions": [...]
  }
}
```

#### POST /game/:gameId/start
Start the game (host only).

**Headers:**
```
Authorization: Bearer <access_token>
```

#### POST /game/:gameId/answer
Submit an answer.

**Request Body:**
```json
{
  "playerId": "player_id",
  "questionIndex": 0,
  "answerIndex": 1,
  "timeToAnswer": 15
}
```

#### POST /game/:gameId/next
Advance to next question (host only).

**Headers:**
```
Authorization: Bearer <access_token>
```

#### POST /game/:gameId/end
End the game (host only).

**Headers:**
```
Authorization: Bearer <access_token>
```

### WebSocket Endpoints

#### GET /ws
Establish WebSocket connection for real-time updates.

**Upgrade Header:**
```
Upgrade: websocket
```

**Message Types:**
- `join_game`: Join a game session
- `get_game_state`: Request current game state
- `player_joined`: Notify player joined
- `player_left`: Notify player left
- `game_started`: Notify game started
- `question_started`: Notify question started
- `answer_submitted`: Notify answer submitted
- `question_ended`: Notify question ended
- `next_question`: Notify next question
- `game_ended`: Notify game ended
- `phase_changed`: Notify phase change

### Analytics Endpoints

#### GET /analytics/teacher/:teacherId
Get teacher analytics.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "teacher": {...},
    "performance": {
      "totalQuizzes": 5,
      "totalSessions": 12,
      "totalPlayers": 150,
      "avgPlayersPerSession": 12.5
    },
    "quizPopularity": [...],
    "dailyActivity": [...]
  }
}
```

#### GET /analytics/session/:sessionId
Get session analytics.

**Headers:**
```
Authorization: Bearer <access_token>
```

#### GET /analytics/global
Get global analytics (admin).

**Headers:**
```
Authorization: Bearer <access_token>
```

#### POST /analytics/track
Track custom events.

**Request Body:**
```json
{
  "event": "button_click",
  "data": {"button": "start_game"},
  "userId": "user_id",
  "sessionId": "session_id"
}
```

### Notification Endpoints

#### POST /notifications/send
Send a notification.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "type": "game_update",
  "title": "Game Started",
  "message": "The quiz has begun!",
  "data": {"gameId": "game_id"},
  "recipientId": "user_id",
  "priority": "normal"
}
```

#### GET /notifications/user/:userId
Get user notifications.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `limit`: Number of notifications (default: 20)
- `offset`: Offset for pagination (default: 0)
- `unreadOnly`: Only unread notifications (default: false)

#### PUT /notifications/:notificationId/read
Mark notification as read.

**Headers:**
```
Authorization: Bearer <access_token>
```

#### PUT /notifications/user/:userId/read-all
Mark all notifications as read.

**Headers:**
```
Authorization: Bearer <access_token>
```

#### GET /notifications/settings/:userId
Get notification settings.

**Headers:**
```
Authorization: Bearer <access_token>
```

#### PUT /notifications/settings/:userId
Update notification settings.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "email": true,
  "push": true,
  "gameUpdates": true,
  "quizUpdates": true,
  "systemUpdates": true,
  "marketing": false
}
```

## Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

Common error codes:
- `UNAUTHORIZED`: Authentication required
- `FORBIDDEN`: Access denied
- `NOT_FOUND`: Resource not found
- `VALIDATION_ERROR`: Invalid input data
- `RATE_LIMITED`: Too many requests
- `SERVER_ERROR`: Internal server error

## Rate Limiting

- API calls: 100 requests per minute per user
- WebSocket connections: 10 per user
- File uploads: 10MB per file, 5 files per minute

## WebSocket Events

### Client to Server

```javascript
// Join game
ws.send(JSON.stringify({
  type: 'join_game',
  gameId: 'game_id',
  playerId: 'player_id',
  isHost: false
}));

// Request game state
ws.send(JSON.stringify({
  type: 'get_game_state',
  gameId: 'game_id'
}));
```

### Server to Client

```javascript
// Player joined
{
  type: 'player_joined',
  data: {
    playerId: 'player_id',
    playerName: 'Student Name',
    playerAvatar: '🎮',
    playersCount: 5
  }
}

// Game started
{
  type: 'game_started',
  data: {
    gameId: 'game_id',
    currentQuestion: 0,
    totalQuestions: 10,
    playersCount: 5
  }
}
```

## Database Schema

### KV Store Tables

- `teacher:{userId}`: Teacher profile data
- `quiz:{teacherId}:{timestamp}`: Quiz data
- `session:{teacherId}:{timestamp}`: Game session data
- `game_{pin}`: Active game sessions
- `pin_{pin}`: PIN to game ID mapping
- `notification:{notificationId}`: Notification data
- `user_notifications:{userId}`: User notification list
- `notification_settings:{userId}`: User notification preferences
- `analytics:{eventId}`: Analytics events

## Deployment

The backend is deployed as Supabase Edge Functions:

1. **Development**: Use `supabase functions serve`
2. **Production**: Deploy with `supabase functions deploy`

### Environment Variables

Required environment variables:
- `SUPABASE_URL`: Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Service role key
- `SUPABASE_ANON_KEY`: Anonymous key

## Security

- All endpoints require proper authentication
- CORS enabled for frontend domains
- Input validation and sanitization
- Rate limiting to prevent abuse
- WebSocket connection limits
- File upload restrictions

## Monitoring

- Request logging with Hono logger
- Error tracking and reporting
- Performance metrics
- WebSocket connection monitoring
- Analytics event tracking

## Support

For issues or questions:
1. Check the error logs in Supabase dashboard
2. Review the API documentation
3. Test with the provided examples
4. Contact the development team