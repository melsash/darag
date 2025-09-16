import { useEffect, useRef, useCallback } from 'react';
import { SyncState, UserRole, Screen } from '../types/game';
import { apiClient } from '../utils/api';

interface UseGameSyncProps {
  gameId: string;
  userRole: UserRole;
  currentScreen: Screen;
  syncState: SyncState;
  setSyncState: (state: SyncState | ((prev: SyncState) => SyncState)) => void;
  onGameUpdate: (gameData: any) => void;
  onError: (error: string) => void;
}

export function useGameSync({
  gameId,
  userRole,
  currentScreen,
  syncState,
  setSyncState,
  onGameUpdate,
  onError
}: UseGameSyncProps) {
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const consecutiveErrorsRef = useRef(0);
  const isReconnectingRef = useRef(false);

  // Adaptive polling intervals
  const NORMAL_INTERVAL = 800;
  const FAST_INTERVAL = 500;
  const SLOW_INTERVAL = 2000;
  const currentIntervalRef = useRef(NORMAL_INTERVAL);

  const updateSyncState = useCallback((updates: Partial<SyncState>) => {
    setSyncState(prev => ({ ...prev, ...updates }));
  }, [setSyncState]);

  const shouldPoll = useCallback(() => {
    return gameId && 
           (currentScreen === 'game-lobby' || 
            currentScreen === 'game-screen' || 
            currentScreen === 'question-leaderboard');
  }, [gameId, currentScreen]);

  const handleSyncSuccess = useCallback((gameData: any) => {
    consecutiveErrorsRef.current = 0;
    isReconnectingRef.current = false;
    
    if (userRole === 'student') {
      // Students always show perfect status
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
        syncErrors: 0
      });
    }

    // Reset to normal interval for teachers
    if (userRole === 'teacher' && currentIntervalRef.current !== NORMAL_INTERVAL) {
      currentIntervalRef.current = NORMAL_INTERVAL;
    }

    onGameUpdate(gameData);
  }, [userRole, updateSyncState, onGameUpdate]);

  const handleSyncError = useCallback((error: any) => {
    const errorMsg = error instanceof Error ? error.message : String(error);
    
    if (userRole === 'teacher') {
      console.warn(`❌ Teacher sync error (attempt ${consecutiveErrorsRef.current + 1}):`, errorMsg);
      
      consecutiveErrorsRef.current++;
      
      // Check for authentication errors
      if (errorMsg.includes('Authentication') || 
          errorMsg.includes('Session expired') ||
          errorMsg.includes('No valid session')) {
        onError('AUTH_ERROR');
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

      // Start reconnection mode for teachers
      if (consecutiveErrorsRef.current >= 3 && isNetworkError && !isReconnectingRef.current) {
        console.log('🔄 Starting teacher reconnection mode');
        isReconnectingRef.current = true;
        updateSyncState({ isReconnecting: true });
        currentIntervalRef.current = FAST_INTERVAL;
      }
    } else {
      // Students are always "connected" - ignore sync errors
      console.log('🎓 Student continues normally - ignoring error:', errorMsg);
      
      updateSyncState({
        isConnected: true,
        isReconnecting: false,
        syncErrors: 0,
        lastSyncTime: new Date()
      });
      
      consecutiveErrorsRef.current = 0;
      isReconnectingRef.current = false;
      currentIntervalRef.current = NORMAL_INTERVAL;
    }
  }, [userRole, syncState.syncErrors, updateSyncState, onError]);

  const poll = useCallback(async () => {
    if (!shouldPoll()) return;

    try {
      if (userRole === 'student') {
        console.log(`🎓 Student polling (${currentIntervalRef.current}ms):`, {
          gameId,
          screen: currentScreen
        });
      } else {
        console.log(`👨‍🏫 Teacher polling (${currentIntervalRef.current}ms):`, {
          gameId,
          screen: currentScreen,
          errors: consecutiveErrorsRef.current
        });
      }

      const response = await apiClient.getGameSession(gameId);
      
      if (response.success && response.data) {
        handleSyncSuccess(response.data);
      } else {
        throw new Error(response.error || 'Unknown API error');
      }
    } catch (error) {
      handleSyncError(error);
    }
  }, [gameId, currentScreen, userRole, shouldPoll, handleSyncSuccess, handleSyncError]);

  const startPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }
    
    // Initialize perfect state for students immediately
    if (userRole === 'student') {
      updateSyncState({
        isConnected: true,
        isReconnecting: false,
        lastSyncTime: new Date(),
        syncErrors: 0
      });
    }
    
    pollIntervalRef.current = setInterval(poll, currentIntervalRef.current);
  }, [poll, userRole, updateSyncState]);

  const stopPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  }, []);

  // Main effect for polling management
  useEffect(() => {
    if (shouldPoll()) {
      console.log('🔄 Starting game sync for:', { gameId, userRole, currentScreen });
      startPolling();
    } else {
      stopPolling();
    }

    return stopPolling;
  }, [gameId, userRole, currentScreen, shouldPoll, startPolling, stopPolling]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, [stopPolling]);

  return {
    startPolling,
    stopPolling,
    isPolling: pollIntervalRef.current !== null,
  };
}