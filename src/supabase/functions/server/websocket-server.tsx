import { createClient } from "jsr:@supabase/supabase-js@2";
import * as kv from "./kv_store.tsx";

interface WebSocketConnection {
  id: string;
  socket: WebSocket;
  gameId?: string;
  playerId?: string;
  isHost?: boolean;
  lastPing: number;
}

class WebSocketManager {
  private connections: Map<string, WebSocketConnection> = new Map();
  private gameConnections: Map<string, Set<string>> = new Map();
  private pingInterval: number;

  constructor() {
    this.pingInterval = setInterval(() => {
      this.pingConnections();
    }, 30000); // Ping every 30 seconds
  }

  addConnection(connectionId: string, socket: WebSocket, gameId?: string, playerId?: string, isHost = false) {
    const connection: WebSocketConnection = {
      id: connectionId,
      socket,
      gameId,
      playerId,
      isHost,
      lastPing: Date.now()
    };

    this.connections.set(connectionId, connection);

    if (gameId) {
      if (!this.gameConnections.has(gameId)) {
        this.gameConnections.set(gameId, new Set());
      }
      this.gameConnections.get(gameId)!.add(connectionId);
    }

    console.log(`WebSocket connection added: ${connectionId} for game ${gameId}`);
  }

  removeConnection(connectionId: string) {
    const connection = this.connections.get(connectionId);
    if (connection) {
      if (connection.gameId) {
        const gameConnections = this.gameConnections.get(connection.gameId);
        if (gameConnections) {
          gameConnections.delete(connectionId);
          if (gameConnections.size === 0) {
            this.gameConnections.delete(connection.gameId);
          }
        }
      }
      this.connections.delete(connectionId);
      console.log(`WebSocket connection removed: ${connectionId}`);
    }
  }

  broadcastToGame(gameId: string, message: any, excludeConnectionId?: string) {
    const gameConnections = this.gameConnections.get(gameId);
    if (!gameConnections) return;

    const messageStr = JSON.stringify(message);
    let sentCount = 0;

    for (const connectionId of gameConnections) {
      if (excludeConnectionId && connectionId === excludeConnectionId) continue;
      
      const connection = this.connections.get(connectionId);
      if (connection && connection.socket.readyState === WebSocket.OPEN) {
        try {
          connection.socket.send(messageStr);
          sentCount++;
        } catch (error) {
          console.error(`Error sending message to connection ${connectionId}:`, error);
          this.removeConnection(connectionId);
        }
      }
    }

    console.log(`Broadcasted to ${sentCount} connections in game ${gameId}`);
  }

  sendToConnection(connectionId: string, message: any) {
    const connection = this.connections.get(connectionId);
    if (connection && connection.socket.readyState === WebSocket.OPEN) {
      try {
        connection.socket.send(JSON.stringify(message));
        return true;
      } catch (error) {
        console.error(`Error sending message to connection ${connectionId}:`, error);
        this.removeConnection(connectionId);
        return false;
      }
    }
    return false;
  }

  private pingConnections() {
    const now = Date.now();
    const timeout = 60000; // 1 minute timeout

    for (const [connectionId, connection] of this.connections) {
      if (now - connection.lastPing > timeout) {
        console.log(`Connection ${connectionId} timed out, removing`);
        this.removeConnection(connectionId);
        continue;
      }

      if (connection.socket.readyState === WebSocket.OPEN) {
        try {
          connection.socket.send(JSON.stringify({ type: 'ping' }));
        } catch (error) {
          console.error(`Error pinging connection ${connectionId}:`, error);
          this.removeConnection(connectionId);
        }
      }
    }
  }

  getGameConnections(gameId: string): WebSocketConnection[] {
    const gameConnections = this.gameConnections.get(gameId);
    if (!gameConnections) return [];

    return Array.from(gameConnections)
      .map(id => this.connections.get(id))
      .filter(conn => conn !== undefined) as WebSocketConnection[];
  }

  getConnectionCount(): number {
    return this.connections.size;
  }

  getGameConnectionCount(gameId: string): number {
    return this.gameConnections.get(gameId)?.size || 0;
  }

