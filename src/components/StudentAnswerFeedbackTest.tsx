import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { StudentQuizInterface } from "./StudentQuizInterface";

// Тестовый компонент для демонстрации нового потока ответов студентов
export function StudentAnswerFeedbackTest() {
  const [testState, setTestState] = useState<'active' | 'answered-correct' | 'answered-incorrect' | 'waiting' | 'new-question'>('active');
  const [currentQuestionId, setCurrentQuestionId] = useState("test-1");
  const [questionNumber, setQuestionNumber] = useState(1);
  const [timeRemaining, setTimeRemaining] = useState(30);
  const [playerScore, setPlayerScore] = useState(2500);
  const [playerStreak, setPlayerStreak] = useState(2);

  // Timer for active question
  useEffect(() => {
    if (testState === 'active' && timeRemaining > 0) {
      const timer = setTimeout(() => {
        setTimeRemaining(timeRemaining - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [testState, timeRemaining]);

  const mockQuestions = [
    {
      id: "test-1",
      text: "Какая столица Казахстана?",
      answers: ["Алматы", "Астана", "Шымкент", "Актобе"],
      correctIndex: 1,
      timeLimit: 30,
      explanation: "Астана (ныне Нур-Султан) является столицей Казахстана с 1997 года."
    },
    {
      id: "test-2", 
      text: "Какой язык программирования известен своей простотой?",
      answers: ["C++", "Python", "Assembly", "Java"],
      correctIndex: 1,
      timeLimit: 25,
      explanation: "Python разработан для простоты и читаемости кода."
    },
    {
      id: "test-3",
      text: "Сколько будет 2 + 2?",
      answers: ["3", "4", "5", "6"],
      correctIndex: 1,
      timeLimit: 20,
      explanation: "Основная арифметика: 2 + 2 = 4"
    }
  ];

  const currentQuestion = mockQuestions.find(q => q.id === currentQuestionId) || mockQuestions[0];

  const mockPlayer = {
    id: "test-player",
    nickname: "Тестовый студент",
    avatar: "👨‍🎓",
    score: playerScore,
    correctAnswers: Math.floor(playerScore / 1000),
    totalAnswers: questionNumber,
    averageTime: 15,
    streak: playerStreak,
    joinedAt: Date.now(),
    lastAnswerCorrect: testState === 'answered-correct' ? true : testState === 'answered-incorrect' ? false : undefined,
    lastAnswerIndex: testState === 'answered-correct' ? currentQuestion.correctIndex : testState === 'answered-incorrect' ? 0 : undefined,
    lastAnswerTime: 12
  };

  const handleTestAnswer = (answerIndex: number) => {
    const isCorrect = answerIndex === currentQuestion.correctIndex;
    console.log('🧪 Test: Student answered', { answerIndex, isCorrect });
    
    if (isCorrect) {
      setTestState('answered-correct');
      setPlayerScore(prev => prev + 800);
      setPlayerStreak(prev => prev + 1);
    } else {
      setTestState('answered-incorrect'); 
      setPlayerStreak(0);
    }
  };

  const simulateNewQuestion = () => {
    const nextQuestionIndex = (questionNumber % mockQuestions.length);
    const nextQuestion = mockQuestions[nextQuestionIndex];
    
    setCurrentQuestionId(nextQuestion.id);
    setQuestionNumber(prev => prev + 1);
    setTimeRemaining(nextQuestion.timeLimit);
    setTestState('active');
    
    console.log('🧪 Test: New question', { 
      questionId: nextQuestion.id, 
      questionNumber: questionNumber + 1,
      text: nextQuestion.text 
    });
  };

  const resetDemo = () => {
    setCurrentQuestionId("test-1");
    setQuestionNumber(1);
    setTimeRemaining(30);
    setPlayerScore(2500);
    setPlayerStreak(2);
    setTestState('active');
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Test Controls */}
      <div className="fixed top-4 right-4 z-50 bg-white p-6 rounded-xl shadow-lg border max-w-sm">
        <h3 className="font-bold mb-3 text-center">🧪 Демо Потока Ответов</h3>
        
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Button 
              onClick={() => setTestState('active')} 
              variant={testState === 'active' ? 'default' : 'outline'}
              size="sm"
              className="text-xs"
            >
              🎯 Вопрос
            </Button>
            <Button 
              onClick={() => setTestState('answered-correct')} 
              variant={testState === 'answered-correct' ? 'default' : 'outline'}
              size="sm"
              className="text-xs"
            >
              ✅ Правильно
            </Button>
            <Button 
              onClick={() => setTestState('answered-incorrect')} 
              variant={testState === 'answered-incorrect' ? 'default' : 'outline'}
              size="sm"
              className="text-xs"
            >
              ❌ Неправильно
            </Button>
            <Button 
              onClick={() => setTestState('waiting')} 
              variant={testState === 'waiting' ? 'default' : 'outline'}
              size="sm"
              className="text-xs"
            >
              ⏳ Ожидание
            </Button>
          </div>
          
          <div className="border-t pt-3">
            <Button 
              onClick={simulateNewQuestion}
              variant="secondary"
              size="sm"
              className="w-full mb-2"
            >
              🔄 Новый Вопрос
            </Button>
            <Button 
              onClick={resetDemo}
              variant="outline"
              size="sm"
              className="w-full"
            >
              🔄 Сброс Демо
            </Button>
          </div>
        </div>

        <div className="mt-4 p-3 bg-gray-50 rounded-lg text-xs">
          <div className="flex justify-between mb-1">
            <span>Вопрос:</span>
            <Badge variant="outline">{questionNumber}/5</Badge>
          </div>
          <div className="flex justify-between mb-1">
            <span>Очки:</span>
            <span className="font-bold">{playerScore.toLocaleString()}</span>
          </div>
          <div className="flex justify-between mb-1">
            <span>Серия:</span>
            <span className="font-bold">{playerStreak}</span>
          </div>
          <div className="flex justify-between">
            <span>Состояние:</span>
            <span className="font-mono text-xs">{testState}</span>
          </div>
        </div>
      </div>

      {/* Student Interface */}
      <StudentQuizInterface
        key={`${currentQuestionId}-${testState}`}
        question={currentQuestion}
        questionNumber={questionNumber}
        totalQuestions={5}
        timeRemaining={timeRemaining}
        playerScore={playerScore}
        playerStreak={playerStreak}
        gameId="demo-game"
        currentPlayer={mockPlayer}
        onAnswer={handleTestAnswer}
        isWaitingForNext={testState === 'waiting'}
        onLeaveGame={() => alert('🧪 Demo: Выход из игры')}
      />
    </div>
  );
}