# DaraGame Quiz Platform - API Usage Examples

## Frontend Integration Examples

### 1. Authentication Flow

```typescript
// Sign up a new teacher
const signupTeacher = async (userData: {
  email: string;
  password: string;
  name: string;
  school?: string;
}) => {
  const response = await fetch(`${API_BASE}/auth/signup`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(userData),
  });
  
  return response.json();
};

// Get teacher profile
const getProfile = async (accessToken: string) => {
  const response = await fetch(`${API_BASE}/auth/profile`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });
  
  return response.json();
};
```

### 2. Quiz Management

```typescript
// Create a new quiz
const createQuiz = async (quizData: any, accessToken: string) => {
  const response = await fetch(`${API_BASE}/quiz/save`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify(quizData),
  });
  
  return response.json();
};

// Get all quizzes
const getQuizzes = async (accessToken: string) => {
  const response = await fetch(`${API_BASE}/quiz/list`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });
  
  return response.json();
};

// Upload quiz image
const uploadQuizImage = async (file: File, accessToken: string) => {
  const formData = new FormData();
  formData.append('image', file);
  
  const response = await fetch(`${API_BASE}/quiz/upload-image`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
    body: formData,
  });
  
  return response.json();
};
```

### 3. Game Session Management

```typescript
// Create a new game
const createGame = async (gameData: {
  quizId: string;
  quizTitle: string;
  questions: any[];
}, accessToken: string) => {
  const response = await fetch(`${API_BASE}/game/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify(gameData),
  });
  
  return response.json();
};

// Join a game
const joinGame = async (joinData: {
  gamePin: string;
  playerName: string;
  playerAvatar?: string;
}) => {
  const response = await fetch(`${API_BASE}/game/join`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(joinData),
  });
  
  return response.json();
};

// Get game session
const getGameSession = async (gameId: string) => {
  const response = await fetch(`${API_BASE}/game/${gameId}`);
  return response.json();
};

// Submit answer
const submitAnswer = async (answerData: {
  gameId: string;
  playerId: string;
  questionIndex: number;
  answerIndex: number;
  timeToAnswer?: number;
}) => {
  const response = await fetch(`${API_BASE}/game/${answerData.gameId}/answer`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(answerData),
  });
  
  return response.json();
};
```

### 4. WebSocket Integration

```typescript
import { wsClient } from './utils/websocket';

// Connect to WebSocket
const connectToGame = (gameId: string, playerId: string, isHost = false) => {
  wsClient.connect(gameId, playerId, isHost);
  
  // Set up event handlers
  wsClient.onConnected((connectionId) => {
    console.log('Connected to game:', connectionId);
  });
  
  wsClient.onPlayerJoined((data) => {
    console.log('Player joined:', data);
    // Update UI to show new player
  });
  
  wsClient.onGameStarted((data) => {
    console.log('Game started:', data);
    // Show game interface
  });
  
  wsClient.onQuestionStarted((data) => {
    console.log('Question started:', data);
    // Show question and start timer
  });
  
  wsClient.onAnswerSubmitted((data) => {
    console.log('Answer submitted:', data);
    // Update leaderboard or show feedback
  });
  
  wsClient.onGameEnded((data) => {
    console.log('Game ended:', data);
    // Show final results
  });
  
  wsClient.onError((error) => {
    console.error('WebSocket error:', error);
  });
};

// Disconnect when leaving game
const disconnectFromGame = () => {
  wsClient.disconnect();
};
```

### 5. Real-time Game Updates

```typescript
// Teacher controls
const startGame = async (gameId: string, accessToken: string) => {
  const response = await fetch(`${API_BASE}/game/${gameId}/start`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });
  
  return response.json();
};

const nextQuestion = async (gameId: string, accessToken: string) => {
  const response = await fetch(`${API_BASE}/game/${gameId}/next`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });
  
  return response.json();
};

const endGame = async (gameId: string, accessToken: string) => {
  const response = await fetch(`${API_BASE}/game/${gameId}/end`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });
  
  return response.json();
};
```

### 6. Analytics Integration

```typescript
// Get teacher analytics
const getTeacherAnalytics = async (teacherId: string, accessToken: string) => {
  const response = await fetch(`${API_BASE}/analytics/teacher/${teacherId}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });
  
  return response.json();
};

// Get session analytics
const getSessionAnalytics = async (sessionId: string, accessToken: string) => {
  const response = await fetch(`${API_BASE}/analytics/session/${sessionId}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });
  
  return response.json();
};