  cleanup() {
    clearInterval(this.pingInterval);
    for (const connection of this.connections.values()) {
      if (connection.socket.readyState === WebSocket.OPEN) {
        connection.socket.close();
      }
    }
    this.connections.clear();
    this.gameConnections.clear();
  }
}

export const wsManager = new WebSocketManager();

// WebSocket message handlers
export const handleWebSocketMessage = async (
  connectionId: string,
  message: any,
  gameId?: string,
  playerId?: string,
  isHost = false
) => {
  try {
    switch (message.type) {
      case 'pong':
        const connection = wsManager['connections'].get(connectionId);
        if (connection) {
          connection.lastPing = Date.now();
        }
        break;

      case 'join_game':
        if (gameId && playerId) {
          // Update connection info
          const conn = wsManager['connections'].get(connectionId);
          if (conn) {
            conn.gameId = gameId;
            conn.playerId = playerId;
            conn.isHost = isHost;
            
            // Add to game connections
            if (!wsManager['gameConnections'].has(gameId)) {
              wsManager['gameConnections'].set(gameId, new Set());
            }
            wsManager['gameConnections'].get(gameId)!.add(connectionId);
          }

          // Send current game state
          const gameSession = await kv.get(gameId);
          if (gameSession) {
            wsManager.sendToConnection(connectionId, {
              type: 'game_state',
              data: gameSession
            });
          }
        }
        break;

      case 'get_game_state':
        if (gameId) {
          const gameSession = await kv.get(gameId);
          if (gameSession) {
            wsManager.sendToConnection(connectionId, {
              type: 'game_state',
              data: gameSession
            });
          }
        }
        break;

      case 'player_joined':
        if (gameId) {
          // Broadcast player joined event to all connections in the game
          wsManager.broadcastToGame(gameId, {
            type: 'player_joined',
            data: {
              playerId: message.playerId,
              playerName: message.playerName,
              playerAvatar: message.playerAvatar,
              playersCount: message.playersCount
            }
          }, connectionId);
        }
        break;

      case 'player_left':
        if (gameId) {
          wsManager.broadcastToGame(gameId, {
            type: 'player_left',
            data: {
              playerId: message.playerId,
              playersCount: message.playersCount
            }
          }, connectionId);
        }
        break;

      case 'game_started':
        if (gameId) {
          wsManager.broadcastToGame(gameId, {
            type: 'game_started',
            data: {
              gameId,
              currentQuestion: message.currentQuestion,
              totalQuestions: message.totalQuestions
            }
          }, connectionId);
        }
        break;

      case 'question_started':
        if (gameId) {
          wsManager.broadcastToGame(gameId, {
            type: 'question_started',
            data: {
              questionIndex: message.questionIndex,
              question: message.question,
              timeLimit: message.timeLimit,
              timeRemaining: message.timeRemaining
            }
          }, connectionId);
        }
        break;

      case 'answer_submitted':
        if (gameId) {
          // Broadcast to host only (for real-time answer tracking)
          const gameConnections = wsManager.getGameConnections(gameId);
          const hostConnection = gameConnections.find(conn => conn.isHost);
          
          if (hostConnection) {
            wsManager.sendToConnection(hostConnection.id, {
              type: 'answer_submitted',
              data: {
                playerId: message.playerId,
                questionIndex: message.questionIndex,
                isCorrect: message.isCorrect,
                timeToAnswer: message.timeToAnswer
              }
            });
          }
        }
        break;

      case 'question_ended':
        if (gameId) {
          wsManager.broadcastToGame(gameId, {
            type: 'question_ended',
            data: {
              questionIndex: message.questionIndex,
              correctAnswer: message.correctAnswer,
              results: message.results
            }
          }, connectionId);
        }
        break;

      case 'next_question':
        if (gameId) {
          wsManager.broadcastToGame(gameId, {
            type: 'next_question',
            data: {
              questionIndex: message.questionIndex,
              question: message.question,
              timeLimit: message.timeLimit
            }
          }, connectionId);
        }
        break;

      case 'game_ended':
        if (gameId) {
          wsManager.broadcastToGame(gameId, {
            type: 'game_ended',
            data: {
              finalResults: message.finalResults,
              winner: message.winner
            }
          }, connectionId);
        }
        break;

      case 'phase_changed':
        if (gameId) {
          wsManager.broadcastToGame(gameId, {
            type: 'phase_changed',
            data: {
              phase: message.phase,
              questionIndex: message.questionIndex
            }
          }, connectionId);
        }
        break;

      default:
        console.log(`Unknown WebSocket message type: ${message.type}`);
    }
  } catch (error) {
    console.error('Error handling WebSocket message:', error);
  }
};

