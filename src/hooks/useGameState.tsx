import { useState, useCallback, useRef } from 'react';
import { Quiz, Player } from '../types/game';

type GamePhase = 'waiting' | 'active' | 'results' | 'leaderboard';

interface GameState {
  currentQuiz: Quiz | null;
  gamePin: string;
  gameId: string;
  players: Player[];
  currentQuestion: number;
  gameData: any;
  currentPlayer: any;
  showingQuestionResults: boolean;
  questionTimeRemaining: number;
  isWaitingForNext: boolean;
  gamePhase: GamePhase;
  isAdvancingQuestion: boolean;
}

const initialGameState: GameState = {
  currentQuiz: null,
  gamePin: "",
  gameId: "",
  players: [],
  currentQuestion: 0,
  gameData: null,
  currentPlayer: null,
  showingQuestionResults: false,
  questionTimeRemaining: 30,
  isWaitingForNext: false,
  gamePhase: 'waiting',
  isAdvancingQuestion: false,
};

export function useGameState() {
  const [gameState, setGameState] = useState<GameState>(initialGameState);
  const gameStateRef = useRef(gameState);
  
  // Keep ref in sync
  gameStateRef.current = gameState;

  const updateGameState = useCallback((updates: Partial<GameState>) => {
    setGameState(prev => {
      const newState = { ...prev, ...updates };
      gameStateRef.current = newState;
      return newState;
    });
  }, []);

  const resetGameState = useCallback(() => {
    setGameState(initialGameState);
    gameStateRef.current = initialGameState;
  }, []);

  const setCurrentQuiz = useCallback((quiz: Quiz | null) => {
    updateGameState({ currentQuiz: quiz });
  }, [updateGameState]);

  const setGamePin = useCallback((pin: string) => {
    updateGameState({ gamePin: pin });
  }, [updateGameState]);

  const setGameId = useCallback((id: string) => {
    updateGameState({ gameId: id });
  }, [updateGameState]);

  const setPlayers = useCallback((players: Player[]) => {
    updateGameState({ players });
  }, [updateGameState]);

  const setCurrentQuestion = useCallback((question: number) => {
    updateGameState({ currentQuestion: question });
  }, [updateGameState]);

  const setCurrentPlayer = useCallback((player: any) => {
    updateGameState({ currentPlayer: player });
  }, [updateGameState]);

  const setQuestionTimeRemaining = useCallback((time: number) => {
    updateGameState({ questionTimeRemaining: time });
  }, [updateGameState]);

  const setIsWaitingForNext = useCallback((waiting: boolean) => {
    updateGameState({ isWaitingForNext: waiting });
  }, [updateGameState]);

  const setGamePhase = useCallback((phase: GamePhase) => {
    updateGameState({ gamePhase: phase });
  }, [updateGameState]);

  const setIsAdvancingQuestion = useCallback((advancing: boolean) => {
    updateGameState({ isAdvancingQuestion: advancing });
  }, [updateGameState]);

  return {
    gameState,
    gameStateRef,
    updateGameState,
    resetGameState,
    setCurrentQuiz,
    setGamePin,
    setGameId,
    setPlayers,
    setCurrentQuestion,
    setCurrentPlayer,
    setQuestionTimeRemaining,
    setIsWaitingForNext,
    setGamePhase,
    setIsAdvancingQuestion,
  };
}