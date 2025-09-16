import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Progress } from "./ui/progress";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  LineChart, 
  Line, 
  Area, 
  AreaChart 
} from "recharts";
import { 
  ArrowLeft, 
  Download, 
  Share2, 
  TrendingUp, 
  TrendingDown, 
  Users, 
  Clock, 
  Target, 
  Award,
  Eye,
  CheckCircle,
  XCircle,
  AlertCircle
} from "lucide-react";
import { useTranslation } from "../utils/localization";

interface Player {
  id: string;
  nickname: string;
  score: number;
  correctAnswers: number;
  totalAnswers: number;
  averageTime: number;
  streak: number;
  answers?: {
    questionIndex: number;
    answerIndex: number;
    timeToAnswer: number;
    isCorrect: boolean;
  }[];
}

interface Question {
  id: string;
  text: string;
  answers: string[];
  correctIndex: number;
  timeLimit: number;
  explanation?: string;
}

interface GameSession {
  id: string;
  gameId: string;
  quizId: string;
  quizTitle: string;
  playersCount: number;
  duration: number;
  averageScore: number;
  topScore: number;
  difficulty: "Easy" | "Medium" | "Hard";
  questionsCount: number;
  playedAt: Date;
  players: Player[];
  questions?: Question[];
}

interface GameSessionAnalyticsProps {
  session: GameSession;
  onBack: () => void;
  onExportReport: (format: 'pdf' | 'excel' | 'csv') => void;
}

const CHART_COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00ff00', '#ff0000'];

