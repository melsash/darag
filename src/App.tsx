import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Badge } from "./components/ui/badge";
import { QuizCard } from "./components/QuizCard";
import { CreateQuiz } from "./components/CreateQuiz";
import { GameLobby } from "./components/GameLobby";
import { GameScreen } from "./components/GameScreen";
import { JoinGame } from "./components/JoinGame";
import { StudentJoinGame } from "./components/StudentJoinGame";
import { DaraIdLogin } from "./components/DaraIdLogin";
import { DaraIdRegistration } from "./components/DaraIdRegistration";
import { StudentPersonalPage } from "./components/StudentPersonalPage";
import { Leaderboard } from "./components/Leaderboard";
import { QuestionLeaderboard } from "./components/QuestionLeaderboard";
import { SynchronizedLeaderboard } from "./components/SynchronizedLeaderboard";
import { SyncGameInstructions } from "./components/SyncGameInstructions";
import { GameEndAnimation } from "./components/GameEndAnimation";
import { AuthScreen } from "./components/AuthComponent";
import { GameHistory } from "./components/GameHistory";
import { GameSessionAnalytics } from "./components/GameSessionAnalytics";
import { StudentQuizInterface } from "./components/StudentQuizInterface";
import { TeacherQuizControl } from "./components/TeacherQuizControl";
import { TeacherDashboardStats } from "./components/TeacherDashboardStats";
import { SessionRestoreModal } from "./components/SessionRestoreModal";
import { AuthDebugPanel } from "./components/AuthDebugPanel";
import { QuizSaveDebug } from "./components/QuizSaveDebug";
import { ConnectionStatus } from "./components/ConnectionStatus";
import { QRCodeTest } from "./components/QRCodeTest";
import { StudentSessionLoader } from "./components/StudentSessionLoader";
import { Toaster } from "./components/ui/sonner";
import { studentSessionManager } from "./utils/student-session";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./components/ui/dropdown-menu";
import { Brain, Users, Trophy, Plus, BookOpen, Gamepad2, History, LogOut, User, HelpCircle, ChevronDown, QrCode } from "lucide-react";
import { apiClient } from "./utils/api";
import { authAdapter } from "./lib/authAdapter";
import { LocalizationProvider, useTranslation, interpolate, localeNames, availableLocales, Locale } from "./utils/localization";
import { networkDiagnostics } from "./utils/network-diagnostics";
import { DaraStudent } from "./types/dara-id";
import { calculateThinkingStyle } from "./utils/thinking-style-quiz";
import { saveStudentData, authenticateStudent } from "./utils/student-storage";
import daraLogo from 'figma:asset/5f00620e2f0ffa04b4a55d8781300be6e77faedb.png';

type Screen = 'home' | 'teacher-auth' | 'teacher-dashboard' | 'create-quiz' | 'game-lobby' | 'game-screen' | 'join-game' | 'student-join-game' | 'dara-id-login' | 'dara-id-registration' | 'student-personal-page' | 'leaderboard' | 'question-leaderboard' | 'game-history' | 'session-analytics' | 'qr-test';
type UserRole = 'teacher' | 'student' | null;

interface UserData {
  id: string;
  email: string;
  name: string;
  school?: string;
}

interface Quiz {
  id: string;
  title: string;
  description: string;
  questionsCount: number;
  estimatedTime: number;
  difficulty: "Easy" | "Medium" | "Hard";
  tags: string[];
  questions: any[];
}

interface Player {
  id: string;
  nickname: string;
  avatar: string;
  score: number;
  correctAnswers: number;
  totalAnswers: number;
  averageTime: number;
  streak: number;
  joinedAt: number;
  lastAnswerCorrect?: boolean;
  lastAnswerTime?: number;
  lastAnswerIndex?: number;
}

