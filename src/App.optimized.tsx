import React, { useState, useEffect, useMemo, useCallback } from "react";
import { LocalizationProvider, useTranslation } from "./utils/localization";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { LoadingScreen } from "./components/LoadingScreen";

// Hooks
import { useGameState } from "./hooks/useGameState";
import { useStudentSession } from "./hooks/useStudentSession";
import { useQuizManagement } from "./hooks/useQuizManagement";
import { useGameSync } from "./hooks/useGameSync";

// Types
import { Screen, UserRole, UserData, SyncState } from "./types/game";

// Core components
import { HomeScreen } from "./screens/HomeScreen";
import { TeacherDashboard } from "./screens/TeacherDashboard";
import { GameScreens } from "./screens/GameScreens";

// Utility imports
import { apiClient } from "./utils/api";
import { getSession, signOut, supabase } from "./utils/database";
import { Toaster } from "./components/ui/sonner";

function AppContent() {
  const { t } = useTranslation();
  
  // Core state
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [gameCodeInput, setGameCodeInput] = useState('');
  const [editingQuiz, setEditingQuiz] = useState<any>(null);
  const [gameHistory, setGameHistory] = useState<any[]>([]);
  const [selectedSessionForAnalytics, setSelectedSessionForAnalytics] = useState<any>(null);
  const [showSessionRestore, setShowSessionRestore] = useState(false);
  const [sessionToRestore, setSessionToRestore] = useState<any>(null);
  const [isRestoringSession, setIsRestoringSession] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [showDebugPanel, setShowDebugPanel] = useState(false);
  const [showGameEndAnimation, setShowGameEndAnimation] = useState(false);
  const [gameEndAnimationComplete, setGameEndAnimationComplete] = useState(false);

  // Hooks
  const gameState = useGameState();
  const studentSession = useStudentSession();
  const quizManagement = useQuizManagement();
  
  // Sync state
  const [syncState, setSyncState] = useState<SyncState>({
    isConnected: true,
    isReconnecting: false,
    lastSyncTime: new Date(),
    syncErrors: 0
  });

  // Auth initialization effect
  useEffect(() => {
    let isMounted = true;
    
    const initializeAuth = async () => {
      try {
        await new Promise(resolve => setTimeout(resolve, 100));
        if (isMounted) {
          await checkExistingSession();
          await checkStudentSession();
        }
      } catch (error) {
        console.error('Error during auth initialization:', error);
      }
    };
    
    initializeAuth();
    
    // Set up session refresh listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted) return;
      
      console.log('Auth state changed:', event, session?.access_token ? 'token present' : 'no token');
      
      if (event === 'SIGNED_IN' && session?.access_token) {
        apiClient.setToken(session.access_token);
      } else if (event === 'TOKEN_REFRESHED' && session?.access_token) {
        apiClient.setToken(session.access_token);
      } else if (event === 'SIGNED_OUT') {
        apiClient.clearToken();
        setUserData(null);
        setUserRole(null);
        quizManagement.setQuizzes([]);
        setGameHistory([]);
        setCurrentScreen('home');
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [quizManagement]);

  // Initialize quizzes effect
  useEffect(() => {
    if (userRole === 'teacher' && userData) {
      quizManagement.initializeQuizzes();
    }
  }, [userRole, userData, quizManagement]);

  const checkExistingSession = useCallback(async () => {
    try {
      console.log('Checking existing session...');
      const { data, error } = await getSession();
      
      if (error || !data.session?.access_token) {
        return;
      }
      
      const session = data.session;
      const now = Math.floor(Date.now() / 1000);
      
      if (session.expires_at && session.expires_at <= (now + 300)) {
        await signOut();
        return;
      }
      
      apiClient.setToken(session.access_token);
      
      const profilePromise = apiClient.getProfile();
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Profile request timeout')), 5000);
      });
      
      const profile = await Promise.race([profilePromise, timeoutPromise]);
      
      if (profile.success && profile.user) {
        setUserData(profile.user);
        setUserRole('teacher');
        setCurrentScreen('teacher-dashboard');
        
        // Load data in background
        setTimeout(async () => {
          try {
            await quizManagement.syncLocalQuizzesToBackend();
            await quizManagement.initializeQuizzes();
            
            const sessions = await apiClient.getGameSessions();
            if (sessions.success && sessions.data) {
              const sessionArray = Array.isArray(sessions.data) ? sessions.data : [];
              setGameHistory(sessionArray.map((session: any) => ({
                ...session,
                playedAt: new Date(session.playedAt)
              })));
            }
          } catch (error) {
            console.log('Could not load data from backend');
          }
        }, 2000);
      } else {
        apiClient.clearToken();
        await signOut();
      }
    } catch (error) {
      console.log('Session check error:', error);
    }
  }, [quizManagement]);

  const checkStudentSession = useCallback(async () => {
    const savedSession = studentSession.checkStudentSession();
    if (savedSession) {
      setSessionToRestore(savedSession);
      setShowSessionRestore(true);
    }
  }, [studentSession]);

  // Game sync hook
  const gameSync = useGameSync({
    gameId: gameState.gameState.gameId,
    userRole,
    currentScreen,
    syncState,
    setSyncState,
    onGameUpdate: handleGameUpdate,
    onError: handleSyncError
  });

  function handleGameUpdate(gameData: any) {
    // Process game data updates
    if (gameData.status === 'finished') {
      if (currentScreen !== 'leaderboard') {
        setCurrentScreen('leaderboard');
        if (userRole === 'student') {
          setTimeout(() => studentSession.clearStudentSession(), 30000);
        }
      }
      return;
    }

    // Update players and question state
    gameState.setPlayers(gameData.players || []);
    
    const newQuestionIndex = gameData.currentQuestion || 0;
    if (newQuestionIndex !== gameState.gameState.currentQuestion) {
      gameState.setCurrentQuestion(newQuestionIndex);
    }
    
    if (gameData.questionTimeRemaining !== undefined) {
      gameState.setQuestionTimeRemaining(gameData.questionTimeRemaining);
    }

    // Handle student-specific sync
    if (userRole === 'student') {
      handleStudentSync(gameData);
    }
  }

  function handleStudentSync(gameData: any) {
    if (gameData.status === 'playing') {
      if (currentScreen === 'game-lobby') {
        setCurrentScreen('game-screen');
        gameState.setIsWaitingForNext(gameData.currentPhase !== 'question');
      }
      
      if (gameData.currentPhase === 'leaderboard' && currentScreen === 'game-screen') {
        setCurrentScreen('question-leaderboard');
        gameState.setIsWaitingForNext(false);
      } else if (gameData.currentPhase === 'question') {
        handleStudentQuestionPhase(gameData);
      }
    }
  }

  function handleStudentQuestionPhase(gameData: any) {
    const questionIndex = gameData.currentQuestion || 0;
    const isNewQuestion = questionIndex !== gameState.gameState.currentQuestion;
    
    if (isNewQuestion) {
      gameState.setIsWaitingForNext(false);
    } else {
      const hasAnswered = gameState.gameState.currentPlayer?.lastAnswerIndex !== undefined && 
                         gameState.gameState.currentPlayer?.lastAnswerCorrect !== undefined;
      gameState.setIsWaitingForNext(hasAnswered);
    }
    
    if (currentScreen !== 'game-screen') {
      setCurrentScreen('game-screen');
    }
  }

  function handleSyncError(errorType: string) {
    if (errorType === 'AUTH_ERROR') {
      handleLogout();
    }
  }

  const handleLogout = useCallback(async () => {
    try {
      await signOut();
      apiClient.clearToken();
      setUserData(null);
      setUserRole(null);
      setCurrentScreen('home');
      studentSession.clearStudentSession();
      gameState.resetGameState();
    } catch (error) {
      console.error('Logout error:', error);
    }
  }, [studentSession, gameState]);

  const handleLogin = useCallback(async (user: UserData) => {
    setUserData(user);
    setUserRole('teacher');
    setCurrentScreen('teacher-dashboard');
    
    setTimeout(async () => {
      const { data } = await getSession();
      if (data.session?.access_token) {
        apiClient.setToken(data.session.access_token);
        await quizManagement.syncLocalQuizzesToBackend();
        await quizManagement.initializeQuizzes();
      }
    }, 1000);
  }, [quizManagement]);

  // Memoized screen components to prevent unnecessary re-renders
  const screenComponents = useMemo(() => {
    const commonProps = {
      userData,
      userRole,
      gameState: gameState.gameState,
      quizzes: quizManagement.quizzes,
      gameHistory,
      syncState,
      onScreenChange: setCurrentScreen,
      onGameStateUpdate: gameState.updateGameState,
      onLogout: handleLogout,
    };

    return {
      home: (
        <HomeScreen
          gameCodeInput={gameCodeInput}
          onGameCodeChange={setGameCodeInput}
          onRoleSelect={setUserRole}
          onScreenChange={setCurrentScreen}
        />
      ),
      'teacher-dashboard': (
        <TeacherDashboard
          {...commonProps}
          editingQuiz={editingQuiz}
          showDebugPanel={showDebugPanel}
          quizManagement={quizManagement}
          onCreateQuiz={() => {
            setEditingQuiz(null);
            setCurrentScreen('create-quiz');
          }}
          onEditQuiz={setEditingQuiz}
          onToggleDebug={() => setShowDebugPanel(!showDebugPanel)}
          onShowInstructions={() => setShowInstructions(true)}
          onShowHistory={() => setCurrentScreen('game-history')}
        />
      ),
      // Add other screens...
    };
  }, [
    userData,
    userRole,
    gameState.gameState,
    quizManagement.quizzes,
    gameHistory,
    syncState,
    gameCodeInput,
    editingQuiz,
    showDebugPanel,
    gameState,
    handleLogout,
    quizManagement
  ]);

  // Loading state
  if (quizManagement.isLoading) {
    return (
      <LoadingScreen
        title="Загрузка приложения"
        message="Инициализация системы викторин..."
        gradient="from-purple-100 via-blue-100 to-cyan-100"
      />
    );
  }

  return (
    <ErrorBoundary onError={(error, errorInfo) => {
      console.error('App Error:', error, errorInfo);
      // In production, send to error reporting service
    }}>
      {screenComponents[currentScreen] || screenComponents.home}
      
      {/* Modals and overlays */}
      {showInstructions && (
        <div>Instructions Modal</div>
      )}
      
      <Toaster />
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <LocalizationProvider>
      <AppContent />
    </LocalizationProvider>
  );
}