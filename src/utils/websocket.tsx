interface WebSocketMessage {
  type: string;
  data?: any;
  timestamp?: string;
  connectionId?: string;
}

interface WebSocketCallbacks {
  onConnected?: (connectionId: string) => void;
  onDisconnected?: () => void;
  onError?: (error: Event) => void;
  onPlayerJoined?: (data: any) => void;
  onPlayerLeft?: (data: any) => void;
  onGameStarted?: (data: any) => void;
  onQuestionStarted?: (data: any) => void;
  onAnswerSubmitted?: (data: any) => void;
  onQuestionEnded?: (data: any) => void;
  onNextQuestion?: (data: any) => void;
  onGameEnded?: (data: any) => void;
  onPhaseChanged?: (data: any) => void;
  onGameState?: (data: any) => void;
  onNotification?: (data: any) => void;
  onPing?: () => void;
  // New participant events
  onParticipantJoined?: (data: any) => void;
  onParticipantUpdated?: (data: any) => void;
  onParticipantLeft?: (data: any) => void;
}

class WebSocketClient {
  private socket: WebSocket | null = null;
  private connectionId: string | null = null;
  private gameId: string | null = null;
  private playerId: string | null = null;
  private isHost = false;
  private callbacks: WebSocketCallbacks = {};
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000; // 1 second
  private pingInterval: number | null = null;
  private isConnecting = false;

  constructor() {
    this.handleMessage = this.handleMessage.bind(this);
    this.handleClose = this.handleClose.bind(this);
    this.handleError = this.handleError.bind(this);
  }

  connect(gameId?: string, playerId?: string, isHost = false) {
    if (this.isConnecting || (this.socket && this.socket.readyState === WebSocket.OPEN)) {
      console.log('WebSocket already connected or connecting');
      return;
    }

    this.isConnecting = true;
    this.gameId = gameId || null;
    this.playerId = playerId || null;
    this.isHost = isHost;

    try {
      // Get the WebSocket URL from environment variable
      const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:3001';
      
      console.log('Connecting to WebSocket:', wsUrl);
      
      this.socket = new WebSocket(wsUrl);
      
      this.socket.onopen = () => {
        console.log('WebSocket connected');
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        
        // Send join message if we have game info
        if (this.gameId && this.playerId) {
          this.send({
            type: 'join_game',
            gameId: this.gameId,
            playerId: this.playerId,
            isHost: this.isHost
          });
        }
        
        // Start ping interval
        this.startPingInterval();
      };

      this.socket.onmessage = this.handleMessage;
      this.socket.onclose = this.handleClose;
      this.socket.onerror = this.handleError;

    } catch (error) {
      console.error('Error creating WebSocket connection:', error);
      this.isConnecting = false;
      this.handleReconnect();
    }
  }