// Track custom events
const trackEvent = async (event: string, data: any, userId?: string, sessionId?: string) => {
  const response = await fetch(`${API_BASE}/analytics/track`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      event,
      data,
      userId,
      sessionId,
    }),
  });
  
  return response.json();
};
```

### 7. Notifications Integration

```typescript
// Get user notifications
const getNotifications = async (userId: string, accessToken: string, options?: {
  limit?: number;
  offset?: number;
  unreadOnly?: boolean;
}) => {
  const params = new URLSearchParams();
  if (options?.limit) params.append('limit', options.limit.toString());
  if (options?.offset) params.append('offset', options.offset.toString());
  if (options?.unreadOnly) params.append('unreadOnly', 'true');
  
  const response = await fetch(`${API_BASE}/notifications/user/${userId}?${params}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });
  
  return response.json();
};

// Mark notification as read
const markNotificationAsRead = async (notificationId: string, accessToken: string) => {
  const response = await fetch(`${API_BASE}/notifications/${notificationId}/read`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });
  
  return response.json();
};

// Update notification settings
const updateNotificationSettings = async (userId: string, settings: any, accessToken: string) => {
  const response = await fetch(`${API_BASE}/notifications/settings/${userId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify(settings),
  });
  
  return response.json();
};
```

## React Hook Examples

### 1. Game State Hook

```typescript
import { useState, useEffect } from 'react';
import { wsClient } from '../utils/websocket';

export const useGameState = (gameId: string, playerId: string, isHost = false) => {
  const [gameState, setGameState] = useState(null);
  const [players, setPlayers] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Connect to WebSocket
    wsClient.connect(gameId, playerId, isHost);
    
    // Set up event handlers
    wsClient.onConnected(() => {
      setIsConnected(true);
    });
    
    wsClient.onDisconnected(() => {
      setIsConnected(false);
    });
    
    wsClient.onGameState((data) => {
      setGameState(data);
      setPlayers(data.players || []);
      setCurrentQuestion(data.currentQuestion || 0);
    });
    
    wsClient.onPlayerJoined((data) => {
      setPlayers(prev => [...prev, data]);
    });
    
    wsClient.onPlayerLeft((data) => {
      setPlayers(prev => prev.filter(p => p.id !== data.playerId));
    });
    
    // Cleanup on unmount
    return () => {
      wsClient.disconnect();
    };
  }, [gameId, playerId, isHost]);

  return {
    gameState,
    players,
    currentQuestion,
    isConnected,
  };
};
```

### 2. Quiz Management Hook

```typescript
import { useState, useEffect } from 'react';
import { apiClient } from '../utils/api';

export const useQuizManagement = (accessToken: string) => {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadQuizzes = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await apiClient.getQuizzes();
      if (response.success) {
        setQuizzes(response.data.quizzes);
      } else {
        setError(response.error);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const createQuiz = async (quizData: any) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await apiClient.saveQuiz(quizData);
      if (response.success) {
        await loadQuizzes(); // Reload quizzes
        return response;
      } else {
        setError(response.error);
        return response;
      }
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  const deleteQuiz = async (quizId: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await apiClient.deleteQuiz(quizId);
      if (response.success) {
        await loadQuizzes(); // Reload quizzes
        return response;
      } else {
        setError(response.error);
        return response;
      }
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (accessToken) {
      loadQuizzes();
    }
  }, [accessToken]);

  return {
    quizzes,
    loading,
    error,
    loadQuizzes,
    createQuiz,
    deleteQuiz,
  };
};
```

### 3. Analytics Hook

```typescript
import { useState, useEffect } from 'react';
import { apiClient } from '../utils/api';