export function GameSessionAnalytics({ session, onBack, onExportReport }: GameSessionAnalyticsProps) {
  const { t } = useTranslation();
  const [selectedTab, setSelectedTab] = useState('overview');

  // Calculate detailed analytics
  const analytics = useMemo(() => {
    const players = session.players || [];
    const questions = session.questions || [];
    
    // Overall statistics
    const totalAnswers = players.reduce((sum, p) => sum + (p.totalAnswers || 0), 0);
    const totalCorrect = players.reduce((sum, p) => sum + (p.correctAnswers || 0), 0);
    const overallAccuracy = totalAnswers > 0 ? (totalCorrect / totalAnswers) * 100 : 0;
    
    // Performance distribution
    const scoreRanges = [
      { range: '0-20%', count: 0, color: '#ef4444' },
      { range: '21-40%', count: 0, color: '#f97316' },
      { range: '41-60%', count: 0, color: '#eab308' },
      { range: '61-80%', count: 0, color: '#22d3ee' },
      { range: '81-100%', count: 0, color: '#22c55e' }
    ];
    
    players.forEach(player => {
      const accuracy = player.totalAnswers > 0 ? (player.correctAnswers / player.totalAnswers) * 100 : 0;
      if (accuracy <= 20) scoreRanges[0].count++;
      else if (accuracy <= 40) scoreRanges[1].count++;
      else if (accuracy <= 60) scoreRanges[2].count++;
      else if (accuracy <= 80) scoreRanges[3].count++;
      else scoreRanges[4].count++;
    });
    
    // Question difficulty analysis
    const questionStats = questions.map((question, index) => {
      const questionAnswers = players.map(p => 
        p.answers?.find(a => a.questionIndex === index)
      ).filter(Boolean);
      
      const correctCount = questionAnswers.filter(a => a?.isCorrect).length;
      const totalCount = questionAnswers.length;
      const accuracy = totalCount > 0 ? (correctCount / totalCount) * 100 : 0;
      const avgTime = questionAnswers.length > 0 
        ? questionAnswers.reduce((sum, a) => sum + (a?.timeToAnswer || 0), 0) / questionAnswers.length 
        : 0;
        
      return {
        questionNumber: index + 1,
        text: question.text.substring(0, 50) + (question.text.length > 50 ? '...' : ''),
        accuracy: Math.round(accuracy),
        correctCount,
        totalCount,
        averageTime: Math.round(avgTime),
        difficulty: accuracy > 80 ? 'Easy' : accuracy > 60 ? 'Medium' : 'Hard'
      };
    });
    
    // Time progression analysis
    const timeProgression = questions.map((_, index) => {
      const questionAnswers = players.map(p => 
        p.answers?.find(a => a.questionIndex === index)
      ).filter(Boolean);
      
      const avgTime = questionAnswers.length > 0 
        ? questionAnswers.reduce((sum, a) => sum + (a?.timeToAnswer || 0), 0) / questionAnswers.length 
        : 0;
        
      return {
        question: index + 1,
        averageTime: Math.round(avgTime),
        answeredCount: questionAnswers.length
      };
    });
    
    // Top performers
    const topPerformers = [...players]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((player, index) => ({
        ...player,
        rank: index + 1,
        accuracy: player.totalAnswers > 0 ? Math.round((player.correctAnswers / player.totalAnswers) * 100) : 0
      }));
    
    return {
      overallAccuracy: Math.round(overallAccuracy),
      scoreRanges: scoreRanges.filter(range => range.count > 0),
      questionStats,
      timeProgression,
      topPerformers,
      averageCompletionTime: Math.round(players.reduce((sum, p) => sum + (p.averageTime || 0), 0) / Math.max(players.length, 1))
    };
  }, [session]);

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('ru-RU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Easy': return 'text-green-600 bg-green-100';
      case 'Medium': return 'text-yellow-600 bg-yellow-100';
      case 'Hard': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button onClick={onBack} variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              {t.analytics?.back || 'Назад'}
            </Button>
            <div>
              <h1 className="text-3xl mb-1">{session.quizTitle}</h1>
              <p className="text-muted-foreground">
                {formatDate(session.playedAt)} • {session.playersCount} {t.analytics?.players || 'участников'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button onClick={() => onExportReport('pdf')} variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              PDF
            </Button>
            <Button onClick={() => onExportReport('excel')} variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              Excel
            </Button>
            <Button onClick={() => onExportReport('csv')} variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              CSV
            </Button>
            <Button variant="outline" size="sm">
              <Share2 className="w-4 h-4 mr-2" />
              {t.analytics?.share || 'Поделиться'}
            </Button>
          </div>
        </div>

        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {t.analytics?.participants || 'Участники'}
                  </p>
                  <p className="text-2xl">{session.playersCount}</p>
                </div>
                <Users className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {t.analytics?.accuracy || 'Точность'}
                  </p>
                  <p className="text-2xl">{analytics.overallAccuracy}%</p>
                </div>
                <Target className="w-8 h-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {t.analytics?.avgScore || 'Средний балл'}
                  </p>
                  <p className="text-2xl">{session.averageScore}</p>
                </div>
                <Award className="w-8 h-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {t.analytics?.avgTime || 'Среднее время'}
                  </p>
                  <p className="text-2xl">{analytics.averageCompletionTime}с</p>
                </div>
                <Clock className="w-8 h-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Analytics Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">{t.analytics?.overview || 'Обзор'}</TabsTrigger>
            <TabsTrigger value="questions">{t.analytics?.questions || 'Вопросы'}</TabsTrigger>
            <TabsTrigger value="students">{t.analytics?.students || 'Студенты'}</TabsTrigger>
            <TabsTrigger value="performance">{t.analytics?.performance || 'Производительность'}</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Score Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle>{t.analytics?.scoreDistribution || 'Распределение баллов'}</CardTitle>
                  <CardDescription>
                    {t.analytics?.scoreDistributionDesc || 'Как распределились результаты участников'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={analytics.scoreRanges}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ range, count }) => `${range}: ${count}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="count"
                      >
                        {analytics.scoreRanges.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Time Progression */}
              <Card>
                <CardHeader>
                  <CardTitle>{t.analytics?.timeProgression || 'Динамика времени ответов'}</CardTitle>
                  <CardDescription>
                    {t.analytics?.timeProgressionDesc || 'Как менялось время ответов по ходу игры'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={analytics.timeProgression}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="question" />
                      <YAxis />
                      <Tooltip />
                      <Area 
                        type="monotone" 
                        dataKey="averageTime" 
                        stroke="#8884d8" 
                        fill="#8884d8" 
                        fillOpacity={0.3}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Questions Analysis Tab */}
          <TabsContent value="questions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{t.analytics?.questionAnalysis || 'Анализ вопросов'}</CardTitle>
                <CardDescription>
                  {t.analytics?.questionAnalysisDesc || 'Детальная статистика по каждому вопросу'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analytics.questionStats.map((question, index) => (
                    <div key={index} className="p-4 border rounded-lg">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline">{t.analytics?.question || 'Вопрос'} {question.questionNumber}</Badge>
                            <Badge className={getDifficultyColor(question.difficulty)}>
                              {question.difficulty}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{question.text}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl">{question.accuracy}%</p>
                          <p className="text-xs text-muted-foreground">
                            {question.correctCount}/{question.totalCount} {t.analytics?.correct || 'правильно'}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <div className="flex-1">
                          <Progress value={question.accuracy} className="h-2" />
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="w-4 h-4" />
                          {question.averageTime}с
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Students Tab */}
          <TabsContent value="students" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{t.analytics?.topPerformers || 'Лучшие результаты'}</CardTitle>
                <CardDescription>
                  {t.analytics?.topPerformersDesc || 'ТОП-5 участников по итогам игры'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analytics.topPerformers.map((player, index) => (
                    <div key={player.id} className="flex items-center gap-4 p-4 border rounded-lg">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm">
                        {player.rank}
                      </div>
                      
                      <Avatar className="w-10 h-10">
                        <AvatarFallback>
                          {player.nickname.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1">
                        <p className="font-medium">{player.nickname}</p>
                        <p className="text-sm text-muted-foreground">
                          {player.correctAnswers}/{player.totalAnswers} {t.analytics?.correct || 'правильно'} • {player.accuracy}%
                        </p>
                      </div>
                      
                      <div className="text-right">
                        <p className="text-lg">{player.score}</p>
                        <p className="text-xs text-muted-foreground">
                          {t.analytics?.points || 'баллов'}
                        </p>
                      </div>
                      
                      <div className="text-right">
                        <p className="text-sm">{Math.round(player.averageTime)}с</p>
                        <p className="text-xs text-muted-foreground">
                          {t.analytics?.avgTime || 'среднее'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Performance Tab */}
          <TabsContent value="performance" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Question Difficulty Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>{t.analytics?.questionDifficulty || 'Сложность вопросов'}</CardTitle>
                  <CardDescription>
                    {t.analytics?.questionDifficultyDesc || 'Точность ответов по вопросам'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={analytics.questionStats}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="questionNumber" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="accuracy" fill="#8884d8" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Performance Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>{t.analytics?.performanceSummary || 'Сводка результатов'}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{t.analytics?.questionsTotal || 'Всего вопросов'}</span>
                    <span className="font-medium">{session.questionsCount}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{t.analytics?.participantsTotal || 'Всего участников'}</span>
                    <span className="font-medium">{session.playersCount}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{t.analytics?.gameTime || 'Время игры'}</span>
                    <span className="font-medium">{session.duration} мин</span>
                  </div>
                  
                  <Separator />
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{t.analytics?.topScore || 'Лучший результат'}</span>
                    <span className="font-medium text-green-600">{session.topScore}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{t.analytics?.avgScore || 'Средний балл'}</span>
                    <span className="font-medium">{session.averageScore}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{t.analytics?.completionRate || 'Процент завершения'}</span>
                    <span className="font-medium">100%</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}