// Simple API client for mock server
const API_BASE = `http://localhost:3001`;

interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

class MockApiClient {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
    console.log('🔐 Mock API token set:', token.substring(0, 20) + '...');
  }

  clearToken() {
    this.token = null;
    console.log('🚪 Mock API token cleared');
  }

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE}${endpoint}`;
    
    console.log(`🚀 API Request: ${options.method || 'GET'} ${url}`);
    if (options.body) {
      console.log(`📦 Request body:`, JSON.parse(options.body as string));
    }
    
    try {
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...options.headers,
      };

      // Add authorization header if token is available
      if (this.token) {
        headers['Authorization'] = `Bearer ${this.token}`;
      }
      
      const response = await fetch(url, {
        ...options,
        headers,
      });

      console.log(`📡 Response status: ${response.status} ${response.statusText}`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ API request failed: ${response.status} ${response.statusText}`, errorText);
        throw new Error(`API Error (${response.status}): ${response.statusText}`);
      }

      const data = await response.json();
      console.log(`✅ API Response:`, data);
      return data;
    } catch (error) {
      console.error(`💥 API request error for ${endpoint}:`, error);
      throw error;
    }
  }

  // Game session methods
  async createGameSession(quizId: string, quizTitle: string) {
    return this.request<{ gamePin: string; status: string }>('/game/sessions', {
      method: 'POST',
      body: JSON.stringify({ quizId, quizTitle }),
    });
  }

  async joinGameWithDaraId(gamePin: string, daraId: string, passcode: string) {
    return this.request<{
      success: boolean;
      participantId: string;
      firstName: string;
      lastName: string;
      avatarUrl: string;
      daraId: string;
      status: string;
    }>('/game/join-dara-id', {
      method: 'POST',
      body: JSON.stringify({ gamePin, daraId, passcode }),
    });
  }

  async getGameParticipants(gamePin: string) {
    return this.request<{
      participants: Array<{
        participantId: string;
        firstName: string;
        lastName: string;
        avatarUrl: string;
        daraId: string;
        status: string;
      }>;
    }>(`/game/participants/${gamePin}`);
  }

  async getGameByPin(gamePin: string) {
    // Mock implementation - check if game exists
    return this.request<{
      exists: boolean;
      gamePin: string;
      status: string;
    }>(`/game/check/${gamePin}`);
  }

  // Legacy methods for compatibility
  async joinGame(gamePin: string, playerName: string, playerAvatar: string) {
    // For backward compatibility, create a mock Dara ID
    const mockDaraId = '7771234567';
    const mockPasscode = '1234';
    
    return this.joinGameWithDaraId(gamePin, mockDaraId, mockPasscode);
  }

  async getGameStatus(gamePin: string) {
    return this.request<{ status: string; participants: any[] }>(`/game/status/${gamePin}`);
  }
}

export const mockApiClient = new MockApiClient();