// Helper functions for broadcasting game events
export const broadcastGameEvent = async (gameId: string, eventType: string, data: any) => {
  wsManager.broadcastToGame(gameId, {
    type: eventType,
    data,
    timestamp: new Date().toISOString()
  });
};

export const broadcastPlayerJoined = async (gameId: string, player: any) => {
  await broadcastGameEvent(gameId, 'player_joined', {
    playerId: player.id,
    playerName: player.nickname || player.name,
    playerAvatar: player.avatar,
    playersCount: player.playersCount
  });
};

export const broadcastPlayerLeft = async (gameId: string, playerId: string, playersCount: number) => {
  await broadcastGameEvent(gameId, 'player_left', {
    playerId,
    playersCount
  });
};

export const broadcastGameStarted = async (gameId: string, gameSession: any) => {
  await broadcastGameEvent(gameId, 'game_started', {
    gameId,
    currentQuestion: gameSession.currentQuestion,
    totalQuestions: gameSession.questions.length,
    playersCount: gameSession.players.length
  });
};

export const broadcastQuestionStarted = async (gameId: string, questionIndex: number, question: any, timeLimit: number) => {
  await broadcastGameEvent(gameId, 'question_started', {
    questionIndex,
    question,
    timeLimit,
    timeRemaining: timeLimit
  });
};

export const broadcastAnswerSubmitted = async (gameId: string, playerId: string, questionIndex: number, isCorrect: boolean, timeToAnswer: number) => {
  await broadcastGameEvent(gameId, 'answer_submitted', {
    playerId,
    questionIndex,
    isCorrect,
    timeToAnswer
  });
};

export const broadcastQuestionEnded = async (gameId: string, questionIndex: number, correctAnswer: number, results: any) => {
  await broadcastGameEvent(gameId, 'question_ended', {
    questionIndex,
    correctAnswer,
    results
  });
};

export const broadcastNextQuestion = async (gameId: string, questionIndex: number, question: any, timeLimit: number) => {
  await broadcastGameEvent(gameId, 'next_question', {
    questionIndex,
    question,
    timeLimit
  });
};

export const broadcastGameEnded = async (gameId: string, finalResults: any, winner: any) => {
  await broadcastGameEvent(gameId, 'game_ended', {
    finalResults,
    winner
  });
};

export const broadcastPhaseChanged = async (gameId: string, phase: string, questionIndex?: number) => {
  await broadcastGameEvent(gameId, 'phase_changed', {
    phase,
    questionIndex
  });
};

// New enhanced participant events
export const broadcastParticipantJoined = async (gameId: string, participant: any) => {
  await broadcastGameEvent(gameId, 'participant_joined', {
    participantId: participant.participantId || participant.id,
    firstName: participant.firstName,
    lastName: participant.lastName,
    avatarUrl: participant.avatarUrl,
    daraId: participant.daraId,
    status: participant.status || 'connected',
    rejoin: participant.rejoin || false,
    joinedAt: participant.joinedAt || new Date().toISOString(),
    playersCount: participant.playersCount
  });
};

export const broadcastParticipantUpdated = async (gameId: string, participant: any) => {
  await broadcastGameEvent(gameId, 'participant_updated', {
    participantId: participant.participantId || participant.id,
    firstName: participant.firstName,
    lastName: participant.lastName,
    avatarUrl: participant.avatarUrl,
    daraId: participant.daraId,
    status: participant.status || 'connected',
    lastSeenAt: participant.lastSeenAt || new Date().toISOString(),
    playersCount: participant.playersCount
  });
};

export const broadcastParticipantLeft = async (gameId: string, participantId: string, playersCount: number) => {
  await broadcastGameEvent(gameId, 'participant_left', {
    participantId,
    playersCount
  });
};