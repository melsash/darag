import { useState, useCallback } from 'react';
import { Quiz } from '../types/game';
import { apiClient } from '../utils/api';

export function useQuizManagement() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  // Helper function to determine if a quiz is local-only
  const isLocalQuiz = useCallback((quizId: string) => {
    return quizId.startsWith('local_') || /^\d{13}$/.test(quizId);
  }, []);

  // Load quizzes from localStorage
  const loadQuizzesFromLocalStorage = useCallback((): Quiz[] => {
    try {
      const savedQuizzes = localStorage.getItem('daraGame_quizzes');
      if (savedQuizzes) {
        const parsed = JSON.parse(savedQuizzes);
        
        if (Array.isArray(parsed)) {
          const validQuizzes = parsed.filter(quiz => 
            quiz && 
            typeof quiz === 'object' &&
            quiz.id && 
            typeof quiz.title === 'string' &&
            quiz.title.trim() &&
            Array.isArray(quiz.questions)
          );
          
          console.log(`💾 Loaded ${validQuizzes.length}/${parsed.length} valid quizzes from localStorage`);
          return validQuizzes;
        }
      }
    } catch (error) {
      console.error('❌ Error loading quizzes from localStorage:', error);
      localStorage.removeItem('daraGame_quizzes');
    }
    
    return [];
  }, []);

  // Load quizzes from backend
  const loadQuizzesFromBackend = useCallback(async (): Promise<Quiz[]> => {
    try {
      console.log('📚 Loading quizzes from backend...');
      const response = await apiClient.getQuizzes();
      
      if (response && response.success && response.data?.quizzes) {
        const backendQuizzes = response.data.quizzes
          .filter((quiz: any) => quiz && quiz.id && quiz.title)
          .map((quiz: any) => ({
            id: quiz.id,
            title: quiz.title,
            description: quiz.description || '',
            questionsCount: Array.isArray(quiz.questions) ? quiz.questions.length : 0,
            estimatedTime: Math.ceil((Array.isArray(quiz.questions) ? quiz.questions.length : 0) * 0.5),
            difficulty: quiz.difficulty || 'Medium',
            tags: Array.isArray(quiz.tags) ? quiz.tags : [],
            questions: Array.isArray(quiz.questions) ? quiz.questions : []
          }));
        
        console.log(`✅ Loaded ${backendQuizzes.length} quizzes from backend`);
        
        // Save to localStorage as backup
        try {
          localStorage.setItem('daraGame_quizzes', JSON.stringify(backendQuizzes));
        } catch (localError) {
          console.warn('⚠️ Failed to save quizzes to localStorage backup:', localError);
        }
        
        return backendQuizzes;
      } else {
        throw new Error('Invalid backend response');
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.warn('❌ Failed to load quizzes from backend:', errorMsg);
      
      // Fallback to localStorage
      return loadQuizzesFromLocalStorage();
    }
  }, [loadQuizzesFromLocalStorage]);

  // Initialize quizzes
  const initializeQuizzes = useCallback(async () => {
    setIsLoading(true);
    try {
      const loadedQuizzes = await loadQuizzesFromBackend();
      setQuizzes(loadedQuizzes);
    } catch (error) {
      console.error('❌ Failed to initialize quizzes:', error);
      const localQuizzes = loadQuizzesFromLocalStorage();
      setQuizzes(localQuizzes);
    } finally {
      setIsLoading(false);
    }
  }, [loadQuizzesFromBackend, loadQuizzesFromLocalStorage]);

  // Sync local quizzes to backend
  const syncLocalQuizzesToBackend = useCallback(async () => {
    try {
      setIsSyncing(true);
      const localQuizzes = loadQuizzesFromLocalStorage();
      const localOnlyQuizzes = localQuizzes.filter(quiz => isLocalQuiz(quiz.id));
      
      if (localOnlyQuizzes.length === 0) {
        console.log('✅ No local quizzes to sync');
        return;
      }
      
      console.log(`📤 Syncing ${localOnlyQuizzes.length} local quiz(es) to backend...`);
      
      let syncedCount = 0;
      
      for (const localQuiz of localOnlyQuizzes) {
        try {
          if (!localQuiz.title || !localQuiz.questions || localQuiz.questions.length === 0) {
            console.warn(`⚠️ Skipping invalid quiz: "${localQuiz.title}"`);
            continue;
          }
          
          const quizPayload = {
            title: localQuiz.title.trim(),
            description: localQuiz.description?.trim() || '',
            questions: localQuiz.questions,
            difficulty: localQuiz.difficulty || 'Medium',
            tags: localQuiz.tags || [],
            questionsCount: localQuiz.questions.length,
            estimatedTime: Math.ceil(localQuiz.questions.length * 0.5)
          };
          
          const response = await apiClient.saveQuiz(quizPayload);
          
          if (response && response.success) {
            console.log(`✅ Local quiz "${localQuiz.title}" synced to backend`);
            syncedCount++;
          } else {
            console.warn(`❌ Failed to sync local quiz "${localQuiz.title}":`, response?.error);
          }
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : String(error);
          console.warn(`❌ Error syncing local quiz "${localQuiz.title}":`, errorMsg);
          
          // Stop on auth errors
          if (errorMsg.includes('Authentication') || errorMsg.includes('Session expired')) {
            console.error('🔐 Authentication error during sync, stopping');
            break;
          }
        }
        
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      if (syncedCount > 0) {
        console.log(`✅ Sync completed: ${syncedCount}/${localOnlyQuizzes.length} quizzes synced`);
        // Reload quizzes after successful sync
        const updatedQuizzes = await loadQuizzesFromBackend();
        setQuizzes(updatedQuizzes);
      }
      
    } catch (error) {
      console.error('❌ Failed to sync local quizzes:', error);
    } finally {
      setIsSyncing(false);
    }
  }, [loadQuizzesFromLocalStorage, isLocalQuiz, loadQuizzesFromBackend]);

  // Save quiz
  const saveQuiz = useCallback(async (quizData: any, editingQuiz?: Quiz | null): Promise<boolean> => {
    if (!quizData.title?.trim()) {
      throw new Error('Название викторины обязательно для заполнения');
    }

    if (!quizData.questions || quizData.questions.length === 0) {
      throw new Error('Викторина должна содержать хотя бы один вопрос');
    }

    const quizPayload = {
      title: quizData.title.trim(),
      description: quizData.description?.trim() || '',
      questions: quizData.questions,
      difficulty: quizData.difficulty || 'Medium',
      tags: quizData.tags || [],
      questionsCount: quizData.questions.length,
      estimatedTime: Math.ceil(quizData.questions.length * 0.5)
    };

    try {
      let response;
      
      if (editingQuiz && !isLocalQuiz(editingQuiz.id)) {
        // Update existing backend quiz
        try {
          response = await apiClient.updateQuiz(editingQuiz.id, quizPayload);
        } catch (updateError) {
          const errorMsg = updateError instanceof Error ? updateError.message : String(updateError);
          if (errorMsg.includes('404') || errorMsg.includes('Quiz not found')) {
            response = await apiClient.saveQuiz(quizPayload);
          } else {
            throw updateError;
          }
        }
      } else {
        // Create new quiz
        response = await apiClient.saveQuiz(quizPayload);
      }
      
      if (response && response.success) {
        console.log('✅ Quiz saved successfully to backend');
        const updatedQuizzes = await loadQuizzesFromBackend();
        setQuizzes(updatedQuizzes);
        return true;
      } else {
        throw new Error(response?.error || 'Backend save failed');
      }
      
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      
      // Handle auth errors
      if (errorMsg.includes('Authentication') || errorMsg.includes('Session expired')) {
        throw new Error('AUTH_ERROR');
      }
      
      // Fallback to localStorage
      console.warn('🌐 Backend unavailable, saving locally');
      
      let updatedQuizzes: Quiz[];
      
      if (editingQuiz) {
        const updatedQuiz: Quiz = {
          ...editingQuiz,
          title: quizData.title.trim(),
          description: quizData.description?.trim() || '',
          questionsCount: quizData.questions.length,
          estimatedTime: Math.ceil(quizData.questions.length * 0.5),
          difficulty: quizData.difficulty || 'Medium',
          tags: quizData.tags || [],
          questions: quizData.questions
        };
        updatedQuizzes = quizzes.map(quiz => quiz.id === editingQuiz.id ? updatedQuiz : quiz);
      } else {
        const newQuiz: Quiz = {
          id: `local_${Date.now()}`,
          title: quizData.title.trim(),
          description: quizData.description?.trim() || '',
          questionsCount: quizData.questions.length,
          estimatedTime: Math.ceil(quizData.questions.length * 0.5),
          difficulty: quizData.difficulty || 'Medium',
          tags: quizData.tags || [],
          questions: quizData.questions
        };
        updatedQuizzes = [...quizzes, newQuiz];
      }
      
      localStorage.setItem('daraGame_quizzes', JSON.stringify(updatedQuizzes));
      setQuizzes(updatedQuizzes);
      
      throw new Error('OFFLINE_SAVE');
    }
  }, [quizzes, isLocalQuiz, loadQuizzesFromBackend]);

  // Delete quiz
  const deleteQuiz = useCallback(async (quizId: string): Promise<boolean> => {
    const quizToDelete = quizzes.find(quiz => quiz.id === quizId);
    if (!quizToDelete) {
      throw new Error('Quiz not found');
    }

    try {
      if (!isLocalQuiz(quizId)) {
        const response = await apiClient.deleteQuiz(quizId);
        
        if (response.success) {
          const updatedQuizzes = await loadQuizzesFromBackend();
          setQuizzes(updatedQuizzes);
          return true;
        } else {
          throw new Error(response.error || 'Backend delete failed');
        }
      } else {
        throw new Error('Local quiz - delete from localStorage');
      }
    } catch (error) {
      console.warn('❌ Backend delete failed, deleting locally');
      
      const updatedQuizzes = quizzes.filter(quiz => quiz.id !== quizId);
      setQuizzes(updatedQuizzes);
      localStorage.setItem('daraGame_quizzes', JSON.stringify(updatedQuizzes));
      return true;
    }
  }, [quizzes, isLocalQuiz, loadQuizzesFromBackend]);

  return {
    quizzes,
    isLoading,
    isSyncing,
    initializeQuizzes,
    syncLocalQuizzesToBackend,
    saveQuiz,
    deleteQuiz,
    setQuizzes,
  };
}