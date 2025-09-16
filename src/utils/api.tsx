import { projectId, publicAnonKey } from './supabase/info';
import { getSession } from './database';

const API_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-cada28c1`;

interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

class ApiClient {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
    console.log('API token set successfully');
  }

  clearToken() {
    this.token = null;
    console.log('🔐 API token cleared');
  }

  // Method to handle authentication failures
  async handleAuthFailure() {
    console.log('🔐 Handling authentication failure...');
    this.clearToken();
    
    try {
      const { signOut } = await import('./database');
      await signOut();
      console.log('🔐 User signed out due to authentication failure');
    } catch (signOutError) {
      console.warn('⚠️ Error signing out during auth failure:', signOutError);
    }
  }

  private async getValidToken(): Promise<string | null> {
    // Always try to get a fresh session to ensure token validity
    try {
      const { data, error } = await getSession();
      if (!error && data.session?.access_token) {
        // Check if token is expired (with 10 minute buffer for safety)
        const now = Math.floor(Date.now() / 1000);
        const expiresAt = data.session.expires_at;
        
        console.log('🔐 Token validation:', {
          hasToken: !!data.session.access_token,
          expiresAt: expiresAt ? new Date(expiresAt * 1000).toISOString() : 'no expiry',
          isValid: expiresAt ? expiresAt > (now + 600) : false,
          now: new Date(now * 1000).toISOString()
        });
        
        if (expiresAt && expiresAt > (now + 600)) {
          // Token is valid
          if (this.token !== data.session.access_token) {
            this.token = data.session.access_token;
            console.log('✅ Fresh token obtained from session');
          }
          return this.token;
        } else if (expiresAt && expiresAt > now) {
          // Token is expiring soon, try to refresh
          console.log('⏰ Token expiring soon, attempting refresh...');
          try {
            const { getSupabase } = await import('./database');
            const supabase = getSupabase();
            const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
            
            if (!refreshError && refreshData.session?.access_token) {
              console.log('✅ Token refreshed successfully');
              this.token = refreshData.session.access_token;
              return this.token;
            } else {
              console.log('❌ Token refresh failed, clearing token');
              this.token = null;
            }
          } catch (refreshError) {
            console.log('❌ Token refresh error:', refreshError);
            this.token = null;
          }
        } else {
          console.log('⏰ Token expired, clearing token');
          this.token = null;
        }
      } else {
        console.log('ℹ️ No valid session available - using public access');
      }
    } catch (error) {
      console.log('⚠️ No auth session available - using public access');
      this.token = null;
    }

    // No valid token available - return null for public requests
    return null;
  }

  private async getHeaders(requireAuth: boolean = false): Promise<HeadersInit> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    const token = await this.getValidToken();
    
    if (token) {
      // Use authenticated token
      headers['Authorization'] = `Bearer ${token}`;
    } else if (requireAuth) {
      // Auth required but no token available
      throw new Error('Authentication required but no valid session available');
    } else {
      // Use public anon key for non-authenticated requests
      headers['Authorization'] = `Bearer ${publicAnonKey}`;
    }

    return headers;
  }

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE}${endpoint}`;
    
    try {
      const headers = await this.getHeaders(false); // Public request - no auth required
      
      // Add timeout to prevent hanging requests
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout
      
      const response = await fetch(url, {
        ...options,
        headers: {
          ...headers,
          ...options.headers,
        },
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);

      // Handle 401 errors - clear token and retry once with fresh token
      if (response.status === 401) {
        console.log('401 error - clearing token and attempting retry');
        
        // Clear current token
        this.token = null;
        
        // For auth-required endpoints, try once more with fresh token
        if (endpoint.includes('/quiz/') || endpoint.includes('/game/') && options.method !== 'GET') {
          try {
            const { data } = await getSession();
            if (data.session?.access_token) {
              console.log('Retrying request with fresh token');
              this.token = data.session.access_token;
              
              // Retry the request once
              const retryHeaders = await this.getHeaders();
              const retryResponse = await fetch(url, {
                ...options,
                headers: {
                  ...retryHeaders,
                  ...options.headers,
                },
              });
              
              if (retryResponse.ok) {
                console.log('Retry succeeded with fresh token');
                return retryResponse.json();
              }
            }
          } catch (retryError) {
            console.warn('Token refresh retry failed:', retryError);
          }
        }
        
        // Get error message
        const errorText = await response.text();
        throw new Error(`Authentication failed: ${errorText}`);
      }

      if (!response.ok) {
        const errorText = await response.text();
        
        // Handle specific game status errors more gracefully
        if (response.status === 400 && errorText.includes('Game status check failed')) {
          console.log('⚠️ Game status error detected:', errorText);
          // Return a specific error object for game status issues
          return {
            success: false,
            error: 'GAME_STATUS_ERROR',
            message: errorText,
            statusCode: response.status
          } as T;
        }
        
        throw new Error(`API Error (${response.status}): ${errorText}`);
      }

      return response.json();
    } catch (error) {
      // Enhanced error handling for different types of fetch failures
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          console.warn(`Request timeout for ${endpoint}`);
          throw new Error('Network timeout - please check your connection and try again');
        } else if (error.message.includes('Failed to fetch')) {
          console.warn(`Network error for ${endpoint}:`, error);
          throw new Error('Network error - unable to connect to server. Please check your internet connection.');
        } else if (error.message.includes('TypeError: Failed to fetch')) {
          console.warn(`CORS or network error for ${endpoint}:`, error);
          throw new Error('Connection error - server may be unavailable. Please try again in a moment.');
        }
      }
      
      console.error(`API request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  // Health check endpoint - simple ping
  async healthCheck() {
    try {
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      
      // Use anon key for health check
      headers['Authorization'] = `Bearer ${publicAnonKey}`;
      
      // Use a shorter timeout for health check
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
      
      const response = await fetch(`${API_BASE}/health`, {
        method: 'GET',
        headers,
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        console.log('✅ Backend health check passed');
        return true;
      } else {
        console.warn('⚠️ Backend health check failed with status:', response.status);
        return false;
      }
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          console.warn('⏰ Backend health check timeout');
        } else if (error.message.includes('Failed to fetch')) {
          console.warn('🌐 Backend unreachable - network error');
        } else {
          console.warn('❌ Backend health check failed:', error.message);
        }
      }
      return false;
    }
  }

  // Auth endpoints
  async signup(userData: {
    email: string;
    password: string;
    name: string;
    school?: string;
  }) {
    return this.request<ApiResponse>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async getProfile() {
    try {
      return await this.requestWithAuth<ApiResponse>('/auth/profile');
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      
      console.log('🔐 Profile request error:', errorMsg);
      
      // Handle specific authentication errors
      if (errorMsg.includes('Authentication failed') || 
          errorMsg.includes('Invalid or expired token') ||
          errorMsg.includes('session expired') ||
          errorMsg.includes('No valid session') ||
          errorMsg.includes('401')) {
        console.log('🔐 Authentication error detected in profile request');
        
        // Clear the token since it's invalid
        this.clearToken();
        
        return {
          success: false,
          error: 'AUTHENTICATION_ERROR',
          message: 'Session expired or invalid token'
        } as ApiResponse;
      }
      
      // Handle network errors
      if (errorMsg.includes('Failed to fetch') || 
          errorMsg.includes('NetworkError') ||
          errorMsg.includes('timeout')) {
        console.log('🌐 Network error in profile request');
        return {
          success: false,
          error: 'NETWORK_ERROR',
          message: 'Network connection error'
        } as ApiResponse;
      }
      
      // Re-throw other errors
      throw error;
    }
  }

  async reconfirmEmail(email: string) {
    return this.request<ApiResponse>('/auth/reconfirm-email', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  // Quiz endpoints
  async saveQuiz(quizData: any) {
    return this.requestWithAuth<ApiResponse>('/quiz/save', {
      method: 'POST',
      body: JSON.stringify(quizData),
    });
  }

  async getQuizzes() {
    return this.requestWithAuth<ApiResponse>('/quiz/list');
  }

  async deleteQuiz(quizId: string) {
    return this.requestWithAuth<ApiResponse>(`/quiz/delete/${quizId}`, {
      method: 'DELETE',
    });
  }

  async updateQuiz(quizId: string, quizData: any) {
    return this.requestWithAuth<ApiResponse>(`/quiz/update/${quizId}`, {
      method: 'PUT',
      body: JSON.stringify(quizData),
    });
  }

  async saveGameSession(sessionData: any) {
    return this.requestWithAuth<ApiResponse>('/quiz/session/save', {
      method: 'POST',
      body: JSON.stringify(sessionData),
    });
  }

  async getGameSessions() {
    return this.requestWithAuth<ApiResponse>('/quiz/sessions');
  }

  // Upload image for quiz question
  async uploadQuizImage(imageFile: File) {
    const url = `${API_BASE}/quiz/upload-image`;
    
    try {
      // Get fresh session for authenticated requests
      const { data, error } = await getSession();
      
      if (error || !data.session?.access_token) {
        console.error('🔐 No valid session found for image upload');
        throw new Error('No valid session found - user must be logged in');
      }

      // Check if token is expired (with 10 minute buffer)
      const now = Math.floor(Date.now() / 1000);
      const expiresAt = data.session.expires_at;
      
      let token = data.session.access_token;
      
      if (expiresAt && expiresAt <= (now + 600)) {
        console.log('⏰ Session token expired during image upload, attempting refresh...');
        
        try {
          const { getSupabase } = await import('./database');
          const supabase = getSupabase();
          const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
          
          if (!refreshError && refreshData.session?.access_token) {
            console.log('✅ Token refreshed for image upload');
            token = refreshData.session.access_token;
            this.token = token;
          } else {
            console.error('❌ Token refresh failed during image upload');
            throw new Error('Session expired - user must log in again');
          }
        } catch (refreshError) {
          console.error('❌ Token refresh error during image upload:', refreshError);
          throw new Error('Session expired - user must log in again');
        }
      }

      // Create form data
      const formData = new FormData();
      formData.append('image', imageFile);

      // Make upload request with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        console.warn('⏰ Image upload timeout');
        controller.abort();
      }, 30000); // 30 second timeout for uploads

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          // Don't set Content-Type for FormData - browser will set it with boundary
        },
        body: formData,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let errorText;
        try {
          errorText = await response.text();
        } catch (textError) {
          errorText = `Could not read error response: ${textError}`;
        }
        
        console.error(`❌ Image upload failed:`, {
          status: response.status,
          error: errorText,
        });
        
        if (response.status === 401) {
          console.error('🔐 401 Authentication error in image upload');
          this.clearToken();
          throw new Error('Authentication failed - session expired or invalid token');
        }
        
        throw new Error(`Upload Error (${response.status}): ${errorText}`);
      }

      return response.json();
    } catch (error) {
      // Enhanced error handling for image uploads
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          console.error(`⏰ Image upload timeout`);
          throw new Error('Upload timeout - please try again with a smaller image');
        } else if (error.message.includes('Failed to fetch')) {
          console.error(`🌐 Network error in image upload`);
          throw new Error('Network error - unable to connect to server. Please check your internet connection.');
        }
      }
      
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error(`❌ Image upload failed:`, errorMsg);
      throw error;
    }
  }

  // Separate method for requests that require authentication
  private async requestWithAuth<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE}${endpoint}`;
    
    // Get fresh session for authenticated requests with better error handling
    try {
      const { data, error } = await getSession();
      
      if (error || !data.session?.access_token) {
        console.error('🔐 No valid session found for authenticated request');
        throw new Error('No valid session found - user must be logged in');
      }
      
      // Check if token is expired (with 10 minute buffer)
      const now = Math.floor(Date.now() / 1000);
      const expiresAt = data.session.expires_at;
      
      if (expiresAt && expiresAt <= (now + 600)) {
        console.log('⏰ Session token expired during authenticated request, attempting refresh...');
        
        try {
          const { getSupabase } = await import('./database');
          const supabase = getSupabase();
          const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
          
          if (!refreshError && refreshData.session?.access_token) {
            console.log('✅ Token refreshed for authenticated request');
            this.token = refreshData.session.access_token;
          } else {
            console.error('❌ Token refresh failed during authenticated request');
            this.token = null;
            throw new Error('Session expired - user must log in again');
          }
        } catch (refreshError) {
          console.error('❌ Token refresh error during authenticated request:', refreshError);
          this.token = null;
          throw new Error('Session expired - user must log in again');
        }
      } else {
        // Update token
        this.token = data.session.access_token;
        console.log('✅ Using valid auth token for authenticated request');
      }
      
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      if (errorMsg.includes('Session expired') || errorMsg.includes('No valid session')) {
        throw error; // Re-throw session errors as-is
      }
      console.error('🔐 Authentication setup failed:', errorMsg);
      throw new Error('Authentication required for this request');
    }
    
    // Make authenticated request with improved timeout and error handling
    try {
      const headers = await this.getHeaders(true); // Required auth
      
      // Add timeout for authenticated requests
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        console.warn(`⏰ Authenticated request timeout for ${endpoint}`);
        controller.abort();
      }, 15000); // 15 second timeout for auth requests
      
      const response = await fetch(url, {
        ...options,
        headers: {
          ...headers,
          ...options.headers,
        },
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);

      if (!response.ok) {
        let errorText;
        try {
          errorText = await response.text();
        } catch (textError) {
          errorText = `Could not read error response: ${textError}`;
        }
        
        console.error(`❌ Authenticated request failed for ${endpoint}:`, {
          status: response.status,
          error: errorText,
        });
        
        // Handle authentication errors specifically
        if (response.status === 401) {
          console.error('🔐 401 Authentication error in authenticated request');
          // Clear the invalid token
          this.clearToken();
          throw new Error('Authentication failed - session expired or invalid token');
        }
        
        // Handle specific game status errors more gracefully
        if (response.status === 400 && errorText.includes('Game status check failed')) {
          console.log('⚠️ Game status error detected:', errorText);
          return {
            success: false,
            error: 'GAME_STATUS_ERROR',
            message: errorText,
            statusCode: response.status
          } as T;
        }
        
        throw new Error(`API Error (${response.status}): ${errorText}`);
      }

      return response.json();
    } catch (error) {
      // Enhanced error handling for authenticated requests
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          console.error(`⏰ Authenticated request timeout for ${endpoint}`);
          throw new Error('Request timeout - please check your connection and try again');
        } else if (error.message.includes('Failed to fetch')) {
          console.error(`🌐 Network error in authenticated request for ${endpoint}`);
          throw new Error('Network error - unable to connect to server. Please check your internet connection.');
        } else if (error.message.includes('TypeError: Failed to fetch')) {
          console.error(`🔌 Connection error in authenticated request for ${endpoint}`);
          throw new Error('Connection error - server may be unavailable. Please try again in a moment.');
        }
      }
      
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error(`❌ Authenticated API request failed for ${endpoint}:`, errorMsg);
      throw error;
    }
  }

  // Game endpoints
  async createGame(gameData: {
    quizId: string;
    quizTitle: string;
    questions: any[];
  }) {
    console.log('Creating game with data:', { quizId: gameData.quizId, quizTitle: gameData.quizTitle, questionCount: gameData.questions.length });
    return this.requestWithAuth<ApiResponse>('/game/create', {
      method: 'POST',
      body: JSON.stringify(gameData),
    });
  }

  async joinGame(joinData: {
    gamePin: string;
    playerName: string;
    playerAvatar?: string;
  }) {
    return this.request<ApiResponse>('/game/join', {
      method: 'POST',
      body: JSON.stringify(joinData),
    });
  }

  async getGameSession(gameId: string) {
    // For students, always use public access. For teachers, try auth first
    // This ensures students never get blocked by auth issues
    try {
      // Always try public access first for better student experience
      return await this.request<ApiResponse>(`/game/${gameId}`);
    } catch (error) {
      // If public access fails, teachers can try with auth as fallback
      const errorMsg = error instanceof Error ? error.message : String(error);
      if (errorMsg.includes('401') || errorMsg.includes('Authentication')) {
        console.log('Public access failed, trying with auth (teacher fallback)');
        return await this.requestWithAuth<ApiResponse>(`/game/${gameId}`);
      }
      throw error;
    }
  }

  async getGameByPin(gamePin: string) {
    return this.request<ApiResponse>(`/game/pin/${gamePin}`);
  }

  async startGame(gameId: string) {
    console.log('Starting game:', gameId);
    return this.requestWithAuth<ApiResponse>(`/game/${gameId}/start`, {
      method: 'POST',
    });
  }

  async startQuestion(gameId: string, questionIndex: number) {
    return this.requestWithAuth<ApiResponse>(`/game/${gameId}/start-question`, {
      method: 'POST',
      body: JSON.stringify({ questionIndex }),
    });
  }

  async submitAnswer(answerData: {
    gameId: string;
    playerId: string;
    questionIndex: number;
    answerIndex: number;
    timeToAnswer?: number;
  }) {
    return this.request<ApiResponse>(`/game/${answerData.gameId}/answer`, {
      method: 'POST',
      body: JSON.stringify(answerData),
    });
  }

  async getQuestionResults(gameId: string, questionIndex: number) {
    return this.request<ApiResponse>(`/game/${gameId}/question/${questionIndex}/results`);
  }

  async nextQuestion(gameId: string) {
    return this.requestWithAuth<ApiResponse>(`/game/${gameId}/next`, {
      method: 'POST',
    });
  }

  async setGamePhase(gameId: string, phase: string) {
    return this.requestWithAuth<ApiResponse>(`/game/${gameId}/phase`, {
      method: 'POST',
      body: JSON.stringify({ phase }),
    });
  }

  async endGame(gameId: string) {
    return this.requestWithAuth<ApiResponse>(`/game/${gameId}/end`, {
      method: 'POST',
    });
  }

  async finishGame(gameId: string) {
    return this.requestWithAuth<ApiResponse>(`/game/${gameId}/finish`, {
      method: 'POST',
    });
  }
}

export const apiClient = new ApiClient();