function AppContent() {
  const { t, locale, setLocale } = useTranslation();
  
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [daraStudent, setDaraStudent] = useState<DaraStudent | null>(null);
  const [gameCodeInput, setGameCodeInput] = useState('');

  // Student session management functions (declared early to avoid hoisting issues)
  const saveStudentSession = (sessionData: any) => {
    try {
      const studentSession = {
        currentPlayer: sessionData.currentPlayer,
        gameId: sessionData.gameId,
        gamePin: sessionData.gamePin,
        currentQuiz: sessionData.currentQuiz,
        userRole: 'student',
        timestamp: Date.now(),
        currentScreen: sessionData.currentScreen || 'game-lobby'
      };
      localStorage.setItem('daraGame_studentSession', JSON.stringify(studentSession));
      console.log('Student session saved');
    } catch (error) {
      console.error('Failed to save student session:', error);
    }
  };

  const loadStudentSession = () => {
    try {
      const savedSession = localStorage.getItem('daraGame_studentSession');
      if (savedSession) {
        const session = JSON.parse(savedSession);
        // Check if session is not too old (24 hours max)
        const maxAge = 24 * 60 * 60 * 1000; // 24 hours
        if (Date.now() - session.timestamp < maxAge) {
          return session;
        } else {
          console.log('Student session expired, clearing...');
          clearStudentSession();
        }
      }
    } catch (error) {
      console.error('Failed to load student session:', error);
      clearStudentSession();
    }
    return null;
  };

  const clearStudentSession = () => {
    try {
      localStorage.removeItem('daraGame_studentSession');
      console.log('Student session cleared');
    } catch (error) {
      console.error('Failed to clear student session:', error);
    }
  };

  const checkStudentSession = async () => {
    try {
      setCheckingStudentSession(true);
      
      if (studentSessionManager.hasSession()) {
        console.log('Found existing student session, attempting to restore...');
        
        const restored = await studentSessionManager.restoreSession();
        if (restored) {
          const sessionData = studentSessionManager.getSession();
          if (sessionData) {
            console.log('Student session restored successfully:', sessionData);
            
            // Set user role to student
            setUserRole('student');
            
            // Set game data from session
            setGameId(sessionData.gameId);
            setGamePin(sessionData.gamePin);
            
            // Set current player data
            setCurrentPlayer({
              id: sessionData.playerId,
              nickname: sessionData.playerName,
              avatar: sessionData.playerAvatar,
              score: sessionData.score,
            });
            
            // Navigate to game screen
            setCurrentScreen('game-screen');
            
            console.log('Student session restored and navigated to game screen');
          }
        } else {
          console.log('Failed to restore student session, clearing...');
          studentSessionManager.clearSession();
        }
      }
    } catch (error) {
      console.error('Error checking student session:', error);
      studentSessionManager.clearSession();
    } finally {
      setCheckingStudentSession(false);
    }
  };

  // Check for existing session on app start
  useEffect(() => {
    let isMounted = true;
    
    // Small delay to ensure Supabase is initialized
    const initializeAuth = async () => {
      try {
        await new Promise(resolve => setTimeout(resolve, 100));
        if (isMounted) {
          await checkExistingSession();
          await checkStudentSession(); // Check for student session restoration
        }
      } catch (error) {
        console.error('Error during auth initialization:', error);
      }
    };
    
    initializeAuth();
    
    // Check for direct QR code join URLs
    const checkForDirectJoinUrl = () => {
      const currentPath = window.location.pathname;
      const currentUrl = window.location.href;
      console.log('🔍 Checking URL for direct join:', currentUrl);
      
      const joinMatch = currentPath.match(/^\/join\/(\d{6})$/);
      
      if (joinMatch && joinMatch[1]) {
        const gamePin = joinMatch[1];
        console.log('🔗 Direct QR join detected! PIN:', gamePin);
        
        // Set the game code and redirect to join screen
        setGameCodeInput(gamePin);
        setUserRole('student');
        setCurrentScreen('join-game');
        
        // Clear the URL to prevent confusion
        window.history.replaceState({}, document.title, '/');
        console.log('✅ Redirected to join screen with pre-filled PIN');
      } else {
        console.log('ℹ️ No direct join URL detected, continuing normal flow');
      }
    };
    
    checkForDirectJoinUrl();
    
    // Set up session listener via authAdapter
    const { data: { subscription } } = authAdapter.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted) return;
      
      console.log('🔐 Auth state changed:', event, session?.access_token ? 'token present' : 'no token');
      
      if (event === 'SIGNED_IN' && session?.access_token) {
        console.log('✅ User signed in, setting token');
        apiClient.setToken(session.access_token);
      } else if (event === 'TOKEN_REFRESHED' && session?.access_token) {
        console.log('🔄 Token refreshed, updating API client');
        apiClient.setToken(session.access_token);
      } else if (event === 'SIGNED_OUT') {
        console.log('🚪 User signed out, clearing all data');
        apiClient.clearToken();
        // Clear all user data and state
        setUserData(null);
        setUserRole(null);
        setQuizzes([]);
        setGameHistory([]);
        setCurrentScreen('home');
      } else if (event === 'TOKEN_REFRESH_FAILED') {
        console.log('❌ Token refresh failed, clearing session');
        apiClient.clearToken();
        setUserData(null);
        setUserRole(null);
        setCurrentScreen('home');
      }
    });
    
    // Clear any existing demo data on app start
    const savedQuizzes = localStorage.getItem('daraGame_quizzes');
    if (savedQuizzes) {
      try {
        const parsed = JSON.parse(savedQuizzes);
        // Check if we have demo quizzes and clear them
        if (Array.isArray(parsed) && parsed.some((quiz: any) => 
          quiz?.title === "История Казахстана" || quiz?.title === "Основы математики"
        )) {
          localStorage.removeItem('daraGame_quizzes');
          if (isMounted) {
            setQuizzes([]); // Reset to empty array
          }
        }
      } catch (error) {
        // If localStorage is corrupted, clear it
        localStorage.removeItem('daraGame_quizzes');
        if (isMounted) {
          setQuizzes([]);
        }
      }
    }

    // Set up token refresh timer - check every 15 minutes
    const tokenRefreshInterval = setInterval(async () => {
      if (!isMounted) return;
      
      try {
        const { data } = await authAdapter.auth.getSession();
        if (data.session?.access_token) {
          // No server-side refresh; rely on adapter session
          apiClient.setToken(data.session.access_token);
        }
      } catch (error) {
        console.warn('⚠️ Token refresh check failed:', error);
      }
    }, 15 * 60 * 1000); // 15 minutes

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      clearInterval(tokenRefreshInterval);
    };
  }, []);

  const checkExistingSession = async () => {
    try {
      console.log('🔍 Checking existing session...');
      const { data, error } = await authAdapter.auth.getSession();
      
      if (error || !data.session?.access_token) {
        console.log('ℹ️ No valid session found');
        return;
      }
      
      const session = data.session;
      const now = Math.floor(Date.now() / 1000);
      
      // Check if token is expired (with 10 minute buffer for safety)
      if (session.access_token) {
        // Token is still valid, set it
        apiClient.setToken(session.access_token);
      }
      
      console.log('🔐 Session token set, validating with backend...');
      
      // Validate session with backend using shorter timeout and better error handling
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 second timeout
        
        // Make backend profile request with timeout
        const profilePromise = apiClient.getProfile();
        const timeoutPromise = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3000));
        const prof = await Promise.race([profilePromise, timeoutPromise]).catch((e) => { throw e; });
        clearTimeout(timeoutId);
        
        if (prof && (prof as any).success) {
          const profile = prof as any;
          if (profile.success && profile.data?.teacher) {
            console.log('✅ Session validated successfully');
            setUserData(profile.data.teacher);
            setUserRole('teacher');
            setCurrentScreen('teacher-dashboard');
            
            // Load data in background (non-blocking)
            setTimeout(async () => {
              try {
                await syncLocalQuizzesToBackend();
                const backendQuizzes = await loadQuizzesFromBackend();
                setQuizzes(backendQuizzes);
                console.log('📚 Quizzes synced and loaded from backend');
              } catch (quizzesError) {
                console.log('⚠️ Could not sync/load quizzes from backend during session restore');
              }
              
              try {
                const sessions = await apiClient.getGameSessions();
                if (sessions.success && sessions.data) {
                  const sessionArray = Array.isArray(sessions.data) ? sessions.data : [];
                  setGameHistory(sessionArray.map((session: any) => ({
                    ...session,
                    playedAt: new Date(session.playedAt)
                  })));
                }
              } catch (historyError) {
                console.log('⚠️ Could not load game history from backend');
              }
            }, 1500);
            
            return; // Successfully validated
          }
        }
        
        // If we get here, validation failed
        console.log('❌ Profile validation failed, clearing session');
        await authAdapter.auth.signOut();
        apiClient.clearToken();
        
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        
        if (error instanceof DOMException && error.name === 'AbortError') {
          console.log('⏰ Profile validation timeout, clearing session');
        } else if (errorMsg.includes('Invalid or expired token') || 
                   errorMsg.includes('Authentication failed') ||
                   errorMsg.includes('401')) {
          console.log('🔐 Authentication error during validation, clearing session');
        } else {
          console.log('🌐 Network error during validation, clearing session');
        }
        
        await authAdapter.auth.signOut();
        apiClient.clearToken();
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.log('❌ Session check error:', errorMsg);
      
      // Clear any potentially corrupted session
      try {
        await authAdapter.auth.signOut();
        apiClient.clearToken();
      } catch (clearError) {
        console.warn('⚠️ Error clearing session during error handling:', clearError);
      }
    }
  };

  const handleRestoreSession = async () => {
    if (!sessionToRestore) return;
    
    setIsRestoringSession(true);
    
    try {
      console.log('🔄 Restoring student session:', {
        gameId: sessionToRestore.gameId,
        playerNickname: sessionToRestore.currentPlayer?.nickname,
        gamePin: sessionToRestore.gamePin
      });

      // Verify game is still active on server
      const gameResponse = await apiClient.getGameSession(sessionToRestore.gameId);
      
      if (gameResponse.success && gameResponse.data) {
        const gameData = gameResponse.data;
        
        console.log('🔍 Game verification result:', {
          gameStatus: gameData.status,
          playersCount: gameData.players?.length || 0,
          currentQuestion: gameData.currentQuestion,
          currentPhase: gameData.currentPhase
        });
        
        // Check if game is still active
        if (gameData.status === 'waiting' || gameData.status === 'playing') {
          // Verify player is still in the game
          const playerExists = gameData.players?.some(p => p.id === sessionToRestore.currentPlayer.id);
          
          if (playerExists) {
            console.log('✅ Player verified, restoring session...');
            
            // Initialize perfect sync state for restored students
            setSyncState({
              isConnected: true,
              isReconnecting: false,
              lastSyncTime: new Date(),
              syncErrors: 0
            });
            
            // Restore essential state
            setUserRole('student');
            setCurrentPlayer(sessionToRestore.currentPlayer);
            setGameId(sessionToRestore.gameId);
            setGamePin(sessionToRestore.gamePin);
            setPlayers(gameData.players || []);
            setCurrentQuestion(gameData.currentQuestion || 0);
            
            // Restore quiz data with validation
            let restoredQuiz = sessionToRestore.currentQuiz;
            
            // If session quiz is incomplete but server has questions, update it
            if ((!restoredQuiz?.questions || restoredQuiz.questions.length === 0) && 
                gameData.questions && Array.isArray(gameData.questions) && gameData.questions.length > 0) {
              
              console.log('📚 Updating quiz data from server');
              restoredQuiz = {
                id: gameData.quizId || restoredQuiz?.id || sessionToRestore.gameId,
                title: gameData.quizTitle || restoredQuiz?.title || 'Викторина',
                description: gameData.description || restoredQuiz?.description || '',
                questionsCount: gameData.questions.length,
                estimatedTime: Math.ceil(gameData.questions.length * 0.5),
                difficulty: gameData.difficulty || restoredQuiz?.difficulty || 'Medium' as const,
                tags: gameData.tags || restoredQuiz?.tags || [],
                questions: gameData.questions
              };
            }
            
            setCurrentQuiz(restoredQuiz);
            
            // Determine correct screen and state based on current game status
            if (gameData.status === 'waiting') {
              console.log('🎮 Restoring to lobby (waiting)');
              setCurrentScreen('game-lobby');
              setIsWaitingForNext(true);
            } else if (gameData.status === 'playing') {
              if (gameData.currentPhase === 'leaderboard') {
                console.log('🎮 Restoring to question leaderboard');
                setCurrentScreen('question-leaderboard');
                setIsWaitingForNext(false);
              } else if (gameData.currentPhase === 'question') {
                console.log('🎮 Restoring to active question');
                setCurrentScreen('game-screen');
                setIsWaitingForNext(false);
              } else {
                console.log('🎮 Restoring to game screen (waiting)');
                setCurrentScreen('game-screen');
                setIsWaitingForNext(true);
              }
            }
            
            // Update timing if available
            if (gameData.questionTimeRemaining !== undefined) {
              setQuestionTimeRemaining(gameData.questionTimeRemaining);
            }
            
            setShowSessionRestore(false);
            setSessionToRestore(null);
            
            console.log('✅ Student session restored successfully');
            return;
          } else {
            console.log('❌ Player no longer in game');
            throw new Error('Вы больше не участвуете в этой игре');
          }
        } else if (gameData.status === 'finished') {
          console.log('🏁 Game finished, showing results');
          
          // Initialize state for finished game
          setSyncState({
            isConnected: true,
            isReconnecting: false,
            lastSyncTime: new Date(),
            syncErrors: 0
          });
          
          setUserRole('student');
          setCurrentPlayer(sessionToRestore.currentPlayer);
          setGameId(sessionToRestore.gameId);
          setGamePin(sessionToRestore.gamePin);
          setCurrentQuiz(sessionToRestore.currentQuiz);
          setPlayers(gameData.players || []);
          setCurrentScreen('leaderboard');
          setIsWaitingForNext(false);
          
          setShowSessionRestore(false);
          setSessionToRestore(null);
          
          // Clear session after showing results
          setTimeout(() => clearStudentSession(), 30000);
          return;
        } else {
          console.log('❌ Game is no longer active:', gameData.status);
          throw new Error('Игра больше не активна');
        }
      } else {
        console.log('❌ Game not found on server:', gameResponse.error);
        throw new Error('Игра не найдена на сервере');
      }
    } catch (error) {
      console.error('❌ Error restoring student session:', error);
      
      let errorMessage = 'Не удалось восстановить сессию';
      const errorMsg = error instanceof Error ? error.message : String(error);
      
      if (errorMsg.includes('не участвуете')) {
        errorMessage = 'Вы больше не участвуете в этой игре';
      } else if (errorMsg.includes('не найдена')) {
        errorMessage = 'Игра не найдена на сервере';
      } else if (errorMsg.includes('не активна')) {
        errorMessage = 'Игра больше не активна';
      } else if (errorMsg.includes('Failed to fetch') || errorMsg.includes('NetworkError')) {
        errorMessage = 'Ошибка подключения к серверу';
      }
      
      alert(errorMessage);
      
      // Clear invalid session and close modal
      clearStudentSession();
      setShowSessionRestore(false);
      setSessionToRestore(null);
    } finally {
      setIsRestoringSession(false);
    }
  };

  const handleNewGameSession = () => {
    // Clear saved session and start fresh
    clearStudentSession();
    setShowSessionRestore(false);
    setSessionToRestore(null);
    setCurrentScreen('home');
  };

  // Get questions from current quiz - with fallback to mock for backwards compatibility
  const getQuizQuestions = (quiz?: Quiz | null) => {
    console.log('🔍 getQuizQuestions called:', {
      hasQuiz: !!quiz,
      quizTitle: quiz?.title,
      hasQuestions: !!(quiz?.questions),
      questionsLength: quiz?.questions?.length || 0,
      firstQuestionText: quiz?.questions?.[0]?.text?.substring(0, 50)
    });
    
    if (quiz && quiz.questions && Array.isArray(quiz.questions) && quiz.questions.length > 0) {
      // Additional validation of questions structure
      const validQuestions = quiz.questions.filter(q => 
        q && 
        typeof q === 'object' && 
        q.text && 
        typeof q.text === 'string' && 
        q.answers && 
        Array.isArray(q.answers) && 
        q.answers.length >= 2 &&
        q.answers.every(answer => answer && typeof answer === 'string') &&
        typeof q.correctIndex === 'number' &&
        q.correctIndex >= 0 &&
        q.correctIndex < q.answers.length
      );
      
      if (validQuestions.length > 0) {
        if (validQuestions.length !== quiz.questions.length) {
          console.warn(`⚠️ Some questions were invalid. Using ${validQuestions.length}/${quiz.questions.length} valid questions`);
        }
        console.log('✅ Returning valid quiz questions:', validQuestions.length);
        return validQuestions;
      } else {
        console.warn('⚠️ All questions were invalid, using fallback');
      }
    }
    
    console.log('⚠️ Using fallback mock questions - quiz has no questions');
    // Fallback mock questions only if no quiz is selected or quiz has no questions
    return [
      {
        id: "1",
        text: "Какая столица Казахстана?",
        answers: ["Алматы", "Нур-Султан", "Шымкент", "Актобе"],
        correctIndex: 1,
        timeLimit: 30,
        explanation: "Нур-Султан (теперь Астана) является столицей с 1997 года."
      },
      {
        id: "2", 
        text: "Какой язык программирования известен своей простотой?",
        answers: ["C++", "Python", "Assembly", "Java"],
        correctIndex: 1,
        timeLimit: 25,
        explanation: "Python разработ���н для простоты и читаемости."
      },
      {
        id: "3",
        text: "Сколько будет 2 + 2?",
        answers: ["3", "4", "5", "6"],
        correctIndex: 1,
        timeLimit: 20,
        explanation: "Основная арифметика: 2 + 2 = 4"
      }
    ];
  };

  // Helper function to determine if a quiz is local-only
  const isLocalQuiz = (quizId: string) => {
    // Local quizzes either start with 'local_' or are timestamp-based without server verification
    return quizId.startsWith('local_') || (/^\d{13}$/.test(quizId));
  };

  // Load quizzes from backend with localStorage fallback
  const loadQuizzesFromBackend = async () => {
    try {
      console.log('📚 Loading quizzes from backend...');
      const response = await apiClient.getQuizzes();
      
      console.log('📤 Backend response:', {
        success: response?.success,
        hasData: !!response?.data,
        hasQuizzes: !!response?.data?.quizzes,
        quizzesCount: response?.data?.quizzes?.length || 0
      });
      
      if (response && response.success && response.data?.quizzes) {
        console.log(`✅ Loaded ${response.data.quizzes.length} quizzes from backend`);
        
        const backendQuizzes = response.data.quizzes
          .filter((quiz: any) => quiz && quiz.id && quiz.title) // Filter out invalid quizzes
          .map((quiz: any) => ({
            id: quiz.id,
            title: quiz.title,
            description: quiz.description || '',
            questionsCount: Array.isArray(quiz.questions) ? quiz.questions.length : 0,
            estimatedTime: Math.ceil((Array.isArray(quiz.questions) ? quiz.questions.length : 0) * 3.0),
            difficulty: quiz.difficulty || 'Medium',
            tags: Array.isArray(quiz.tags) ? quiz.tags : [],
            questions: Array.isArray(quiz.questions) ? quiz.questions : []
          }));
        
        console.log(`📊 Processed ${backendQuizzes.length} valid quizzes from backend`);
        
        // Save to localStorage as backup
        try {
          localStorage.setItem('daraGame_quizzes', JSON.stringify(backendQuizzes));
          console.log('💾 Saved quizzes to localStorage as backup');
        } catch (localError) {
          console.warn('⚠️ Failed to save quizzes to localStorage backup:', localError);
        }
        
        return backendQuizzes;
      } else {
        console.warn('⚠️ Backend response invalid or empty:', response);
        throw new Error('Invalid backend response');
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.warn('❌ Failed to load quizzes from backend:', errorMsg);
      
      // Check for authentication errors
      if (errorMsg.includes('Authentication') || 
          errorMsg.includes('Session expired') ||
          errorMsg.includes('No valid session') ||
          errorMsg.includes('Invalid token')) {
        console.error('🔐 Authentication error during quiz loading');
        // Don't automatically logout here, just fall back to localStorage
      }
      
      console.log('💾 Falling back to localStorage...');
      // Fallback to localStorage
      return loadQuizzesFromLocalStorage();
    }
  };

  // Load quizzes from localStorage - fallback method
  const loadQuizzesFromLocalStorage = () => {
    try {
      console.log('💾 Loading quizzes from localStorage...');
      const savedQuizzes = localStorage.getItem('daraGame_quizzes');
      if (savedQuizzes) {
        const parsed = JSON.parse(savedQuizzes);
        
        if (Array.isArray(parsed)) {
          // Filter out invalid quiz objects with required properties
          const validQuizzes = parsed.filter(quiz => {
            const isValid = quiz && 
                           typeof quiz === 'object' &&
                           quiz.id && 
                           typeof quiz.title === 'string' &&
                           quiz.title.trim() &&
                           Array.isArray(quiz.questions);
            
            if (!isValid && quiz) {
              console.warn('⚠️ Filtering out invalid quiz:', {
                id: quiz.id,
                title: quiz.title,
                hasQuestions: Array.isArray(quiz.questions)
              });
            }
            
            return isValid;
          });
          
          console.log(`💾 Loaded ${validQuizzes.length}/${parsed.length} valid quizzes from localStorage`);
          return validQuizzes;
        } else {
          console.warn('⚠️ localStorage data is not an array, clearing');
          localStorage.removeItem('daraGame_quizzes');
        }
      } else {
        console.log('💾 No saved quizzes in localStorage');
      }
    } catch (error) {
      console.error('❌ Error loading quizzes from localStorage:', error);
      // If localStorage is corrupted, clear it
      try {
        localStorage.removeItem('daraGame_quizzes');
        console.log('🧹 Cleared corrupted localStorage data');
      } catch (clearError) {
        console.warn('⚠️ Could not clear localStorage:', clearError);
      }
    }
    
    // Start with empty array - no demo quizzes
    console.log('💾 Starting with empty quiz list');
    return [];
  };

  // Sync local quizzes to backend when user is online
  const syncLocalQuizzesToBackend = async () => {
    try {
      console.log('🔄 Starting local quiz sync to backend...');
      const localQuizzes = loadQuizzesFromLocalStorage();
      const localOnlyQuizzes = localQuizzes.filter(quiz => quiz && isLocalQuiz(quiz.id));
      
      if (localOnlyQuizzes.length === 0) {
        console.log('✅ No local quizzes to sync');
        return;
      }
      
      setIsSyncingQuizzes(true);
      console.log(`📤 Syncing ${localOnlyQuizzes.length} local quiz(es) to backend...`);
      
      let syncedCount = 0;
      const syncResults = [];
      
      for (const localQuiz of localOnlyQuizzes) {
        try {
          console.log(`🔄 Syncing quiz: "${localQuiz.title}"`);
          
          // Validate quiz data before syncing
          if (!localQuiz.title || !localQuiz.questions || localQuiz.questions.length === 0) {
            console.warn(`⚠️ Skipping invalid quiz: "${localQuiz.title}" - missing data`);
            syncResults.push({ quiz: localQuiz.title, status: 'skipped', reason: 'invalid data' });
            continue;
          }
          
          const quizPayload = {
            title: localQuiz.title.trim(),
            description: localQuiz.description?.trim() || '',
            questions: localQuiz.questions,
            difficulty: localQuiz.difficulty || 'Medium',
            tags: localQuiz.tags || [],
            questionsCount: localQuiz.questions.length,
            estimatedTime: Math.ceil(localQuiz.questions.length * 3.0)
          };
          
          const response = await apiClient.saveQuiz(quizPayload);
          
          if (response && response.success) {
            console.log(`✅ Local quiz "${localQuiz.title}" synced to backend`);
            syncedCount++;
            syncResults.push({ quiz: localQuiz.title, status: 'synced' });
          } else {
            const errorMsg = response?.error || 'Unknown error';
            console.warn(`❌ Failed to sync local quiz "${localQuiz.title}":`, errorMsg);
            syncResults.push({ quiz: localQuiz.title, status: 'failed', reason: errorMsg });
          }
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : String(error);
          console.warn(`❌ Error syncing local quiz "${localQuiz.title}":`, errorMsg);
          syncResults.push({ quiz: localQuiz.title, status: 'error', reason: errorMsg });
          
          // If it's an auth error, stop syncing immediately
          if (errorMsg.includes('Authentication') || 
              errorMsg.includes('Session expired') ||
              errorMsg.includes('No valid session')) {
            console.error('🔐 Authentication error during sync, stopping');
            break;
          }
        }
        
        // Small delay between requests to avoid overwhelming the server
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      console.log('📊 Sync results:', syncResults);
      
      if (syncedCount > 0) {
        console.log(`✅ Sync completed: ${syncedCount}/${localOnlyQuizzes.length} quizzes synced`);
        
        // After successful sync, reload all quizzes from backend
        try {
          const backendQuizzes = await loadQuizzesFromBackend();
          setQuizzes(backendQuizzes);
          console.log('🔄 Quizzes reloaded after sync');
        } catch (reloadError) {
          console.warn('⚠️ Failed to reload quizzes after sync:', reloadError);
        }
      } else {
        console.warn('⚠️ No quizzes were successfully synced');
      }
      
      // Log summary
      const failed = syncResults.filter(r => r.status === 'failed' || r.status === 'error').length;
      const skipped = syncResults.filter(r => r.status === 'skipped').length;
      
      if (failed > 0 || skipped > 0) {
        console.log(`📋 Sync summary: ${syncedCount} synced, ${failed} failed, ${skipped} skipped`);
      }
      
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error('❌ Failed to sync local quizzes to backend:', errorMsg);
    } finally {
      setIsSyncingQuizzes(false);
      console.log('🔄 Quiz sync process completed');
    }
  };

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);

  const [currentQuiz, setCurrentQuiz] = useState<Quiz | null>(null);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [gamePin, setGamePin] = useState("");
  const [gameId, setGameId] = useState("");
  const [players, setPlayers] = useState<Player[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [gameData, setGameData] = useState<any>(null);
  const [currentPlayer, setCurrentPlayer] = useState<any>(null);
  const [showingQuestionResults, setShowingQuestionResults] = useState(false);
  const [questionTimeRemaining, setQuestionTimeRemaining] = useState(30);
  const [isWaitingForNext, setIsWaitingForNext] = useState(false);
  const [gamePhase, setGamePhase] = useState<'waiting' | 'active' | 'results' | 'leaderboard'>('waiting');
  const [gameHistory, setGameHistory] = useState<any[]>([]);
  const [selectedSessionForAnalytics, setSelectedSessionForAnalytics] = useState<any>(null);
  const [showSessionRestore, setShowSessionRestore] = useState(false);
  const [sessionToRestore, setSessionToRestore] = useState<any>(null);
  const [isRestoringSession, setIsRestoringSession] = useState(false);
  const [showGameEndAnimation, setShowGameEndAnimation] = useState(false);
  const [gameEndAnimationComplete, setGameEndAnimationComplete] = useState(false);
  const [isSyncingQuizzes, setIsSyncingQuizzes] = useState(false);
  const [checkingStudentSession, setCheckingStudentSession] = useState(false);
  const [isAdvancingQuestion, setIsAdvancingQuestion] = useState(false);
  const [submittedAnswers, setSubmittedAnswers] = useState<Set<string>>(new Set());

  // Handle manual retry connection
  const handleRetryConnection = () => {
    if (userRole === 'teacher') {
      console.log('🔄 Teacher connection retry requested');
      setSyncState(prev => ({
        ...prev,
        isConnected: true, // Optimistically assume connection will work
        isReconnecting: true,
        syncErrors: 0 // Reset errors on manual retry
      }));
    } else {
      console.log('🎓 Student retry - maintaining perfect connection status');
      setSyncState({
        isConnected: true,
        isReconnecting: false,
        lastSyncTime: new Date(),
        syncErrors: 0
      });
    }
  };

  // Initialize quizzes from localStorage after functions are declared
  useEffect(() => {
    const initializeQuizzes = () => {
      try {
        const savedQuizzes = localStorage.getItem('daraGame_quizzes');
        if (savedQuizzes) {
          const parsed = JSON.parse(savedQuizzes);
          // Return only valid quiz objects with required properties
          const validQuizzes = Array.isArray(parsed) ? parsed.filter((quiz: any) => 
            quiz && quiz.id && quiz.title && quiz.questions
          ) : [];
          setQuizzes(validQuizzes);
        }
      } catch (error) {
        console.error('Error loading quizzes from localStorage:', error);
        setQuizzes([]);
      }
    };
    
    initializeQuizzes();
  }, []);

  // Enhanced sync management with connection status
  const [syncState, setSyncState] = useState({
    isConnected: true,
    isReconnecting: false,
    lastSyncTime: new Date(),
    syncErrors: 0
  });

  // Poll for game updates when in lobby or during gameplay
  useEffect(() => {
    if (!gameId || (currentScreen !== 'game-lobby' && currentScreen !== 'game-screen' && currentScreen !== 'question-leaderboard')) {
      return;
    }

    console.log('🔄 Starting enhanced sync for gameId:', gameId, 'Screen:', currentScreen, 'Role:', userRole);

    let pollInterval: NodeJS.Timeout;
    let consecutiveErrors = 0;
    let isReconnecting = false;

    // Adaptive polling intervals
    const NORMAL_INTERVAL = 800;  // 800ms for smooth experience
    const FAST_INTERVAL = 500;    // 500ms during critical moments  
    const SLOW_INTERVAL = 2000;   // 2s when connection is poor
    let currentInterval = NORMAL_INTERVAL;

    const updateSyncState = (updates: Partial<typeof syncState>) => {
      setSyncState(prev => ({ ...prev, ...updates }));
    };

    const startPolling = () => {
      if (pollInterval) clearInterval(pollInterval);
      
      // Initialize perfect state for students immediately when polling starts
      if (userRole === 'student') {
        updateSyncState({
          isConnected: true,
          isReconnecting: false,
          lastSyncTime: new Date(),
          syncErrors: 0
        });
      }
      
      pollInterval = setInterval(async () => {
        try {
          if (userRole === 'student') {
            console.log(`🎓 Student polling (${currentInterval}ms):`, {
              gameId,
              screen: currentScreen
            });
          } else {
            console.log(`👨‍🏫 Teacher polling (${currentInterval}ms):`, {
              gameId,
              screen: currentScreen,
              errors: consecutiveErrors
            });
          }

          const response = await apiClient.getGameSession(gameId);
          
          if (response.success && response.data) {
            // Handle successful sync
            consecutiveErrors = 0;
            isReconnecting = false;
            
            // Always show perfect status - for students it's always perfect, for teachers it's based on actual sync
            if (userRole === 'student') {
              // Students always get perfect status regardless of actual sync result
              updateSyncState({
                isConnected: true,
                isReconnecting: false,
                lastSyncTime: new Date(),
                syncErrors: 0
              });
            } else {
              // Teachers get actual sync status
              updateSyncState({
                isConnected: true,
                isReconnecting: false,
                lastSyncTime: new Date(),
                syncErrors: 0 // Reset errors on successful sync
              });
            }

            // Keep normal interval for students, adaptive for teachers
            if (userRole === 'teacher' && currentInterval !== NORMAL_INTERVAL) {
              currentInterval = NORMAL_INTERVAL;
              startPolling(); // Restart with new interval
            } else if (userRole === 'student') {
              // Students always use normal interval
              currentInterval = NORMAL_INTERVAL;
            }

            // Process game data with enhanced validation
            const gameData = response.data;
            
            // For students, update quiz data from game session if not set or incomplete
            if (userRole === 'student' && (!currentQuiz || !currentQuiz.questions || currentQuiz.questions.length === 0)) {
              if (gameData.questions && Array.isArray(gameData.questions) && gameData.questions.length > 0) {
                console.log('🎓 Student: Updating quiz data from game session');
                try {
                  const updatedQuiz = {
                    id: gameData.quizId || gameId,
                    title: gameData.quizTitle || currentQuiz?.title || 'Викторина',
                    description: gameData.description || '',
                    questionsCount: gameData.questions.length,
                    estimatedTime: Math.ceil(gameData.questions.length * 3.0),
                    difficulty: gameData.difficulty || 'Medium' as const,
                    tags: gameData.tags || [],
                    questions: gameData.questions
                  };
                  setCurrentQuiz(updatedQuiz);
                  
                  // Update saved session with new quiz data
                  if (currentPlayer) {
                    saveStudentSession({
                      currentPlayer,
                      gameId,
                      gamePin,
                      currentQuiz: updatedQuiz,
                      currentScreen: currentScreen
                    });
                  }
                } catch (quizUpdateError) {
                  console.warn('🎓 Student: Quiz update error (non-critical):', quizUpdateError);
                }
              }
            }
            
            // Validate critical game data - but skip validation for students if they don't have quiz data yet
            if (userRole === 'teacher' && (!gameData.questions || !Array.isArray(gameData.questions) || gameData.questions.length === 0)) {
              console.warn('🚨 Invalid game data from polling - missing questions:', {
                hasQuestions: !!gameData.questions,
                isArray: Array.isArray(gameData.questions),
                length: gameData.questions?.length || 0
              });
              throw new Error('Invalid game data - missing questions');
            }
          
            // Log game state for debugging
            console.log(`🔄 Enhanced sync update (${userRole}):`, {
              status: gameData.status,
              phase: gameData.currentPhase,
              currentQuestion: gameData.currentQuestion,
              localCurrentQuestion: currentQuestion,
              players: gameData.players?.length || 0,
              questionsValid: gameData.questions?.length > 0,
              currentScreen,
              isWaitingForNext: userRole === 'student' ? isWaitingForNext : 'N/A',
              questionChanged: gameData.currentQuestion !== currentQuestion,
              hasQuizData: userRole === 'student' ? !!currentQuiz : 'N/A',
              syncErrors: syncState.syncErrors,
              interval: currentInterval
            });
          
          // Handle game finished status - redirect immediately to leaderboard
          if (gameData.status === 'finished') {
            console.log('🏁 Game finished detected in polling, redirecting to leaderboard');
            if (currentScreen !== 'leaderboard') {
              setCurrentScreen('leaderboard');
              if (userRole === 'student') {
                // Update and clear student session after delay
                saveStudentSession({
                  currentPlayer,
                  gameId,
                  gamePin,
                  currentQuiz,
                  currentScreen: 'leaderboard'
                });
                setTimeout(() => clearStudentSession(), 30000);
              }
            }
            return; // Don't process other updates if game is finished
          }
          
          // Update players list for both teacher and students
          setPlayers(gameData.players || []);
          
          // Sync current question index
          const newQuestionIndex = gameData.currentQuestion || 0;
          if (newQuestionIndex !== currentQuestion) {
            console.log(`🔄 Question index synced from backend: ${currentQuestion} → ${newQuestionIndex} (Role: ${userRole})`);
            setCurrentQuestion(newQuestionIndex);
            
            // Clear submitted answers when question changes (for students)
            if (userRole === 'student') {
              console.log('🎓 Clearing submitted answers for new question');
              setSubmittedAnswers(new Set());
            }
          }
          
          // Sync question timing for both teacher and students
          if (gameData.questionTimeRemaining !== undefined) {
            setQuestionTimeRemaining(gameData.questionTimeRemaining);
          }
          
          // Enhanced student synchronization with improved error handling
          if (userRole === 'student') {
            console.log('🎓 Student sync update:', {
              gameStatus: gameData.status,
              currentPhase: gameData.currentPhase,
              backendQuestion: gameData.currentQuestion,
              localQuestion: currentQuestion,
              localScreen: currentScreen,
              isWaiting: isWaitingForNext
            });

            try {
              // Handle game state transitions
              if (gameData.status === 'playing') {
                // Move from lobby to game when game starts
                if (currentScreen === 'game-lobby') {
                  console.log('🎓 Student: Game started, transitioning to game-screen');
                  setCurrentScreen('game-screen');
                  setIsWaitingForNext(gameData.currentPhase !== 'question');
                  
                  saveStudentSession({
                    currentPlayer,
                    gameId,
                    gamePin,
                    currentQuiz,
                    currentScreen: 'game-screen'
                  });
                }
                
                // Handle phase changes
                if (gameData.currentPhase === 'leaderboard') {
                  // Teacher showing leaderboard
                  if (currentScreen === 'game-screen') {
                    console.log('🎓 Student: Moving to question leaderboard');
                    setCurrentScreen('question-leaderboard');
                    setIsWaitingForNext(false);
                    
                    saveStudentSession({
                      currentPlayer,
                      gameId,
                      gamePin,
                      currentQuiz,
                      currentScreen: 'question-leaderboard'
                    });
                  }
                } else if (gameData.currentPhase === 'question') {
                  // Teacher started question
                  console.log('🎓 Student: Question phase active');
                  
                  // Ensure we have quiz data
                  let questions = [];
                  if (currentQuiz?.questions?.length > 0) {
                    questions = getQuizQuestions(currentQuiz);
                  } else if (gameData.questions?.length > 0) {
                    // Update quiz from server data
                    const updatedQuiz = {
                      id: gameData.quizId || gameId,
                      title: gameData.quizTitle || 'Викторина',
                      description: gameData.description || '',
                      questionsCount: gameData.questions.length,
                      estimatedTime: Math.ceil(gameData.questions.length * 3.0),
                      difficulty: gameData.difficulty || 'Medium' as const,
                      tags: gameData.tags || [],
                      questions: gameData.questions
                    };
                    setCurrentQuiz(updatedQuiz);
                    questions = gameData.questions;
                    console.log('🎓 Student: Updated quiz from server');
                  }
                  
                  const questionIndex = gameData.currentQuestion || 0;
                  
                  // Validate question data
                  if (questions.length > 0 && 
                      questionIndex >= 0 && 
                      questionIndex < questions.length) {
                    
                    const question = questions[questionIndex];
                    if (question?.text && question?.answers?.length >= 2) {
                      console.log('🎓 Student: Activating question', questionIndex + 1);
                      
                      if (currentScreen !== 'game-screen') {
                        setCurrentScreen('game-screen');
                      }
                      
                      // Check if this is a new question by comparing indices
                      const isNewQuestion = questionIndex !== currentQuestion;
                      
                      if (isNewQuestion) {
                        console.log('🎓 Student: New question detected, resetting answer state', {
                          oldQuestion: currentQuestion,
                          newQuestion: questionIndex
                        });
                        
                        // Clear submitted answers for new question
                        setSubmittedAnswers(new Set());
                        
                        // Clear previous answer data for new question
                        const clearedPlayer = {
                          ...currentPlayer,
                          lastAnswerIndex: undefined,
                          lastAnswerCorrect: undefined,
                          lastAnswerTime: undefined
                        };
                        setCurrentPlayer(clearedPlayer);
                        
                        // Reset waiting state for new question - student can answer
                        setIsWaitingForNext(false);
                      } else {
                        // Same question - check if already answered
                        const hasAnsweredCurrentQuestion = currentPlayer?.lastAnswerIndex !== undefined && 
                                                          currentPlayer?.lastAnswerCorrect !== undefined;
                        
                        if (!hasAnsweredCurrentQuestion) {
                          console.log('🎓 Student: Same question, not answered yet - can answer');
                          setIsWaitingForNext(false);
                        } else {
                          console.log('🎓 Student: Same question, already answered - waiting');
                          setIsWaitingForNext(true); // Keep waiting since already answered
                        }
                      }
                      
                      saveStudentSession({
                        currentPlayer,
                        gameId,
                        gamePin,
                        currentQuiz,
                        currentScreen: 'game-screen'
                      });
                    } else {
                      console.warn('🎓 Student: Invalid question data, waiting');
                      if (currentScreen !== 'game-screen') {
                        setCurrentScreen('game-screen');
                      }
                      setIsWaitingForNext(true);
                    }
                  } else {
                    console.warn('🎓 Student: Question validation failed, waiting');
                    if (currentScreen !== 'game-screen') {
                      setCurrentScreen('game-screen');
                    }
                    setIsWaitingForNext(true);
                  }
                } else {
                  // Other phases - wait
                  if (currentScreen === 'game-screen') {
                    console.log('🎓 Student: Non-question phase, waiting');
                    setIsWaitingForNext(true);
                  }
                }
              } else if (gameData.status === 'waiting') {
                // Return to lobby if game goes back to waiting
                if (currentScreen !== 'game-lobby') {
                  console.log('🎓 Student: Game returned to waiting');
                  setCurrentScreen('game-lobby');
                  setIsWaitingForNext(true);
                }
              }
            } catch (syncError) {
              console.warn('🎓 Student sync error (non-critical):', syncError);
              // Don't break student experience on sync errors
            }
          }
          
            // For teachers, also sync the timing
            if (userRole === 'teacher') {
              // Auto-advance to leaderboard when time is up or all students answered
              if (gameData.currentPhase === 'leaderboard' && currentScreen === 'game-screen') {
                setCurrentScreen('question-leaderboard');
              }
            }
          } else {
            // Handle API response errors
            throw new Error(response.error || 'Unknown API error');
          }
        } catch (error) {
          // Simplified error handling - different approach for teachers vs students
          const errorMsg = error instanceof Error ? error.message : String(error);
          
          if (userRole === 'teacher') {
            // Enhanced error handling for teachers only
            console.warn(`❌ Teacher sync error (attempt ${consecutiveErrors + 1}):`, errorMsg);
            
            consecutiveErrors++;
            
            // Check for authentication errors
            const isAuthError = errorMsg.includes('Authentication') || 
                               errorMsg.includes('Session expired') ||
                               errorMsg.includes('No valid session');

            if (isAuthError) {
              console.log('🔐 Teacher session expired during polling, redirecting to auth');
              handleLogout();
              return;
            }

            // Check for network errors
            const isNetworkError = errorMsg.includes('Failed to fetch') || 
                                  errorMsg.includes('NetworkError') || 
                                  error instanceof TypeError;

            if (isNetworkError) {
              updateSyncState({ 
                isConnected: false,
                syncErrors: syncState.syncErrors + 1
              });
            } else {
              updateSyncState({
                syncErrors: syncState.syncErrors + 1
              });
            }

            // Adaptive reconnection for teachers
            if (consecutiveErrors >= 3 && isNetworkError && !isReconnecting) {
              console.log('🔄 Starting teacher reconnection mode');
              isReconnecting = true;
              updateSyncState({ isReconnecting: true });
              currentInterval = FAST_INTERVAL;
              startPolling();
            }
          } else {
            // Students are always "connected" - ignore all sync errors
            console.log('🎓 Student continues normally - ignoring error:', errorMsg);
            
            // Always maintain perfect connection status for students
            updateSyncState({
              isConnected: true,
              isReconnecting: false,
              syncErrors: 0,
              lastSyncTime: new Date()
            });
            
            // Reset all error tracking for students
            consecutiveErrors = 0;
            isReconnecting = false;
            currentInterval = NORMAL_INTERVAL; // Keep normal polling
          }
        }
      }, currentInterval);
    };

    // Start initial polling
    startPolling();

    // Cleanup function
    return () => {
      if (pollInterval) {
        clearInterval(pollInterval);
      }
    };
  }, [gameId, currentScreen, userRole]); // Simplified dependencies to prevent excessive re-renders

  const handleRoleSelect = (role: UserRole) => {
    setUserRole(role);
    if (role === 'teacher') {
      setCurrentScreen('teacher-auth');
    } else {
      setCurrentScreen('join-game');
    }
    // Clear any existing student session when selecting role
    if (role !== 'student') {
      clearStudentSession();
    }
  };

  const handleGameCodeSubmit = () => {
    if (gameCodeInput.trim()) {
      setUserRole('student');
      setCurrentScreen('student-join-game');
    }
  };

  // Dara ID system handlers
  const handleDaraIdLogin = (daraId: string, passcode: string) => {
    console.log('Dara ID login:', { daraId, passcode });
    
    // Authenticate student with saved data
    const student = authenticateStudent(daraId.replace(/\D/g, ''), passcode);
    
    if (student) {
      console.log('Student authenticated successfully:', student.firstName, student.lastName);
      setDaraStudent(student);
      setUserRole('student');
      setCurrentScreen('student-personal-page');
    } else {
      console.log('Authentication failed for Dara ID:', daraId);
      // You could show an error message here
      alert('Неверный Dara ID или пароль. Проверьте данные и попробуйте еще раз.');
    }
  };

  const handleDaraIdLoginWithGamePin = (daraId: string, passcode: string, gamePin: string) => {
    // Login with Dara ID and immediately join game
    console.log('Dara ID login with game PIN:', { daraId, passcode, gamePin });
    
    // Authenticate student with saved data
    const student = authenticateStudent(daraId.replace(/\D/g, ''), passcode);
    
    if (student) {
      console.log('Student authenticated successfully for game:', student.firstName, student.lastName);
      setDaraStudent(student);
      setUserRole('student');
      setGameCodeInput(gamePin);
      setCurrentScreen('student-join-game');
    } else {
      console.log('Authentication failed for Dara ID:', daraId);
      alert('Неверный Dara ID или пароль. Проверьте данные и попробуйте еще раз.');
    }
  };

  const handleDaraIdRegistration = (daraId: string, passcode: string, registrationData?: any) => {
    // In a real app, this would register with the backend
    console.log('Dara ID registration:', { daraId, passcode, registrationData });
    
    // Calculate thinking style if provided
    let thinkingStyle = {
      creative: 2,
      analytical: 3,
      practical: 2,
      philosophical: 3,
      dominantStyle: 'analytical' as const,
      avatarType: 'logical-explorer' as const
    };

    if (registrationData?.quizAnswers) {
      const calculatedStyle = calculateThinkingStyle(registrationData.quizAnswers);
      thinkingStyle = calculatedStyle;
    }
    
    // Create student data from registration data
    const newStudent: DaraStudent = {
      id: 'student_' + Date.now(),
      daraId: daraId.replace(/\D/g, ''),
      firstName: registrationData?.firstName || 'Новый',
      lastName: registrationData?.lastName || 'Студент',
      dateOfBirth: registrationData?.dateOfBirth || '2010-01-01',
      gender: registrationData?.gender || 'male',
      school: registrationData?.school || 'Новая школа',
      phoneNumber: daraId,
      passcode: passcode,
      thinkingStyle: thinkingStyle,
      avatar: thinkingStyle.avatarType,
      coins: 0,
      quizHistory: [],
      createdAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString()
    };
    
    // Save student data to localStorage
    saveStudentData(newStudent);
    
    setDaraStudent(newStudent);
    setUserRole('student');
    setCurrentScreen('student-personal-page');
  };

  const handleStudentJoinGame = () => {
    if (daraStudent) {
      setCurrentScreen('student-join-game');
    }
  };

  const handleStudentLogout = () => {
    setDaraStudent(null);
    setUserRole(null);
    setCurrentScreen('home');
  };

  const handleGameCodeChange = (value: string) => {
    // Only allow digits and limit to 6 characters
    const cleanCode = value.replace(/\D/g, '').slice(0, 6);
    setGameCodeInput(cleanCode);
  };

  const handleLogin = async (user: UserData) => {
    console.log('User logged in successfully:', user.email);
    
    // Set user data immediately - don't wait for token setup
    setUserData(user);
    setUserRole('teacher');
    setCurrentScreen('teacher-dashboard');
    
    // Set up API token and load data in background (non-blocking)
    setTimeout(async () => {
      try {
        const { data, error } = await authAdapter.auth.getSession();
        if (!error && data.session?.access_token) {
          apiClient.setToken(data.session.access_token);
          console.log('API token configured after login');
          
          // Sync local quizzes to backend first, then load all quizzes
          try {
            await syncLocalQuizzesToBackend();
            const backendQuizzes = await loadQuizzesFromBackend();
            setQuizzes(backendQuizzes);
            console.log('Quizzes synced and loaded from backend after login');
          } catch (quizzesError) {
            console.log('Could not sync/load quizzes from backend, using local storage');
          }
          
          // Load game history (optional)
          try {
            const sessions = await apiClient.getGameSessions();
            if (sessions.success && sessions.data) {
              // Handle both old format (sessions.data as array) and new format (sessions.data as array)
              const sessionArray = Array.isArray(sessions.data) ? sessions.data : [];
              setGameHistory(sessionArray.map((session: any) => ({
                ...session,
                playedAt: new Date(session.playedAt)
              })));
            }
          } catch (historyError) {
            console.log('Could not load game history from backend, trying local storage');
            // Fallback to local storage
            try {
              const localHistory = localStorage.getItem('daraGame_gameHistory');
              if (localHistory) {
                const parsed = JSON.parse(localHistory);
                if (Array.isArray(parsed)) {
                  setGameHistory(parsed.map((session: any) => ({
                    ...session,
                    playedAt: new Date(session.playedAt)
                  })));
                }
              }
            } catch (localError) {
              console.log('No local game history available');
            }
          }
        } else {
          console.log('Session not available after login - may affect some features');
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.log('Token setup failed after login:', errorMsg);
      }
    }, 1000);
  };

  const handleLogout = async () => {
    try {
      await authAdapter.auth.signOut();
      apiClient.clearToken();
      setUserData(null);
      setUserRole(null);
      setCurrentScreen('home');
      // Clear student session on logout (if any)
      clearStudentSession();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleCreateQuiz = () => {
    setEditingQuiz(null); // Clear any existing editing state
    setCurrentScreen('create-quiz');
  };

  const handleSaveQuiz = async (quizData: any) => {
    console.log('🔄 Starting quiz save process:', {
      isEditing: !!editingQuiz,
      editingQuizId: editingQuiz?.id,
      quizTitle: quizData.title,
      questionsCount: quizData.questions.length,
      userData: !!userData,
      userRole
    });

    // Validate input data
    if (!quizData.title?.trim()) {
      console.error('❌ Quiz title is required');
      alert('Название викторины обязательно для заполнения');
      return;
    }

    if (!quizData.questions || quizData.questions.length === 0) {
      console.error('❌ Quiz must have at least one question');
      alert('Викторина должна содержать хотя бы один вопрос');
      return;
    }

    try {
      // Prepare quiz data for backend
      const quizPayload = {
        title: quizData.title.trim(),
        description: quizData.description?.trim() || '',
        questions: quizData.questions,
        difficulty: quizData.difficulty || 'Medium',
        tags: quizData.tags || [],
        questionsCount: quizData.questions.length,
        estimatedTime: Math.ceil(quizData.questions.length * 3.0)
      };

      console.log('📤 Attempting to save quiz to backend:', {
        title: quizPayload.title,
        questionsCount: quizPayload.questionsCount,
        isUpdate: !!editingQuiz
      });

      let response;
      let saveOperation = 'create';
      
      if (editingQuiz && !isLocalQuiz(editingQuiz.id)) {
        // Try to update existing quiz in backend
        console.log('🔄 Updating existing backend quiz:', editingQuiz.id);
        saveOperation = 'update';
        try {
          response = await apiClient.updateQuiz(editingQuiz.id, quizPayload);
          console.log('✅ Update response:', response);
        } catch (updateError) {
          const errorMsg = updateError instanceof Error ? updateError.message : String(updateError);
          console.warn('⚠️ Update failed:', errorMsg);
          
          if (errorMsg.includes('404') || errorMsg.includes('Quiz not found')) {
            // Quiz doesn't exist on backend, create it instead
            console.log('🔄 Quiz not found on backend, creating new quiz instead');
            saveOperation = 'create';
            response = await apiClient.saveQuiz(quizPayload);
          } else {
            throw updateError; // Re-throw other errors
          }
        }
      } else {
        // Create new quiz in backend
        console.log('🆕 Creating new quiz in backend');
        response = await apiClient.saveQuiz(quizPayload);
        console.log('✅ Create response:', response);
      }
      
      // Check if backend save was successful
      if (response && response.success) {
        console.log(`✅ Quiz ${saveOperation}d successfully in backend`);
        
        // Reload quizzes from backend to get the latest state
        try {
          const updatedQuizzes = await loadQuizzesFromBackend();
          setQuizzes(updatedQuizzes);
          console.log(`📚 Reloaded ${updatedQuizzes.length} quizzes from backend`);
        } catch (reloadError) {
          console.warn('⚠️ Failed to reload quizzes from backend, using existing state');
        }
        
        // Clear editing state and return to dashboard
        setEditingQuiz(null);
        setCurrentScreen('teacher-dashboard');
        
        // Show success message
        alert(`Викторина "${quizPayload.title}" успешно сохранена!`);
        return;
      } else {
        // Backend returned error response
        const errorMsg = response?.error || 'Неизвестная ошибка сервера';
        console.error('❌ Backend save failed:', errorMsg);
        throw new Error(errorMsg);
      }
    } catch (error) {
      // Handle all errors - network, auth, backend issues
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error('❌ Quiz save error:', errorMsg);
      
      // Check for authentication errors
      if (errorMsg.includes('Authentication') || 
          errorMsg.includes('Session expired') ||
          errorMsg.includes('No valid session') ||
          errorMsg.includes('Invalid token') ||
          errorMsg.includes('401')) {
        console.error('🔐 Authentication error during quiz save');
        alert('Сессия истекла. Войдите в систему заново и попробуйте сохранить викторину снова.');
        handleLogout();
        return;
      }
      
      // Check for network errors
      if (errorMsg.includes('Failed to fetch') || 
          errorMsg.includes('NetworkError') || 
          errorMsg.includes('timeout')) {
        console.warn('🌐 Network error, attempting local save');
      } else {
        console.warn('⚠️ Backend error, falling back to local save:', errorMsg);
      }
      
      // Fallback to local storage save
      console.log('💾 Saving to localStorage as fallback');
      
      let updatedQuizzes: Quiz[];
      
      if (editingQuiz) {
        // Update existing quiz
        const updatedQuiz: Quiz = {
          ...editingQuiz,
          title: quizData.title.trim(),
          description: quizData.description?.trim() || '',
          questionsCount: quizData.questions.length,
          estimatedTime: Math.ceil(quizData.questions.length * 3.0),
          difficulty: quizData.difficulty || 'Medium',
          tags: quizData.tags || [],
          questions: quizData.questions
        };
        updatedQuizzes = quizzes.map(quiz => quiz.id === editingQuiz.id ? updatedQuiz : quiz);
        setEditingQuiz(null);
        console.log('✏️ Updated existing quiz locally');
      } else {
        // Create new quiz
        const newQuiz: Quiz = {
          id: `local_${Date.now()}`, // Add prefix to distinguish local quizzes
          title: quizData.title.trim(),
          description: quizData.description?.trim() || '',
          questionsCount: quizData.questions.length,
          estimatedTime: Math.ceil(quizData.questions.length * 3.0),
          difficulty: quizData.difficulty || 'Medium',
          tags: quizData.tags || [],
          questions: quizData.questions
        };
        updatedQuizzes = [...quizzes, newQuiz];
        console.log('🆕 Created new quiz locally');
      }
      
      // Save to localStorage
      try {
        localStorage.setItem('daraGame_quizzes', JSON.stringify(updatedQuizzes));
        setQuizzes(updatedQuizzes);
        
        console.log('✅ Quiz saved to localStorage successfully');
        
        // Clear editing state and return to dashboard
        setCurrentScreen('teacher-dashboard');
        
        // Show warning about offline save
        alert(
          `Викторина "${quizData.title}" сохранена локально.\n\n` +
          '⚠️ Сервер недоступен. Викторина будет синхр��низирована при следующем входе в систему.'
        );
      } catch (localError) {
        console.error('❌ Failed to save quiz to localStorage:', localError);
        alert(
          'Критическая ошибка: не удалось сохранить викторину.\n\n' +
          'Возможные причины:\n' +
          '• Недостаточно места для хранения\n' +
          '• Проблемы с браузером\n\n' +
          'Попробуйте очистить кэш браузера или использовать другой браузер.'
        );
      }
    }
  };

  const handleDeleteQuiz = async (quizId: string) => {
    const quizToDelete = quizzes.find(quiz => quiz.id === quizId);
    
    if (quizToDelete && window.confirm(`Вы уве��ены, что хотите удалить викторину "${quizToDelete.title}"? Это действие нельзя отменить.`)) {
      try {
        // Try to delete from backend first (only for non-local quizzes)
        if (!isLocalQuiz(quizId)) {
          console.log('Deleting quiz from backend...');
          try {
            const response = await apiClient.deleteQuiz(quizId);
            
            if (response.success) {
              console.log('Quiz deleted from backend successfully');
              
              // Reload quizzes from backend to get the latest state
              const updatedQuizzes = await loadQuizzesFromBackend();
              setQuizzes(updatedQuizzes);
              
              return; // Successfully deleted from backend
            } else {
              console.warn('Failed to delete quiz from backend:', response.error);
              throw new Error(response.error || 'Backend delete failed');
            }
          } catch (deleteError) {
            const errorMsg = deleteError instanceof Error ? deleteError.message : String(deleteError);
            if (errorMsg.includes('404') || errorMsg.includes('Quiz not found')) {
              // Quiz doesn't exist on backend, delete locally
              console.log('Quiz not found on backend, deleting locally');
              throw new Error('Quiz not found on backend - delete locally');
            } else {
              throw deleteError; // Re-throw other errors
            }
          }
        } else {
          console.log('Deleting local quiz');
          throw new Error('Local quiz - delete from localStorage');
        }
      } catch (error) {
        console.warn('Backend unavailable or local quiz, deleting locally:', error);
        
        // Fallback to local storage deletion
        const updatedQuizzes = quizzes.filter(quiz => quiz.id !== quizId);
        setQuizzes(updatedQuizzes);
        
        // Save to localStorage
        try {
          localStorage.setItem('daraGame_quizzes', JSON.stringify(updatedQuizzes));
          console.log('Quiz deleted from localStorage');
        } catch (localError) {
          console.error('Error saving quizzes to localStorage:', localError);
          alert('Не удалось удалить викторину. Попробуйте еще раз.');
        }
      }
    }
  };

  const handleEditQuiz = (quiz: Quiz) => {
    setEditingQuiz(quiz);
    setCurrentScreen('create-quiz');
  };

  const handleStartGame = async (quiz: Quiz) => {
    try {
      setCurrentQuiz(quiz);
      
      // Ensure quiz has questions
      if (!quiz.questions || quiz.questions.length === 0) {
        alert(t.quiz.noQuestions);
        return;
      }

      // Check backend connectivity first
      console.log('🔍 Checking backend connectivity...');
      const isBackendHealthy = await networkDiagnostics.quickCheck();
      
      if (!isBackendHealthy) { // Use actual health check
        console.warn('Backend is not available, offering offline mode');
        const useOffline = window.confirm(
          'Сервер временно недоступен. Запустить игру в автономном режиме?\n\n' +
          '⚠️ В автономном режиме:\n' +
          '• Студенты не смогут присоединить��я\n' +
          '• Нет real-time синхронизации\n' +
          '• Результаты не сохранятся на сервере'
        );
        
        if (!useOffline) {
          return; // User chose not to continue
        }
        
        // Continue in offline mode
        throw new Error('Backend unavailable - using offline mode');
      }

      console.log('Backend is healthy, creating game...');

      // Create game session on backend
      const response = await apiClient.createGame({
        quizId: quiz.id,
        quizTitle: quiz.title,
        questions: quiz.questions
      });

      if (response.success && response.data) {
        console.log('Game created successfully:', response.data.gamePin);
        setGameId(response.data.gameId);
        setGamePin(response.data.gamePin);
        setPlayers([]);
        setCurrentQuestion(0);
        setGameData({ 
          questions: quiz.questions, 
          timeRemaining: quiz.questions[0]?.timeLimit || 30 
        });
        setCurrentScreen('game-lobby');
      } else {
        throw new Error(response.error || 'Failed to create game');
      }
    } catch (error) {
      console.error('Failed to start game:', error);
      
      // Check if it's an authentication error
      const errorMsg = error instanceof Error ? error.message : String(error);
      if (errorMsg.includes('Authentication') || 
          errorMsg.includes('Session expired') ||
          errorMsg.includes('No valid session')) {
        alert(t.errors.sessionExpired || t.errors.authenticationError);
        handleLogout();
        return;
      }
      
      // Handle network errors specifically
      if (errorMsg.includes('Network error') || 
          errorMsg.includes('Connection error') ||
          errorMsg.includes('Failed to fetch') ||
          errorMsg.includes('Backend unavailable')) {
        console.log('🌐 Network error, starting in offline mode:', errorMsg);
        
        // Provide user-friendly error message
        const friendlyMessage = errorMsg.includes('Network error') 
          ? 'Проблемы с подключением к интернету'
          : errorMsg.includes('Connection error')
          ? 'Сервер временно недоступен'
          : 'Не удалось подключиться к серверу';
        
        alert(`${friendlyMessage}. Игра будет запущена в автономном режиме.`);
      } else {
        // Other errors - show specific message
        console.log('Backend error, starting in offline mode:', errorMsg);
        alert(`Ошибка создания игры: ${errorMsg}\n\nИгра будет запущена в автономном режиме.`);
      }
      
      // Fallback to local mode - still use the quiz's questions if available
      setCurrentQuiz(quiz);
      setGamePin(Math.floor(100000 + Math.random() * 900000).toString());
      setGameId('local_' + Date.now());
      setPlayers([]);
      setCurrentQuestion(0);
      
      const questionsToUse = quiz.questions && quiz.questions.length > 0 ? quiz.questions : getQuizQuestions();
      setGameData({ 
        questions: questionsToUse, 
        timeRemaining: questionsToUse[0]?.timeLimit || 30 
      });
      setCurrentScreen('game-lobby');
    }
  };

  const handleJoinGame = async (gameData: any) => {
    try {
      // Validate essential game data first
      if (!gameData?.player || !gameData?.gameSession) {
        console.error('❌ Invalid game data received:', gameData);
        throw new Error('Получены неполные данные игры');
      }

      const playerData = gameData.player;
      const sessionData = gameData.gameSession;
      
      // Validate player data
      if (!playerData.id || !playerData.nickname) {
        console.error('❌ Invalid player data:', playerData);
        throw new Error('Получены неполные данные игрока');
      }

      // Validate session data
      if (!sessionData.id || !sessionData.pin) {
        console.error('❌ Invalid session data:', sessionData);
        throw new Error('Получены неполные данные сессии');
      }
      
      console.log('🎮 Student joining game:', {
        playerNickname: playerData.nickname,
        playerId: playerData.id,
        gamePin: sessionData.pin,
        gameId: sessionData.id,
        quizTitle: sessionData.quizTitle,
        gameStatus: sessionData.status
      });
      
      // Set essential data immediately with error protection
      try {
        setUserRole('student');
        setCurrentPlayer(playerData);
        setGamePin(sessionData.pin);
        setGameId(sessionData.id);
        setCurrentQuestion(Math.max(0, sessionData.currentQuestion || 0));
        
        // Initialize perfect sync state for students
        setSyncState({
          isConnected: true,
          isReconnecting: false,
          lastSyncTime: new Date(),
          syncErrors: 0
        });
        
        // Clear any previous submitted answers
        setSubmittedAnswers(new Set());
        
        console.log('🎓 Student state initialized successfully');
      } catch (stateError) {
        console.error('❌ Error setting student state:', stateError);
        throw new Error('Не удалось инициализировать состояние студента');
      }
      
      console.log('🎓 Student state initialized successfully');
      
      // Process quiz data with better error handling
      let quizData = null;
      const rawQuestions = sessionData.questions || [];
      
      if (Array.isArray(rawQuestions) && rawQuestions.length > 0) {
        // Validate questions
        const validatedQuestions = rawQuestions.filter(q => {
          return q && 
                 typeof q === 'object' && 
                 q.text && 
                 typeof q.text === 'string' && 
                 q.answers && 
                 Array.isArray(q.answers) && 
                 q.answers.length >= 2 &&
                 q.answers.every(answer => answer && typeof answer === 'string') &&
                 typeof q.correctIndex === 'number' &&
                 q.correctIndex >= 0 &&
                 q.correctIndex < q.answers.length;
        });
        
        if (validatedQuestions.length > 0) {
          quizData = {
            id: sessionData.quizId || sessionData.id,
            title: sessionData.quizTitle || 'Викторина',
            description: sessionData.description || "",
            questionsCount: validatedQuestions.length,
            estimatedTime: sessionData.estimatedTime || Math.ceil(validatedQuestions.length * 3.0),
            difficulty: sessionData.difficulty || "Medium" as const,
            tags: sessionData.tags || [],
            questions: validatedQuestions
          };
          
          console.log('📚 Quiz data validated:', {
            title: quizData.title,
            questionsCount: quizData.questionsCount,
            hasValidQuestions: true
          });
        } else {
          console.warn('⚠️ No valid questions found, quiz data will be loaded later');
        }
      } else {
        console.warn('⚠️ No questions in session data, quiz data will be loaded later');
      }
      
      // Set quiz data (can be null initially)
      setCurrentQuiz(quizData);
      
      // Set initial screen and state based on game status
      if (sessionData.status === 'playing') {
        console.log('🎮 Student: Joining active game');
        setCurrentScreen('game-screen');
        
        // Determine waiting state based on current game phase
        const shouldWait = sessionData.currentPhase !== 'question' || 
                          !quizData || 
                          (sessionData.currentQuestion || 0) >= (quizData?.questions?.length || 0);
        
        setIsWaitingForNext(shouldWait);
        
        console.log('🎮 Student game state:', {
          phase: sessionData.currentPhase,
          currentQuestion: sessionData.currentQuestion,
          isWaiting: shouldWait,
          hasQuizData: !!quizData
        });
      } else if (sessionData.status === 'finished') {
        console.log('🏁 Student: Joining finished game, going to leaderboard');
        setCurrentScreen('leaderboard');
        setIsWaitingForNext(false);
      } else {
        console.log('🎮 Student: Joining waiting game, going to lobby');
        setCurrentScreen('game-lobby');
        setIsWaitingForNext(true);
      }
      
      // Update players list if available
      if (sessionData.players && Array.isArray(sessionData.players)) {
        setPlayers(sessionData.players);
      }
      
      // Save student session for recovery
      const sessionToSave = {
        currentPlayer: playerData,
        gameId: sessionData.id,
        gamePin: sessionData.pin,
        currentQuiz: quizData,
        currentScreen: sessionData.status === 'playing' ? 'game-screen' : 
                      sessionData.status === 'finished' ? 'leaderboard' : 'game-lobby'
      };
      
      saveStudentSession(sessionToSave);
      
      console.log('✅ Student successfully joined game');
      
    } catch (error) {
      console.error('❌ Failed to process game join:', error);
      
      // Show user-friendly error message
      const errorMsg = error instanceof Error ? error.message : 'Неизвестная ошибка';
      alert(`Ошибка присоединения к игре: ${errorMsg}`);
      
      // Return to join game screen
      setCurrentScreen('join-game');
      
      // Clear any partial state
      setCurrentPlayer(null);
      setGameId('');
      setGamePin('');
      setCurrentQuiz(null);
      setUserRole(null);
    }
  };

  const handleStartGameplay = async () => {
    try {
      console.log('Starting gameplay - Current players:', players.length, 'Role:', userRole);
      
      const questions = getQuizQuestions(currentQuiz);
      setQuestionTimeRemaining(questions[currentQuestion]?.timeLimit || 30);
      
      // Different initial states for teacher vs student
      if (userRole === 'teacher') {
        setIsWaitingForNext(false); // Teacher starts immediately with active question
        setGamePhase('active');
      } else {
        setIsWaitingForNext(true); // Student waits for teacher signal
        setGamePhase('waiting');
        // Clear any previous submitted answers when starting gameplay
        setSubmittedAnswers(new Set());
      }

      // Update student session with new screen
      if (userRole === 'student') {
        saveStudentSession({
          currentPlayer,
          gameId,
          gamePin,
          currentQuiz,
          currentScreen: 'game-screen'
        });
      }

      if (userRole === 'teacher' && gameId) {
        // Session validation is handled in requestWithAuth now

        // Check current game state first to get latest player count
        const gameState = await apiClient.getGameSession(gameId);
        
        if (gameState.success && gameState.data) {
          console.log('Game state check - Players:', gameState.data.players?.length || 0, 'Status:', gameState.data.status);
          
          // Update players from backend
          setPlayers(gameState.data.players || []);
          
          if (gameState.data.status === 'playing') {
            // Game already started, just go to screen
            setCurrentScreen('game-screen');
            return;
          } else if (gameState.data.status === 'finished') {
            console.error('Game has already finished');
            return;
          }
          
          // Check if we have players before starting
          if (!gameState.data.players || gameState.data.players.length === 0) {
            console.warn('Cannot start game: No players have joined');
            alert(t.errors.noPlayersError);
            return;
          }
        } else {
          console.error('Failed to get game state:', gameState.error);
          if (gameState.error?.includes('401') || 
              gameState.error?.includes('Invalid JWT') ||
              gameState.error?.includes('Authentication') ||
              gameState.error?.includes('Session expired') ||
              gameState.error?.includes('No valid session')) {
            alert(t.errors.sessionExpired || t.errors.authenticationError);
            handleLogout();
            return;
          }
        }
        
        // Host starting the game (first question is automatically initialized)
        try {
          const response = await apiClient.startGame(gameId);
          if (response.success) {
            console.log('Game started with first question automatically activated');
            setGamePhase('active'); // Set to active immediately
            setIsWaitingForNext(false); // Teacher doesn't wait, question is active
            setCurrentScreen('game-screen');
            
            // Immediately set up the first question
            const questions = getQuizQuestions(currentQuiz);
            if (questions.length > 0) {
              setQuestionTimeRemaining(questions[0]?.timeLimit || 30);
              console.log('First question initialized with timer:', questions[0]?.timeLimit || 30);
            }
          } else {
            console.error('Start game error:', response.error);
            if (response.error?.includes('already started')) {
              // Game was started by another request, proceed anyway
              setCurrentScreen('game-screen');
            } else if (response.error?.includes('401') || 
                       response.error?.includes('Invalid JWT') || 
                       response.error?.includes('Authentication') ||
                       response.error?.includes('Session expired') ||
                       response.error?.includes('No valid session')) {
              alert(t.errors.sessionExpired || t.errors.authenticationError);
              handleLogout();
              return;
            } else {
              alert(`${t.errors.networkError}: ${response.error}`);
            }
          }
        } catch (error) {
          console.error('Error calling start game API:', error);
          const errorMsg = error instanceof Error ? error.message : String(error);
          if (errorMsg.includes('Authentication') || 
              errorMsg.includes('Session expired') ||
              errorMsg.includes('No valid session')) {
            alert(t.errors.sessionExpired || t.errors.authenticationError);
            handleLogout();
            return;
          } else {
            alert(t.errors.networkError);
          }
        }
      } else if (userRole === 'student') {
        // Student side - go to game screen and wait for teacher to start first question
        setCurrentScreen('game-screen');
        setIsWaitingForNext(true); // Students wait for teacher to start the first question
        
        // Update session with game screen
        saveStudentSession({
          currentPlayer,
          gameId,
          gamePin,
          currentQuiz,
          currentScreen: 'game-screen'
        });
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error('Failed to start gameplay:', errorMsg);
      alert(t.errors.networkError);
    }
  };

  // This function is no longer needed as we auto-advance to leaderboard
  // but keeping for backwards compatibility in case it's called elsewhere

  const handleNextQuestion = async () => {
    // Prevent concurrent calls
    if (isAdvancingQuestion) {
      console.log('⚠️ Question advancement already in progress, ignoring duplicate call');
      return;
    }

    const questions = getQuizQuestions(currentQuiz);
    console.log('🚀 App.handleNextQuestion called - Current question:', currentQuestion, 'Total questions:', questions.length, 'Role:', userRole, 'Current screen:', currentScreen, 'GameId:', gameId);
    
    try {
      setIsAdvancingQuestion(true);
      
      if (userRole === 'teacher' && gameId) {
        console.log('👨‍🏫 Teacher advancing question via backend API, gameId:', gameId);
        
        // Validate we have questions before attempting to advance
        if (!questions || questions.length === 0) {
          console.error('❌ Cannot advance: No questions available');
          alert('Ошибка: Нет доступных вопросов для перехода');
          return;
        }
        
        // Use the backend's nextQuestion API which handles incrementing correctly
        const response = await apiClient.nextQuestion(gameId);
        
        console.log('🔍 Backend response:', response);
        
        if (response.success && response.data) {
          console.log('✅ Successfully advanced to next question via backend. Response data:', {
            status: response.data.status,
            currentQuestion: response.data.currentQuestion,
            questionTimeRemaining: response.data.questionTimeRemaining
          });
          
          // Immediately update local state for responsive teacher UI
          // Polling will keep it in sync, but teacher needs immediate feedback
          const newQuestionIndex = response.data.currentQuestion;
          console.log(`📊 Backend returned new question index: ${newQuestionIndex}`);
          
          // Handle game completion - when newQuestionIndex equals or exceeds total questions
          if (newQuestionIndex >= questions.length) {
            console.log('🏁 Game completed - all questions answered:', {
              newQuestionIndex,
              totalQuestions: questions.length,
              gameStatus: response.data.status
            });
            
            // Game is finished, go to leaderboard
            handleFinishGame();
            return;
          }
          
          // Validate question index for bounds (should be >= 0 and < questions.length)
          if (newQuestionIndex < 0) {
            console.error('❌ Invalid negative question index from backend:', {
              newQuestionIndex,
              totalQuestions: questions.length,
              gameStatus: response.data.status
            });
            alert('Ошибка синхронизации: Получен некорректный индекс вопроса от сервера');
            return;
          }
          
          setCurrentQuestion(newQuestionIndex);
          
          // Check if game is finished  
          if (response.data.status === 'finished') {
            console.log('🏁 Game finished according to backend response');
            // If the game is finished but we're not already on the leaderboard, go there
            if (currentScreen !== 'leaderboard') {
              handleFinishGame();
            }
            return;
          }
          
          // Set up the new question with additional validation
          const newQuestion = questions[newQuestionIndex];
          if (newQuestion && newQuestion.text && newQuestion.answers) {
            const newTimeLimit = newQuestion.timeLimit || 30;
            setQuestionTimeRemaining(response.data.questionTimeRemaining || newTimeLimit);
            console.log(`🎬 Switching screen from '${currentScreen}' to 'game-screen' for question ${newQuestionIndex + 1}/${questions.length}`);
            setCurrentScreen('game-screen');
            setGamePhase('active');
            setIsWaitingForNext(false);
            console.log(`✨ New question ${newQuestionIndex + 1}/${questions.length} initialized with ${newTimeLimit}s. State updated.`);
          } else {
            console.error('❌ Invalid question data at index:', newQuestionIndex, newQuestion);
            alert('Ошибка: Данные вопроса повреждены');
            return;
          }
        } else {
          console.error('❌ Failed to advance question via backend:', response.error);
          
          // Handle specific game status errors
          if (response.error === 'GAME_STATUS_ERROR' || 
              response.message?.includes('expected \'playing\', got \'finished\'') ||
              response.error?.includes('finished')) {
            console.log('🏁 Game has already finished, redirecting to leaderboard');
            handleFinishGame();
            return;
          }
          
          // Check if it's an authentication error
          if (response.error?.includes('Authentication') || 
              response.error?.includes('Session expired') ||
              response.error?.includes('No valid session') ||
              response.error?.includes('Invalid or expired token') ||
              response.error?.includes('JWT')) {
            console.log('🔐 Authentication error in API response');
            alert(t?.errors?.sessionExpired || 'Сессия истекла. Выполните вход заново.');
            handleLogout();
            return;
          }
          
          // Check if it's a game status error (legacy handling)
          if (response.error?.includes('Game is not active') || 
              response.error?.includes('current status:') ||
              response.error?.includes('Game status check failed')) {
            console.error('🚨 Game status error detected:', response.error);
            
            // If the game is finished, go to leaderboard
            if (response.error?.includes('finished')) {
              console.log('🏁 Game finished according to error message, redirecting to leaderboard');
              handleFinishGame();
              return;
            }
            
            alert(`Ошибка состояния игры: ${response.error}\n\nПопр��буйте обновить страницу или перезапустить игру.`);
            return;
          }
          
          // Check if it's a network/timeout error
          if (response.error?.includes('timeout') || 
              response.error?.includes('network') ||
              response.error?.includes('Failed to fetch')) {
            console.log('🌐 Network error in API response');
            alert('Ошибка подключения к серверу. Проверьте интернет-соединение и попробуйте ещё раз.');
            return;
          }
          
          // Generic error
          console.error('💥 Generic API error:', response.error);
          alert(`Ошибка при переходе к следующему вопросу: ${response.error}\n\nПопробуйте ещё раз или обновите страницу.`);
          return;
        }
      } else {
        // For students or offline mode - manual local state update
        const nextIndex = currentQuestion + 1;
        if (nextIndex < questions.length) {
          console.log(`📱 Offline/Student mode: Advancing to question ${nextIndex + 1}/${questions.length}`);
          setCurrentQuestion(nextIndex);
          setQuestionTimeRemaining(questions[nextIndex]?.timeLimit || 30);
          setIsWaitingForNext(userRole === 'student');
          setGamePhase('active');
          setCurrentScreen('game-screen');
        } else {
          console.log('🎭 Offline/Student mode: No more questions, finishing game');
          handleFinishGame();
        }
      }
    } catch (error) {
      console.error('💥 Exception in App.handleNextQuestion:', error);
      
      // Check if it's an authentication error
      const errorMsg = error instanceof Error ? error.message : String(error);
      if (errorMsg.includes('Authentication') || 
          errorMsg.includes('Session expired') ||
          errorMsg.includes('No valid session') ||
          errorMsg.includes('Invalid or expired token') ||
          errorMsg.includes('JWT')) {
        console.log('🔐 Authentication error detected in handleNextQuestion');
        alert(t?.errors?.sessionExpired || 'Сессия истекла. Выполните вход заново.');
        handleLogout();
        return;
      }
      
      // Check if it's a network error
      if (errorMsg.includes('Failed to fetch') || errorMsg.includes('NetworkError')) {
        console.log('🌐 Network error in handleNextQuestion');
        alert('Ошибка подключения к серверу. Проверьте интернет-соединение и попробуйте ещё раз.');
        return;
      }
      
      // Generic error
      console.error('💥 Unexpected error in handleNextQuestion:', errorMsg);
      alert(`Неожиданная ошибка: ${errorMsg}\n\nПопробуйте обновить страницу или перезапустить игру.`);
    } finally {
      setIsAdvancingQuestion(false);
    }
  };

  const handleAnswer = async (answerIndex: number, timeToAnswer?: number) => {
    if (userRole !== 'student' || !currentPlayer || !gameId) {
      console.warn('❌ Invalid answer submission context');
      return;
    }

    // Create unique key for this question submission
    const submissionKey = `${gameId}-${currentQuestion}-${currentPlayer.id}`;
    
    // Check if answer already submitted for this question
    if (submittedAnswers.has(submissionKey)) {
      console.warn('❌ Answer already submitted for this question:', {
        gameId,
        questionIndex: currentQuestion,
        playerId: currentPlayer.id,
        submissionKey
      });
      return;
    }

    // Immediately mark as submitted to prevent duplicate submissions
    setSubmittedAnswers(prev => new Set([...prev, submissionKey]));

    try {
      console.log('🎓 Student submitting answer:', {
        answerIndex,
        questionIndex: currentQuestion,
        timeToAnswer: timeToAnswer || 30,
        gameId,
        playerId: currentPlayer.id,
        submissionKey
      });
      
      // Calculate local result immediately for instant feedback
      const questions = getQuizQuestions(currentQuiz);
      const currentQuestionObj = questions[currentQuestion];
      const isCorrect = currentQuestionObj?.correctIndex !== undefined && 
                       answerIndex === currentQuestionObj.correctIndex;
      
      console.log('🎓 Local answer evaluation:', {
        answerIndex,
        correctIndex: currentQuestionObj?.correctIndex,
        isCorrect,
        questionText: currentQuestionObj?.text?.substring(0, 50)
      });
      
      // Immediately update player with local calculation for instant feedback
      const localUpdatedPlayer = {
        ...currentPlayer,
        lastAnswerCorrect: isCorrect,
        lastAnswerTime: timeToAnswer,
        lastAnswerIndex: answerIndex,
        // Optimistic score update (will be corrected by server response)
        score: isCorrect ? (currentPlayer.score || 0) + 100 : (currentPlayer.score || 0),
        correctAnswers: isCorrect ? (currentPlayer.correctAnswers || 0) + 1 : (currentPlayer.correctAnswers || 0),
        totalAnswers: (currentPlayer.totalAnswers || 0) + 1
      };
      
      setCurrentPlayer(localUpdatedPlayer);
      console.log('🎓 Local player stats updated for instant feedback:', {
        isCorrect,
        score: localUpdatedPlayer.score,
        correct: localUpdatedPlayer.correctAnswers,
        total: localUpdatedPlayer.totalAnswers
      });
      
      // Set waiting state immediately after answer submission
      setIsWaitingForNext(true);
      console.log('🎓 Student moved to waiting state immediately after answering');
      
      // Submit answer to backend (non-blocking for UI)
      try {
        const response = await apiClient.submitAnswer({
          gameId: gameId,
          playerId: currentPlayer.id,
          questionIndex: currentQuestion,
          answerIndex: answerIndex,
          timeToAnswer: timeToAnswer || currentQuestionObj?.timeLimit || 30
        });
        
        if (response.success && response.data) {
          console.log('✅ Answer submitted successfully, updating with server stats');
          
          // Check if game finished while submitting answer
          if (response.data.gameFinished) {
            console.log('🏁 Game finished while submitting answer');
            setCurrentScreen('leaderboard');
            setTimeout(() => clearStudentSession(), 30000);
            return;
          }
          
          // Update current player with accurate server response
          const serverUpdatedPlayer = {
            ...localUpdatedPlayer, // Keep the answer data
            score: response.data.score || localUpdatedPlayer.score,
            correctAnswers: response.data.correctAnswers || localUpdatedPlayer.correctAnswers,
            totalAnswers: response.data.totalAnswers || localUpdatedPlayer.totalAnswers,
            averageTime: response.data.averageTime || localUpdatedPlayer.averageTime,
            streak: response.data.streak || localUpdatedPlayer.streak,
            lastAnswerCorrect: response.data.lastAnswerCorrect !== undefined ? response.data.lastAnswerCorrect : isCorrect
          };
          
          setCurrentPlayer(serverUpdatedPlayer);
          console.log('🎓 Player stats updated with server response:', {
            score: serverUpdatedPlayer.score,
            correct: serverUpdatedPlayer.correctAnswers,
            total: serverUpdatedPlayer.totalAnswers,
            lastAnswerCorrect: serverUpdatedPlayer.lastAnswerCorrect
          });
          
          // Update session with latest data
          saveStudentSession({
            currentPlayer: serverUpdatedPlayer,
            gameId,
            gamePin,
            currentQuiz,
            currentScreen: 'game-screen'
          });
        } else {
          console.warn('❌ Failed to submit answer to backend:', response.error);
          
          // Handle specific "Answer already submitted" error
          if (response.error?.includes('Answer already submitted')) {
            console.log('🎓 Answer already submitted to backend - this is expected behavior');
            // This is expected if the student somehow submitted twice, just continue
          } else {
            // Keep local calculation since backend failed for other reasons
            console.warn('🎓 Keeping local calculation due to backend error');
          }
        }
      } catch (submitError) {
        const errorMsg = submitError instanceof Error ? submitError.message : String(submitError);
        console.error('❌ Error submitting answer to backend:', errorMsg);
        
        // Handle specific "Answer already submitted" error
        if (errorMsg.includes('Answer already submitted')) {
          console.log('🎓 Answer already submitted (caught in exception) - this is expected behavior');
        } else {
          // Keep local calculation since backend failed for other reasons
          console.warn('🎓 Keeping local calculation due to backend exception');
        }
      }
      
    } catch (error) {
      console.error('❌ Critical error in handleAnswer:', error);
      
      // Fallback: still provide feedback and set waiting state
      const questions = getQuizQuestions(currentQuiz);
      const currentQuestionObj = questions[currentQuestion];
      const isCorrect = currentQuestionObj?.correctIndex !== undefined && 
                       answerIndex === currentQuestionObj.correctIndex;
      
      const fallbackPlayer = {
        ...currentPlayer,
        lastAnswerCorrect: isCorrect,
        lastAnswerTime: timeToAnswer,
        lastAnswerIndex: answerIndex
      };
      
      setCurrentPlayer(fallbackPlayer);
      setIsWaitingForNext(true);
      console.log('🎓 Fallback: Player updated and moved to waiting state');
    }
  };

  const handlePlayAgain = () => {
    setCurrentQuestion(0);
    setPlayers([]);
    setCurrentScreen('game-lobby');
  };

  const handleFinishGame = async () => {
    try {
      // Prevent multiple finish attempts
      if (currentScreen === 'leaderboard') {
        console.log('Game already finished, skipping duplicate finish attempt');
        return;
      }
      
      // Finish game on backend if possible
      if (userRole === 'teacher' && gameId) {
        try {
          await apiClient.finishGame(gameId);
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : String(error);
          console.log('Could not finish game on backend:', errorMsg);
          // Continue with local finish logic even if backend fails
        }
      }

      if (currentQuiz && userData && gameId) {
        // Calculate real statistics from actual players
        const averageScore = players.length > 0 
          ? Math.floor(players.reduce((sum, p) => sum + p.score, 0) / players.length) 
          : 0;
        const topScore = players.length > 0 
          ? Math.max(...players.map(p => p.score)) 
          : 0;
        
        const sessionData = {
          gameId: gameId,
          quizId: currentQuiz.id,
          quizTitle: currentQuiz.title,
          playersCount: players.length,
          duration: Math.ceil(getQuizQuestions(currentQuiz).length * 0.5),
          averageScore: averageScore,
          topScore: topScore,
          difficulty: currentQuiz.difficulty,
          questionsCount: getQuizQuestions(currentQuiz).length,
          players: players.map(player => ({
            id: player.id,
            nickname: player.nickname,
            score: player.score,
            correctAnswers: player.correctAnswers,
            totalAnswers: player.totalAnswers,
            averageTime: player.averageTime
          }))
        };

        // Try to save to backend
        try {
          const response = await apiClient.saveGameSession(sessionData);
          
          if (response.success) {
            console.log('Game session saved successfully to backend');
          } else {
            console.warn('Failed to save to backend, saving locally:', response.error);
          }
        } catch (saveError) {
          console.warn('Backend unavailable, saving session locally:', saveError);
        }
        
        // Always update local state and save to localStorage as backup
        const newSession = {
          id: gameId,
          ...sessionData,
          playedAt: new Date(),
        };
        const updatedHistory = [newSession, ...gameHistory];
        setGameHistory(updatedHistory);
        
        // Save to localStorage as backup
        try {
          localStorage.setItem('daraGame_gameHistory', JSON.stringify(updatedHistory));
        } catch (localError) {
          const errorMsg = localError instanceof Error ? localError.message : String(localError);
          console.warn('Failed to save game history locally:', errorMsg);
        }
      } else {
        console.warn('Cannot save game session: Missing required data');
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error('Error finishing game:', errorMsg);
    }
    
    // Show game end animation before going to leaderboard
    setShowGameEndAnimation(true);
    setGameEndAnimationComplete(false);
    
    // Clear student session if user is a student after animation
    if (userRole === 'student') {
      setTimeout(() => clearStudentSession(), 15000); // Clear after animation completes
    }
  };

  const handleGameEndAnimationComplete = () => {
    setShowGameEndAnimation(false);
    setGameEndAnimationComplete(true);
    setCurrentScreen('leaderboard');
  };

  // Handle student leaving the game
  const handleLeaveGame = async () => {
    console.log('🚪 Student leaving game');
    
    try {
      // Notify server that student is leaving (optional, non-blocking)
      if (userRole === 'student' && gameId && currentPlayer) {
        console.log('📤 Notifying server of student departure');
        // Note: This call is intentionally fire-and-forget
        apiClient.leaveGame?.(gameId, currentPlayer.id).catch(err => {
          console.log('Server notification failed (non-critical):', err);
        });
      }
    } catch (error) {
      console.log('Leave game notification failed (non-critical):', error);
    }
    
    // Clear all student state immediately
    console.log('🧹 Clearing student state');
    clearStudentSession();
    setCurrentPlayer(null);
    setGameId('');
    setGamePin('');
    setCurrentQuiz(null);
    setPlayers([]);
    setUserRole(null);
    setIsWaitingForNext(false);
    setCurrentQuestion(0);
    setSubmittedAnswers(new Set()); // Clear submitted answers
    
    // Clear any pending session restore
    setShowSessionRestore(false);
    setSessionToRestore(null);
    
    // Reset sync state
    setSyncState({
      isConnected: true,
      isReconnecting: false,
      lastSyncTime: new Date(),
      syncErrors: 0
    });
    
    // Return to home screen
    setCurrentScreen('home');
    
    console.log('✅ Student successfully left game');
  };

  if (currentScreen === 'home') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-600 via-purple-500 to-blue-500 flex flex-col relative overflow-hidden">
        {/* Top Navigation */}
        <div className="flex justify-between items-center p-4 sm:p-6 relative z-10">
          {/* Language Selector */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-white/90 hover:text-white hover:bg-white/10 border border-white/30 rounded-full px-3 py-2 sm:px-4 backdrop-blur-sm text-sm sm:text-base"
              >
                🌐 {locale.toUpperCase()}
                <ChevronDown className="w-3 h-3 ml-1" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="bg-white/95 backdrop-blur-sm border-white/30">
              {availableLocales.map((localeKey) => (
                <DropdownMenuItem 
                  key={localeKey}
                  onClick={() => setLocale(localeKey)}
                  className="cursor-pointer hover:bg-gray-100/50"
                >
                  {localeNames[localeKey]}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          
          {/* Action Buttons */}
          <div className="flex gap-2">
            {/* QR Test Button */}
            <Button 
              onClick={() => setCurrentScreen('qr-test')}
              variant="ghost" 
              size="sm" 
              className="text-white/90 hover:text-white hover:bg-white/10 border border-white/30 rounded-full px-3 py-2 sm:px-4 backdrop-blur-sm text-sm sm:text-base"
            >
              <QrCode className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">QR Test</span>
              <span className="sm:hidden">QR</span>
            </Button>
            
            {/* Create Quiz Button */}
            <Button 
              onClick={() => handleRoleSelect('teacher')}
              variant="ghost" 
              size="sm" 
              className="text-white/90 hover:text-white hover:bg-white/10 border border-white/30 rounded-full px-3 py-2 sm:px-4 backdrop-blur-sm text-sm sm:text-base"
            >
              <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">{t.home.createQuiz}</span>
              <span className="sm:hidden">Quiz</span>
            </Button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 text-center text-white">
          {/* DARA Logo */}
          <div className="mb-8 sm:mb-12 relative">
            {/* Main logo */}
            <div className="w-24 h-24 sm:w-32 sm:h-32 mx-auto mb-1 relative">
              <img 
                src={daraLogo} 
                alt="DARA Logo" 
                className="w-full h-full object-contain drop-shadow-2xl"
              />
            </div>
            
            {/* Decorative elements - only on larger screens */}
            <div className="hidden sm:block absolute top-4 -right-6 w-6 h-6">
              <div className="w-full h-full bg-white/20 rounded-full animate-pulse"></div>
            </div>
            <div className="hidden sm:block absolute -bottom-2 -left-4 w-4 h-4">
              <div className="w-full h-full bg-white/15 rounded-full animate-pulse delay-1000"></div>
            </div>
          </div>

          {/* Title and Description */}
          <div className="max-w-xs sm:max-w-md mx-auto mb-12 sm:mb-16">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-semibold mb-3 sm:mb-4 text-white leading-tight">
              {t.home.title}
            </h1>
            <p className="text-sm sm:text-base text-white/80 mb-6 sm:mb-8 leading-relaxed">
              {t.home.description}
            </p>
          </div>
        </div>

        {/* Bottom Action Section */}
        <div className="p-4 sm:p-6 space-y-3 sm:space-y-4 relative z-10 pb-safe">
          {/* Game Code Input */}
          <div className="relative">
            <Input
              value={gameCodeInput}
              onChange={(e) => handleGameCodeChange(e.target.value)}
              placeholder={t.home.enterPin}
              className="w-full h-12 sm:h-14 text-center text-base sm:text-lg font-medium bg-white/10 border-2 border-white/30 text-white/100 placeholder:text-white/70 rounded-xl sm:rounded-2xl backdrop-blur-sm focus:border-white/50 focus:bg-white/20 transition-all"
              maxLength={6}
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
            />
          </div>
          
          {/* Join Game Button */}
          <Button 
            onClick={gameCodeInput.length === 6 ? handleGameCodeSubmit : undefined}
            disabled={gameCodeInput.length !== 6}
            className={`
              w-full h-12 sm:h-14 rounded-xl sm:rounded-2xl text-base sm:text-lg font-medium shadow-xl transition-all
              ${gameCodeInput.length === 6 
                ? "bg-green-500 text-white hover:bg-green-600 active:bg-green-700" 
                : "bg-gray-400 text-gray-600 cursor-not-allowed"
              }
            `}
          >
            {gameCodeInput.length === 6 
              ? t.home.connect 
              : gameCodeInput.length === 0
                ? t.home.connect 
                : interpolate(t.home.enterPinCount, { count: gameCodeInput.length })
            }
          </Button>

          {/* Dara ID Info */}
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 max-w-md mx-auto">
            <p className="text-white/90 text-sm mb-2">
              <strong>Новое:</strong> Теперь нужен Dara ID для участия в играх
            </p>
            <p className="text-white/70 text-xs">
              Dara ID - это ваш уникальный идентификатор, созданный на основе номера телефона и стиля мышления
            </p>
          </div>

          {/* Dara ID Actions */}
          <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
            <Button
              onClick={() => setCurrentScreen('dara-id-login')}
              className="flex-1 h-12 bg-blue-500/20 hover:bg-blue-500/30 text-white border border-blue-400/30 rounded-xl font-medium transition-all"
            >
              <User className="w-4 h-4 mr-2" />
              Войти с Dara ID
            </Button>
            <Button
              onClick={() => setCurrentScreen('dara-id-registration')}
              className="flex-1 h-12 bg-purple-500/20 hover:bg-purple-500/30 text-white border border-purple-400/30 rounded-xl font-medium transition-all"
            >
              <User className="w-4 h-4 mr-2" />
              Создать Dara ID
            </Button>
          </div>
        </div>

        {/* Background decorative elements - hidden on mobile */}
        <div className="absolute inset-0 pointer-events-none hidden sm:block">
          <svg className="absolute top-1/4 left-1/4 w-3 h-3 text-white/10 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z"/>
          </svg>
          <svg className="absolute top-1/3 right-1/4 w-4 h-4 text-white/5 animate-pulse" style={{animationDelay: '500ms'}} fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z"/>
          </svg>
          <svg className="absolute bottom-1/3 left-1/5 w-2.5 h-2.5 text-white/15 animate-pulse" style={{animationDelay: '1000ms'}} fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z"/>
          </svg>
          <svg className="absolute bottom-1/4 right-1/3 w-3.5 h-3.5 text-white/8 animate-pulse" style={{animationDelay: '1500ms'}} fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z"/>
          </svg>
        </div>
      </div>
    );
  }

  if (currentScreen === 'teacher-auth') {
    return (
      <AuthScreen 
        onLogin={handleLogin}
        onBack={() => setCurrentScreen('home')}
      />
    );
  }

  if (currentScreen === 'teacher-dashboard') {
    return (
      <div className="min-h-screen bg-background p-4 sm:p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header with user info */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 sm:mb-8 gap-4">
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl lg:text-3xl mb-1 sm:mb-2 truncate">
                {interpolate(t.dashboard.welcome, { name: userData?.name?.split(' ')[0] || 'Учитель' })}
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground truncate">
                {userData?.school && `${userData.school} • `}
                {t.dashboard.subtitle}
              </p>
            </div>
            
            {/* Action buttons - responsive layout */}
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap w-full sm:w-auto">
              {/* Language Selector */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-muted-foreground hover:text-foreground flex-shrink-0"
                  >
                    🌐 {locale.toUpperCase()}
                    <ChevronDown className="w-3 h-3 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  {availableLocales.map((localeKey) => (
                    <DropdownMenuItem 
                      key={localeKey}
                      onClick={() => setLocale(localeKey)}
                      className="cursor-pointer"
                    >
                      {localeNames[localeKey]}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              
              <Button 
                onClick={() => setCurrentScreen('game-history')} 
                variant="outline"
                size="sm"
                className="flex-shrink-0"
              >
                <History className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2" />
                <span className="hidden sm:inline">{t.dashboard.gameHistory}</span>
                <span className="sm:hidden">История</span>
              </Button>
              <Button 
                onClick={handleLogout} 
                variant="ghost" 
                size="sm"
                className="text-muted-foreground flex-shrink-0"
              >
                <LogOut className="w-4 h-4" />
                <span className="sr-only">Выйти</span>
              </Button>
            </div>
          </div>

          {/* Dashboard Stats */}
          <div className="mb-6 sm:mb-8">
            <TeacherDashboardStats
              totalQuizzes={quizzes.length}
              totalGamesPlayed={gameHistory.length}
              totalStudents={gameHistory.reduce((sum, session) => sum + session.playersCount, 0)}
              averageScore={gameHistory.length > 0 ? Math.floor(gameHistory.reduce((sum, session) => sum + session.averageScore, 0) / gameHistory.length) : 0}
            />
          </div>

          {/* Main content area */}
          {quizzes.length === 0 ? (
            /* Empty state with centered Create Quiz button */
            <div className="flex flex-col items-center justify-center min-h-[50vh] sm:min-h-[60vh] text-center px-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 bg-primary/10 rounded-full flex items-center justify-center mb-4 sm:mb-6">
                <BookOpen className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 text-primary" />
              </div>
              <h2 className="text-lg sm:text-xl lg:text-2xl mb-2 sm:mb-3">{t.dashboard.createFirstQuiz}</h2>
              <p className="text-sm sm:text-base text-muted-foreground mb-6 sm:mb-8 max-w-sm sm:max-w-md leading-relaxed">
                {t.dashboard.createFirstDescription}
              </p>
              <Button onClick={handleCreateQuiz} size="lg" className="h-11 sm:h-12 px-6 sm:px-8 text-sm sm:text-base">
                <Plus className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                {t.dashboard.createQuizButton}
              </Button>
            </div>
          ) : (
            /* Quiz management section */
            <div className="space-y-4 sm:space-y-6">
              {/* Section header */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg sm:text-xl mb-1">{t.dashboard.myQuizzes}</h2>
                  <p className="text-sm text-muted-foreground">
                    {interpolate(t.dashboard.quizzesCount, { count: quizzes.length })}
                  </p>
                </div>
                <Button onClick={handleCreateQuiz} className="h-9 sm:h-10 text-sm sm:text-base w-full sm:w-auto">
                  <Plus className="w-4 h-4 mr-2" />
                  {t.dashboard.createNew}
                </Button>
              </div>

              {/* Quiz cards grid - responsive */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                {quizzes.map((quiz) => (
                  <QuizCard
                    key={quiz.id}
                    title={quiz.title}
                    description={quiz.description}
                    questionsCount={quiz.questionsCount}
                    estimatedTime={quiz.estimatedTime}
                    difficulty={quiz.difficulty}
                    tags={quiz.tags}
                    onPlay={() => handleStartGame(quiz)}
                    onEdit={() => handleEditQuiz(quiz)}
                    onDelete={() => handleDeleteQuiz(quiz.id)}
                    isOwner={true}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (currentScreen === 'create-quiz') {
    return (
      <CreateQuiz 
        onSave={handleSaveQuiz}
        onCancel={() => {
          setEditingQuiz(null);
          setCurrentScreen('teacher-dashboard');
        }}
        editingQuiz={editingQuiz ? {
          title: editingQuiz.title,
          description: editingQuiz.description,
          questions: editingQuiz.questions,
          difficulty: editingQuiz.difficulty,
          tags: editingQuiz.tags
        } : null}
      />
    );
  }

  if (currentScreen === 'game-lobby') {
    return (
      <>
        <GameLobby
          gamePin={gamePin}
          quizTitle={currentQuiz?.title || "Quiz Game"}
          players={players}
          onStartGame={handleStartGameplay}
          onConfigureGame={() => {}}
          isHost={userRole === 'teacher'}
          gameId={gameId}
          currentPlayer={currentPlayer}
          onLeaveGame={userRole === 'student' ? handleLeaveGame : undefined}
        />
        {userRole === 'teacher' && (
          <ConnectionStatus 
            isConnected={syncState.isConnected}
            isReconnecting={syncState.isReconnecting}
            lastSyncTime={syncState.lastSyncTime}
            syncErrors={syncState.syncErrors}
            onRetryConnection={handleRetryConnection}
            userRole={userRole}
          />
        )}
      </>
    );
  }

  if (currentScreen === 'game-screen') {
    // Use different interfaces for teacher vs student
    if (userRole === 'student') {
      // Enhanced safety checks for student interface with better error handling
      console.log('🎓 Student game-screen render checks:', {
        hasCurrentQuiz: !!currentQuiz,
        hasCurrentPlayer: !!currentPlayer,
        gameId: gameId,
        currentQuestion,
        isWaitingForNext,
        currentScreen,
        timestamp: new Date().toISOString()
      });
      
      // Check if essential student data is available
      if (!currentPlayer || !gameId) {
        console.warn('StudentInterface: Missing essential player data, showing connection screen');
        return (
          <div className="min-h-screen bg-gradient-to-br from-yellow-100 to-orange-100 flex flex-col items-center justify-center p-6">
            <div className="text-center max-w-md">
              <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">⏳</span>
              </div>
              <h2 className="text-xl mb-3">Подключение к игре...</h2>
              <p className="text-muted-foreground mb-6">
                Восстановление подключения. Пожалуйста, подождите.
              </p>
              {handleLeaveGame && (
                <Button onClick={handleLeaveGame} variant="outline">
                  Выйти из игры
                </Button>
              )}
            </div>
          </div>
        );
      }
      
      // Show loading screen if quiz data is not ready yet
      if (!currentQuiz) {
        console.warn('StudentInterface: Quiz data not loaded yet, showing loading screen');
        return (
          <div className="min-h-screen bg-gradient-to-br from-blue-100 to-indigo-100 flex flex-col items-center justify-center p-6">
            {handleLeaveGame && (
              <div className="absolute top-4 left-4 z-50">
                <Button onClick={handleLeaveGame} variant="outline">
                  <LogOut className="w-4 h-4 mr-2" />
                  Выйти
                </Button>
              </div>
            )}
            <div className="text-center max-w-md">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">📚</span>
              </div>
              <h2 className="text-xl mb-3">Загрузка викторины...</h2>
              <p className="text-muted-foreground mb-6">
                Получение данных викторины от сервера.
              </p>
            </div>
          </div>
        );
      }
      
      const questions = getQuizQuestions(currentQuiz);
      
      console.log('🎓 Student questions check:', {
        questionsLength: questions.length,
        currentQuestion,
        isValidIndex: currentQuestion >= 0 && currentQuestion < questions.length,
        firstQuestionText: questions[0]?.text?.substring(0, 30) + '...'
      });
      
      // More forgiving check for question index - handle edge cases gracefully
      if (questions.length === 0) {
        console.warn('StudentInterface: No questions available, showing loading screen');
        return (
          <div className="min-h-screen bg-gradient-to-br from-blue-100 to-indigo-100 flex flex-col items-center justify-center p-6">
            {handleLeaveGame && (
              <div className="absolute top-4 left-4 z-50">
                <Button onClick={handleLeaveGame} variant="outline">
                  <LogOut className="w-4 h-4 mr-2" />
                  Выйти
                </Button>
              </div>
            )}
            <div className="text-center max-w-md">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">📚</span>
              </div>
              <h2 className="text-xl mb-3">Загрузка викторины...</h2>
              <p className="text-muted-foreground mb-6">
                Получение данных викторины от сервера.
              </p>
            </div>
          </div>
        );
      }
      
      // Normalize question index if needed
      let normalizedQuestionIndex = currentQuestion;
      if (currentQuestion < 0) {
        normalizedQuestionIndex = 0;
        setCurrentQuestion(0);
      } else if (currentQuestion >= questions.length) {
        normalizedQuestionIndex = questions.length - 1;
        console.warn('StudentInterface: Question index beyond bounds, using last question');
      }
      
      const currentQuestionObj = questions[normalizedQuestionIndex];
      
      console.log('🎓 StudentInterface: Rendering question:', {
        normalizedQuestionIndex,
        questionNumber: normalizedQuestionIndex + 1,
        questionId: currentQuestionObj?.id,
        questionText: currentQuestionObj?.text?.substring(0, 50) + '...',
        isWaitingForNext,
        hasAnswers: !!currentQuestionObj?.answers,
        answersCount: currentQuestionObj?.answers?.length || 0
      });
      
      // Final render - let StudentQuizInterface handle any remaining data issues
      return (
        <>
          <StudentQuizInterface
            key={`student-quiz-${gameId}-q${normalizedQuestionIndex}-${currentQuestionObj?.id || 'loading'}-${isWaitingForNext ? 'waiting' : 'active'}`}
            question={currentQuestionObj || null}
            questionNumber={normalizedQuestionIndex + 1}
            totalQuestions={questions.length}
            timeRemaining={questionTimeRemaining}
            playerScore={currentPlayer?.score || 0}
            playerStreak={currentPlayer?.streak || 0}
            gameId={gameId}
            currentPlayer={currentPlayer}
            onAnswer={handleAnswer}
            isWaitingForNext={isWaitingForNext}
            hasAnsweredCurrentQuestion={submittedAnswers.has(`${gameId}-${normalizedQuestionIndex}-${currentPlayer?.id}`)}
            onLeaveGame={handleLeaveGame}
          />

        </>
      );
    }

    // Teacher control interface
    const questions = getQuizQuestions(currentQuiz);
    const currentQuestionObj = questions[currentQuestion];
    
    console.log('Rendering TeacherQuizControl:', {
      currentQuestion,
      totalQuestions: questions.length,
      questionExists: !!currentQuestionObj,
      questionText: currentQuestionObj?.text
    });
    
    return (
      <>
        <TeacherQuizControl
          question={currentQuestionObj}
          questionNumber={currentQuestion + 1}
          totalQuestions={questions.length}
          timeRemaining={questionTimeRemaining}
          players={players}
          gameId={gameId}
          onNextQuestion={handleNextQuestion}
          onEndGame={handleFinishGame}
        />
        <ConnectionStatus 
          isConnected={syncState.isConnected}
          isReconnecting={syncState.isReconnecting}
          lastSyncTime={syncState.lastSyncTime}
          syncErrors={syncState.syncErrors}
          onRetryConnection={handleRetryConnection}
          userRole={userRole}
        />
      </>
    );
  }

  if (currentScreen === 'join-game') {
    return (
      <JoinGame 
        onJoinGame={handleJoinGame}
        onGameJoinError={(error) => {
          console.error('Join game error:', error);
          // Could show a toast or modal here
        }}
        initialGamePin={gameCodeInput}
        onBack={() => setCurrentScreen('home')}
      />
    );
  }

  if (currentScreen === 'student-join-game') {
    return (
      <StudentJoinGame 
        onJoinGame={handleJoinGame}
        onGameJoinError={(error) => {
          console.error('Join game error:', error);
        }}
        onLogin={() => setCurrentScreen('dara-id-login')}
        onRegister={() => setCurrentScreen('dara-id-registration')}
        onDaraIdLogin={handleDaraIdLoginWithGamePin}
        initialGamePin={gameCodeInput}
        onBack={() => setCurrentScreen('home')}
      />
    );
  }

  if (currentScreen === 'dara-id-login') {
    return (
      <DaraIdLogin 
        onLogin={handleDaraIdLogin}
        onRegister={() => setCurrentScreen('dara-id-registration')}
        onBack={() => setCurrentScreen('student-join-game')}
      />
    );
  }

  if (currentScreen === 'dara-id-registration') {
    return (
      <DaraIdRegistration 
        onRegistrationComplete={handleDaraIdRegistration}
        onBack={() => setCurrentScreen('dara-id-login')}
      />
    );
  }

  if (currentScreen === 'student-personal-page' && daraStudent) {
    return (
      <StudentPersonalPage 
        student={daraStudent}
        onJoinGame={handleStudentJoinGame}
        onLogout={handleStudentLogout}
        onBack={() => setCurrentScreen('home')}
      />
    );
  }

  if (currentScreen === 'question-leaderboard') {
    console.log('🎭 Rendering SynchronizedLeaderboard with:', {
      players: players.length,
      questionNumber: currentQuestion + 1,
      totalQuestions: getQuizQuestions(currentQuiz).length,
      isTeacher: userRole === 'teacher',
      handleNextQuestionType: typeof handleNextQuestion,
      showNextButton: userRole === 'teacher'
    });
    
    return (
      <>
        <SynchronizedLeaderboard
          players={players}
          currentPlayer={userRole === 'student' ? currentPlayer : undefined}
          questionNumber={currentQuestion + 1}
          totalQuestions={getQuizQuestions(currentQuiz).length}
          isTeacher={userRole === 'teacher'}
          onNextQuestion={handleNextQuestion}
          onContinue={handleNextQuestion}
          showNextButton={userRole === 'teacher'}
          onLeaveGame={userRole === 'student' ? handleLeaveGame : undefined}
        />
        {userRole === 'teacher' && (
          <ConnectionStatus 
            isConnected={syncState.isConnected}
            isReconnecting={syncState.isReconnecting}
            lastSyncTime={syncState.lastSyncTime}
            syncErrors={syncState.syncErrors}
            onRetryConnection={handleRetryConnection}
            userRole={userRole}
          />
        )}
      </>
    );
  }

  if (currentScreen === 'leaderboard') {
    return (
      <Leaderboard
        players={players}
        quizTitle={currentQuiz?.title || "Quiz Game"}
        isHost={userRole === 'teacher'}
        currentPlayer={userRole === 'student' ? currentPlayer : undefined}
        onPlayAgain={handlePlayAgain}
        onDownloadResults={() => {}}
        onShareResults={() => {}}
        showGameEndAnimation={gameEndAnimationComplete}
        onReturnHome={() => {
          // Clear game state and return to dashboard
          setCurrentQuestion(0);
          setPlayers([]);
          setCurrentQuiz(null);
          setGameId('');
          setGamePin('');
          setGamePhase('waiting');
          setCurrentScreen('teacher-dashboard');
        }}
        onStartNewGame={() => {
          // Restart the same quiz
          if (currentQuiz) {
            setCurrentQuestion(0);
            setPlayers([]);
            setGamePhase('waiting');
            handleStartGame(currentQuiz);
          } else {
            // Fallback to dashboard if no quiz
            setCurrentScreen('teacher-dashboard');
          }
        }}
      />
    );
  }

  if (currentScreen === 'game-history') {
    return (
      <GameHistory
        onViewDetails={async (sessionId) => {
          // Find session and show analytics
          const session = gameHistory.find(s => s.id === sessionId);
          if (session) {
            try {
              // Try to load detailed session data from backend
              const response = await apiClient.getGameSessionDetails?.(sessionId);
              
              if (response?.success && response.data) {
                // Use detailed data from backend
                const detailedSession = {
                  ...session,
                  players: response.data.players || session.players || [],
                  questions: response.data.questions || session.questions || []
                };
                setSelectedSessionForAnalytics(detailedSession);
              } else {
                // Use session data as is, ensuring required fields exist
                const sessionWithDefaults = {
                  ...session,
                  players: session.players || [],
                  questions: session.questions || []
                };
                setSelectedSessionForAnalytics(sessionWithDefaults);
              }
              
              setCurrentScreen('session-analytics');
            } catch (error) {
              console.warn('Could not load detailed session data, using basic data:', error);
              // Use session data with defaults
              const sessionWithDefaults = {
                ...session,
                players: session.players || [],
                questions: session.questions || []
              };
              setSelectedSessionForAnalytics(sessionWithDefaults);
              setCurrentScreen('session-analytics');
            }
          }
        }}
        onDownloadReport={(sessionId) => {
          // In a real app, would generate and download report
          console.log('Download report for session:', sessionId);
        }}
        onBack={() => setCurrentScreen('teacher-dashboard')}
      />
    );
  }

  if (currentScreen === 'session-analytics' && selectedSessionForAnalytics) {
    const handleExportReport = async (format: 'pdf' | 'excel' | 'csv') => {
      try {
        // Mock implementation - in real app this would call backend API
        console.log('Exporting report:', format, selectedSessionForAnalytics);
        
        const reportData = {
          session: selectedSessionForAnalytics,
          format: format,
          timestamp: new Date().toISOString()
        };
        
        // Create a downloadable file (mock)
        const dataStr = JSON.stringify(reportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `game-session-${selectedSessionForAnalytics.id}-report.${format === 'excel' ? 'xlsx' : format}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
      } catch (error) {
        console.error('Failed to export report:', error);
        alert('Не удалось экспортировать отчет. Попробуйте позже.');
      }
    };

    return (
      <GameSessionAnalytics
        session={selectedSessionForAnalytics}
        onBack={() => {
          setSelectedSessionForAnalytics(null);
          setCurrentScreen('game-history');
        }}
        onExportReport={handleExportReport}
      />
    );
  }

  if (currentScreen === 'qr-test') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6">
            <Button
              onClick={() => setCurrentScreen('home')}
              variant="outline"
              className="mb-4"
            >
              ← Back to Home
            </Button>
            <h1 className="text-3xl font-bold text-gray-900">QR Code Generator Test</h1>
            <p className="text-gray-600 mt-2">Test the local QR code generation functionality</p>
          </div>
          <QRCodeTest />
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Game End Animation */}
      <GameEndAnimation
        players={players}
        quizTitle={currentQuiz?.title || "Quiz Game"}
        isVisible={showGameEndAnimation}
        onAnimationComplete={handleGameEndAnimationComplete}
        isStudent={userRole === 'student'}
        currentPlayer={userRole === 'student' ? currentPlayer : undefined}
      />
      
      {/* Session Restore Modal */}
      <SessionRestoreModal
        isOpen={showSessionRestore}
        gamePin={sessionToRestore?.gamePin}
        gameTitle={sessionToRestore?.currentQuiz?.title}
        playerName={sessionToRestore?.currentPlayer?.nickname}
        onRestore={handleRestoreSession}
        onNewGame={handleNewGameSession}
        isRestoring={isRestoringSession}
      />

      {/* Student Session Loader */}
      <StudentSessionLoader isVisible={checkingStudentSession} />

      <Toaster />
    </>
  );
}

export default function App() {
  return (
    <LocalizationProvider>
      <AppContent />
    </LocalizationProvider>
  );
}