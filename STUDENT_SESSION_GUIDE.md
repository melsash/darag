# Student Session Restoration Guide

## Overview

The DaraGame Quiz Platform now includes automatic session restoration for students. If a student accidentally refreshes their browser or loses connection during a quiz, they can seamlessly rejoin the game without losing their progress.

## Features

- ✅ **Automatic Detection**: Detects existing sessions on page load
- ✅ **Progress Preservation**: Saves answers, score, and current question
- ✅ **Session Validation**: Verifies game is still active before restoration
- ✅ **Graceful Fallback**: Offers new game option if restoration fails
- ✅ **Visual Feedback**: Clear loading and status indicators
- ✅ **Local Storage**: All data stored locally in browser

## How It Works

### 1. Session Creation
When a student joins a game, the system automatically creates a session with:
- Game ID and PIN
- Player information (name, avatar, ID)
- Current question and progress
- Score and answers
- Connection status
- Timestamps

### 2. Session Persistence
The session is continuously updated with:
- New answers as they're submitted
- Updated scores
- Current question progress
- Last activity timestamp

### 3. Session Restoration
When the page loads, the system:
1. Checks for existing session in localStorage
2. Validates session hasn't expired (30 minutes)
3. Verifies game is still active on server
4. Restores player data and navigates to game
5. Shows loading indicator during process

## User Experience

### For Students

#### Normal Flow
1. Student joins game with PIN
2. Session is automatically created
3. Student plays quiz normally
4. If browser refreshes, session restores automatically

#### Session Restoration Flow
1. Student refreshes browser or reopens tab
2. Loading screen appears: "Восстановление сессии"
3. System validates session with server
4. Student is automatically reconnected to game
5. All progress is preserved

#### Failed Restoration
If restoration fails (game ended, player removed, etc.):
1. System shows error message
2. Student can choose to start new game
3. Old session is cleared

### Visual Indicators

#### Loading Screen
- Animated loading icon with rotating arrows
- Step-by-step progress indicators
- "Проверка данных игрока" → "Подключение к игре" → "Восстановление прогресса"

#### Session Restore Modal
- Shows saved session details
- Player name, game PIN, quiz title
- Time in game, current score
- Connection status
- Restore or New Game buttons

## Technical Implementation

### Session Manager
```typescript
import { studentSessionManager } from './utils/student-session';

// Check if session exists
if (studentSessionManager.hasSession()) {
  // Restore session
  const restored = await studentSessionManager.restoreSession();
}

// Create new session
studentSessionManager.createSession({
  gameId: '123456',
  playerId: 'player_123',
  // ... other data
});

// Update session
studentSessionManager.updateSession({
  score: 150,
  currentQuestionIndex: 3
});
```

### Session Data Structure
```typescript
interface StudentSessionData {
  gameId: string;
  gamePin: string;
  playerId: string;
  playerName: string;
  playerAvatar: string;
  quizId: string;
  quizTitle: string;
  currentQuestionIndex: number;
  answers: Record<number, any>;
  score: number;
  isConnected: boolean;
  lastActivity: string;
  sessionStartTime: string;
}
```

### Storage Key
- **Key**: `dara_student_session`
- **Location**: `localStorage`
- **Expiry**: 30 minutes of inactivity
- **Format**: JSON string

## Configuration

### Session Timeout
```typescript
const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes
```

### Activity Tracking
The system tracks user activity through:
- Mouse movements
- Clicks
- Keyboard input
- Touch events
- Automatic 30-second intervals

### Validation
Sessions are validated by:
1. Checking localStorage for valid JSON
2. Verifying timestamp hasn't expired
3. Confirming game exists on server
4. Ensuring player is still in game

## Error Handling

### Common Scenarios

#### 1. Session Expired
- **Cause**: No activity for 30+ minutes
- **Action**: Clear session, show new game option
- **Message**: "Сессия истекла. Начните новую игру."

#### 2. Game Ended
- **Cause**: Teacher ended the game
- **Action**: Clear session, show new game option
- **Message**: "Игра завершена. Начните новую игру."

#### 3. Player Removed
- **Cause**: Teacher removed player from game
- **Action**: Clear session, show new game option
- **Message**: "Вы были исключены из игры."

#### 4. Network Error
- **Cause**: Cannot connect to server
- **Action**: Keep session, mark as disconnected
- **Message**: "Ошибка подключения. Попробуйте позже."

### Debug Information
In development mode, additional debug info is shown:
- Session data summary
- Validation steps
- Error details
- Network status

## Testing

### Manual Testing Steps

1. **Start a game as student**
   - Join with PIN
   - Answer a few questions
   - Note your score

2. **Test session restoration**
   - Refresh the browser
   - Should see loading screen
   - Should restore to same question
   - Score should be preserved

3. **Test failed restoration**
   - Start game as student
   - Teacher ends game
   - Refresh student browser
   - Should show error and new game option

4. **Test session expiry**
   - Start game as student
   - Wait 30+ minutes (or modify timeout)
   - Refresh browser
   - Should show expired message

### Automated Testing
```typescript
// Test session creation
const sessionData = {
  gameId: 'test123',
  playerId: 'player123',
  // ... other data
};
studentSessionManager.createSession(sessionData);
expect(studentSessionManager.hasSession()).toBe(true);

// Test session restoration
const restored = await studentSessionManager.restoreSession();
expect(restored).toBe(true);

// Test session clearing
studentSessionManager.clearSession();
expect(studentSessionManager.hasSession()).toBe(false);
```

## Browser Support

- ✅ Chrome/Chromium
- ✅ Firefox
- ✅ Safari
- ✅ Edge
- ✅ Mobile browsers
- ✅ Private/Incognito mode (limited)

## Security Considerations

- **Local Storage Only**: No sensitive data sent to server
- **Session Validation**: Server validates before restoration
- **Automatic Cleanup**: Expired sessions are cleared
- **No Persistence**: Sessions don't survive browser data clearing

## Performance

- **Lightweight**: Minimal impact on game performance
- **Efficient Updates**: Only changed data is saved
- **Background Processing**: Validation happens asynchronously
- **Memory Management**: Old sessions are automatically cleaned

## Troubleshooting

### Common Issues

1. **Session not restoring**
   - Check browser localStorage is enabled
   - Verify session hasn't expired
   - Check network connection

2. **Infinite loading**
   - Check server is running
   - Verify game still exists
   - Check browser console for errors

3. **Data loss**
   - Check localStorage quota
   - Verify session wasn't manually cleared
   - Check for browser updates

### Debug Commands
```javascript
// Check session status
console.log(studentSessionManager.getSessionSummary());

// Clear session manually
studentSessionManager.clearSession();

// Check localStorage
console.log(localStorage.getItem('dara_student_session'));
```

## Future Enhancements

- [ ] Cross-device session sync
- [ ] Offline mode support
- [ ] Session backup/export
- [ ] Advanced analytics
- [ ] Custom timeout settings
- [ ] Session sharing
- [ ] Multi-tab synchronization

## Migration Notes

If upgrading from a version without session restoration:

1. Existing sessions will not be restored
2. Students will need to rejoin games
3. No data migration is needed
4. New sessions will work immediately

## Support

For issues with session restoration:

1. Check browser console for errors
2. Verify localStorage is working
3. Test with different browsers
4. Check network connectivity
5. Contact support with debug information

The session restoration system significantly improves the user experience by preventing data loss during unexpected browser refreshes or connection issues.