export const useAnalytics = (teacherId: string, accessToken: string) => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadAnalytics = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await apiClient.request(`/analytics/teacher/${teacherId}`);
      if (response.success) {
        setAnalytics(response.data);
      } else {
        setError(response.error);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const trackEvent = async (event: string, data: any) => {
    try {
      await apiClient.request('/analytics/track', {
        method: 'POST',
        body: JSON.stringify({
          event,
          data,
          userId: teacherId,
        }),
      });
    } catch (err) {
      console.error('Failed to track event:', err);
    }
  };

  useEffect(() => {
    if (teacherId && accessToken) {
      loadAnalytics();
    }
  }, [teacherId, accessToken]);

  return {
    analytics,
    loading,
    error,
    loadAnalytics,
    trackEvent,
  };
};
```

## Error Handling Examples

### 1. API Error Handler

```typescript
const handleApiError = (error: any) => {
  if (error.message.includes('401')) {
    // Handle authentication error
    console.log('Authentication failed, redirecting to login');
    // Redirect to login page
  } else if (error.message.includes('403')) {
    // Handle authorization error
    console.log('Access denied');
    // Show access denied message
  } else if (error.message.includes('404')) {
    // Handle not found error
    console.log('Resource not found');
    // Show not found message
  } else if (error.message.includes('timeout')) {
    // Handle timeout error
    console.log('Request timeout, please try again');
    // Show retry option
  } else {
    // Handle other errors
    console.log('An error occurred:', error.message);
    // Show generic error message
  }
};
```

### 2. WebSocket Error Handler

```typescript
wsClient.onError((error) => {
  console.error('WebSocket error:', error);
  
  // Handle different types of errors
  if (error.type === 'close') {
    console.log('Connection closed, attempting to reconnect...');
    // Show reconnection message
  } else if (error.type === 'error') {
    console.log('Connection error, please refresh the page');
    // Show refresh message
  }
});
```

## Testing Examples

### 1. API Testing with Jest

```typescript
import { apiClient } from '../utils/api';

describe('API Client', () => {
  beforeEach(() => {
    // Mock fetch
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('should create quiz successfully', async () => {
    const mockResponse = {
      success: true,
      quizId: 'quiz_123',
    };

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockResponse),
    });

    const result = await apiClient.saveQuiz({
      title: 'Test Quiz',
      questions: [],
    });

    expect(result).toEqual(mockResponse);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/quiz/save'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
        }),
      })
    );
  });
});
```

### 2. WebSocket Testing

```typescript
import { WebSocketClient } from '../utils/websocket';

describe('WebSocket Client', () => {
  let wsClient: WebSocketClient;
  let mockWebSocket: any;

  beforeEach(() => {
    wsClient = new WebSocketClient();
    
    // Mock WebSocket
    mockWebSocket = {
      readyState: WebSocket.OPEN,
      send: jest.fn(),
      close: jest.fn(),
    };
    
    global.WebSocket = jest.fn(() => mockWebSocket) as any;
  });

  test('should connect and send join message', () => {
    wsClient.connect('game_123', 'player_456', false);
    
    expect(global.WebSocket).toHaveBeenCalled();
    expect(mockWebSocket.send).toHaveBeenCalledWith(
      JSON.stringify({
        type: 'join_game',
        gameId: 'game_123',
        playerId: 'player_456',
        isHost: false,
      })
    );
  });
});
```

## Performance Optimization

### 1. Request Debouncing

```typescript
import { useCallback, useRef } from 'react';

export const useDebounce = (callback: Function, delay: number) => {
  const timeoutRef = useRef<NodeJS.Timeout>();
  
  return useCallback((...args: any[]) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    timeoutRef.current = setTimeout(() => {
      callback(...args);
    }, delay);
  }, [callback, delay]);
};

// Usage
const debouncedSearch = useDebounce((query: string) => {
  // Perform search
}, 300);
```

### 2. Caching API Responses

```typescript
const cache = new Map();

export const cachedApiCall = async (url: string, options: RequestInit) => {
  const cacheKey = `${url}_${JSON.stringify(options)}`;
  
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey);
  }
  
  const response = await fetch(url, options);
  const data = await response.json();
  
  cache.set(cacheKey, data);
  
  // Clear cache after 5 minutes
  setTimeout(() => {
    cache.delete(cacheKey);
  }, 5 * 60 * 1000);
  
  return data;
};
```

These examples provide comprehensive guidance for integrating the DaraGame Quiz Platform API into your frontend application. They cover authentication, quiz management, real-time features, analytics, notifications, and best practices for error handling and performance optimization.