  disconnect() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }

    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }

    this.connectionId = null;
    this.gameId = null;
    this.playerId = null;
    this.isHost = false;
    this.reconnectAttempts = 0;
  }

  send(message: WebSocketMessage) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      try {
        this.socket.send(JSON.stringify(message));
        return true;
      } catch (error) {
        console.error('Error sending WebSocket message:', error);
        return false;
      }
    } else {
      console.warn('WebSocket not connected, cannot send message');
      return false;
    }
  }

  private handleMessage(event: MessageEvent) {
    try {
      const message: WebSocketMessage = JSON.parse(event.data);
      
      switch (message.type) {
        case 'connected':
          this.connectionId = message.connectionId || null;
          this.callbacks.onConnected?.(this.connectionId || '');
          break;

        case 'pong':
          this.callbacks.onPing?.();
          break;

        case 'game_state':
          this.callbacks.onGameState?.(message.data);
          break;

        case 'player_joined':
          this.callbacks.onPlayerJoined?.(message.data);
          break;

        case 'player_left':
          this.callbacks.onPlayerLeft?.(message.data);
          break;

        case 'game_started':
          this.callbacks.onGameStarted?.(message.data);
          break;

        case 'question_started':
          this.callbacks.onQuestionStarted?.(message.data);
          break;

        case 'answer_submitted':
          this.callbacks.onAnswerSubmitted?.(message.data);
          break;

        case 'question_ended':
          this.callbacks.onQuestionEnded?.(message.data);
          break;

        case 'next_question':
          this.callbacks.onNextQuestion?.(message.data);
          break;

        case 'game_ended':
          this.callbacks.onGameEnded?.(message.data);
          break;

        case 'phase_changed':
          this.callbacks.onPhaseChanged?.(message.data);
          break;

        case 'participant_joined':
          this.callbacks.onParticipantJoined?.(message.data);
          break;

        case 'participant_updated':
          this.callbacks.onParticipantUpdated?.(message.data);
          break;

        case 'participant_left':
          this.callbacks.onParticipantLeft?.(message.data);
          break;

        case 'admin_message':
          this.callbacks.onNotification?.(message.data);
          break;

        default:
          console.log('Unknown WebSocket message type:', message.type);
      }
    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
    }
  }

  private handleClose(event: CloseEvent) {
    console.log('WebSocket disconnected:', event.code, event.reason);
    this.isConnecting = false;
    
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }

    this.callbacks.onDisconnected?.();

    // Attempt to reconnect if it wasn't a manual disconnect
    if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
      this.handleReconnect();
    }
  }

  private handleError(error: Event) {
    console.error('WebSocket error:', error);
    this.isConnecting = false;
    this.callbacks.onError?.(error);
  }

  private handleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1); // Exponential backoff
    
    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
    
    setTimeout(() => {
      if (this.gameId) { // Only reconnect if we have a game context
        this.connect(this.gameId, this.playerId, this.isHost);
      }
    }, delay);
  }

  private startPingInterval() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
    }

    this.pingInterval = setInterval(() => {
      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        this.send({ type: 'ping' });
      }
    }, 30000); // Ping every 30 seconds
  }

  // Public methods for setting callbacks
  onConnected(callback: (connectionId: string) => void) {
    this.callbacks.onConnected = callback;
  }

  onDisconnected(callback: () => void) {
    this.callbacks.onDisconnected = callback;
  }

  onError(callback: (error: Event) => void) {
    this.callbacks.onError = callback;
  }

  onPlayerJoined(callback: (data: any) => void) {
    this.callbacks.onPlayerJoined = callback;
  }

  onPlayerLeft(callback: (data: any) => void) {
    this.callbacks.onPlayerLeft = callback;
  }

  onGameStarted(callback: (data: any) => void) {
    this.callbacks.onGameStarted = callback;
  }

  onQuestionStarted(callback: (data: any) => void) {
    this.callbacks.onQuestionStarted = callback;
  }

  onAnswerSubmitted(callback: (data: any) => void) {
    this.callbacks.onAnswerSubmitted = callback;
  }

  onQuestionEnded(callback: (data: any) => void) {
    this.callbacks.onQuestionEnded = callback;
  }

  onNextQuestion(callback: (data: any) => void) {
    this.callbacks.onNextQuestion = callback;
  }

  onGameEnded(callback: (data: any) => void) {
    this.callbacks.onGameEnded = callback;
  }

  onPhaseChanged(callback: (data: any) => void) {
    this.callbacks.onPhaseChanged = callback;
  }

  onGameState(callback: (data: any) => void) {
    this.callbacks.onGameState = callback;
  }

  onNotification(callback: (data: any) => void) {
    this.callbacks.onNotification = callback;
  }

  onPing(callback: () => void) {
    this.callbacks.onPing = callback;
  }

  // Utility methods
  isConnected(): boolean {
    return this.socket !== null && this.socket.readyState === WebSocket.OPEN;
  }

  getConnectionId(): string | null {
    return this.connectionId;
  }

  getGameId(): string | null {
    return this.gameId;
  }

  getPlayerId(): string | null {
    return this.playerId;
  }

  isHostUser(): boolean {
    return this.isHost;
  }

  // Game-specific methods
  requestGameState() {
    if (this.gameId) {
      this.send({
        type: 'get_game_state',
        gameId: this.gameId
      });
    }
  }

  notifyPlayerJoined(playerId: string, playerName: string, playerAvatar: string, playersCount: number) {
    this.send({
      type: 'player_joined',
      playerId,
      playerName,
      playerAvatar,
      playersCount
    });
  }

  notifyPlayerLeft(playerId: string, playersCount: number) {
    this.send({
      type: 'player_left',
      playerId,
      playersCount
    });
  }

  notifyAnswerSubmitted(playerId: string, questionIndex: number, isCorrect: boolean, timeToAnswer: number) {
    this.send({
      type: 'answer_submitted',
      playerId,
      questionIndex,
      isCorrect,
      timeToAnswer
    });
  }
}

// Create a singleton instance
export const wsClient = new WebSocketClient();

// Export the class for custom instances if needed
export { WebSocketClient };