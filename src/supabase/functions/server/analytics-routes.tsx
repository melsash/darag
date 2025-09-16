import { Hono } from 'npm:hono';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';

const analyticsRoutes = new Hono();

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

// Get teacher analytics
analyticsRoutes.get('/teacher/:teacherId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const teacherId = c.req.param('teacherId');
    
    // Verify user can access this teacher's data
    if (user.id !== teacherId) {
      return c.json({ error: 'Access denied' }, 403);
    }

    // Get teacher data
    const teacherData = await kv.get(`teacher:${teacherId}`);
    if (!teacherData) {
      return c.json({ error: 'Teacher not found' }, 404);
    }

    // Get all quizzes for this teacher
    const quizzes = await kv.getByPrefix(`quiz:${teacherId}:`);
    
    // Get all game sessions for this teacher
    const sessions = await kv.getByPrefix(`session:${teacherId}:`);

    // Calculate analytics
    const totalQuizzes = quizzes.length;
    const totalSessions = sessions.length;
    const totalPlayers = sessions.reduce((sum, session) => sum + (session.players?.length || 0), 0);
    
    // Calculate average session metrics
    const avgPlayersPerSession = totalSessions > 0 ? totalPlayers / totalSessions : 0;
    
    // Get recent activity (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentSessions = sessions.filter(session => 
      new Date(session.playedAt || session.createdAt) > thirtyDaysAgo
    );

    // Calculate quiz popularity
    const quizPopularity = quizzes.map(quiz => {
      const quizSessions = sessions.filter(session => session.quizId === quiz.id);
      return {
        quizId: quiz.id,
        title: quiz.title,
        timesPlayed: quizSessions.length,
        totalPlayers: quizSessions.reduce((sum, session) => sum + (session.players?.length || 0), 0),
        avgScore: quizSessions.reduce((sum, session) => {
          const players = session.players || [];
          const avgSessionScore = players.length > 0 
            ? players.reduce((s, p) => s + (p.score || 0), 0) / players.length 
            : 0;
          return sum + avgSessionScore;
        }, 0) / Math.max(quizSessions.length, 1)
      };
    }).sort((a, b) => b.timesPlayed - a.timesPlayed);

    // Calculate daily activity for the last 30 days
    const dailyActivity = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      
      const daySessions = sessions.filter(session => {
        const sessionDate = new Date(session.playedAt || session.createdAt).toISOString().split('T')[0];
        return sessionDate === dateStr;
      });
      
      dailyActivity.push({
        date: dateStr,
        sessions: daySessions.length,
        players: daySessions.reduce((sum, session) => sum + (session.players?.length || 0), 0)
      });
    }

    // Calculate performance metrics
    const performanceMetrics = {
      totalQuizzes,
      totalSessions,
      totalPlayers,
      avgPlayersPerSession: Math.round(avgPlayersPerSession * 100) / 100,
      recentActivity: recentSessions.length,
      mostPopularQuiz: quizPopularity[0] || null,
      avgSessionDuration: sessions.reduce((sum, session) => {
        if (session.startedAt && session.finishedAt) {
          const start = new Date(session.startedAt);
          const end = new Date(session.finishedAt);
          return sum + (end.getTime() - start.getTime()) / 1000 / 60; // minutes
        }
        return sum;
      }, 0) / Math.max(sessions.length, 1)
    };

    return c.json({
      success: true,
      data: {
        teacher: {
          id: teacherData.id,
          name: teacherData.name,
          email: teacherData.email,
          school: teacherData.school,
          createdAt: teacherData.createdAt
        },
        performance: performanceMetrics,
        quizPopularity,
        dailyActivity,
        recentSessions: recentSessions.slice(0, 10).map(session => ({
          id: session.id,
          quizTitle: session.quizTitle,
          playersCount: session.players?.length || 0,
          playedAt: session.playedAt,
          duration: session.startedAt && session.finishedAt 
            ? Math.round((new Date(session.finishedAt).getTime() - new Date(session.startedAt).getTime()) / 1000 / 60)
            : null
        }))
      }
    });

  } catch (error) {
    console.error('Error getting teacher analytics:', error);
    return c.json({ error: 'Failed to get analytics' }, 500);
  }
});

// Get game session analytics
analyticsRoutes.get('/session/:sessionId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const sessionId = c.req.param('sessionId');
    const session = await kv.get(sessionId);
    
    if (!session) {
      return c.json({ error: 'Session not found' }, 404);
    }

    // Verify user can access this session
    if (session.teacherId !== user.id) {
      return c.json({ error: 'Access denied' }, 403);
    }

    const players = session.players || [];
    const questions = session.questions || [];

    // Calculate session analytics
    const totalPlayers = players.length;
    const totalQuestions = questions.length;
    
    // Calculate answer accuracy per question
    const questionAnalytics = questions.map((question, index) => {
      const correctAnswers = players.filter(player => 
        player.answers && player.answers[index] === question.correctIndex
      ).length;
      
      return {
        questionIndex: index,
        questionText: question.text,
        correctAnswers,
        totalAnswers: players.filter(player => 
          player.answers && player.answers[index] !== undefined
        ).length,
        accuracy: totalPlayers > 0 ? (correctAnswers / totalPlayers) * 100 : 0,
        avgTimeToAnswer: players.reduce((sum, player) => {
          const answerTime = player.answerTimes && player.answerTimes[index];
          return sum + (answerTime || 0);
        }, 0) / Math.max(totalPlayers, 1)
      };
    });

    // Calculate player performance
    const playerAnalytics = players.map(player => {
      const correctAnswers = player.correctAnswers || 0;
      const totalAnswers = player.totalAnswers || 0;
      const accuracy = totalAnswers > 0 ? (correctAnswers / totalAnswers) * 100 : 0;
      
      return {
        id: player.id,
        name: player.nickname || player.name,
        avatar: player.avatar,
        score: player.score || 0,
        correctAnswers,
        totalAnswers,
        accuracy: Math.round(accuracy * 100) / 100,
        avgTimeToAnswer: player.averageTime || 0,
        streak: player.streak || 0,
        rank: 1 // Will be calculated after sorting
      };
    }).sort((a, b) => b.score - a.score);

    // Add ranks
    playerAnalytics.forEach((player, index) => {
      player.rank = index + 1;
    });

    // Calculate overall session metrics
    const sessionMetrics = {
      totalPlayers,
      totalQuestions,
      avgAccuracy: questionAnalytics.reduce((sum, q) => sum + q.accuracy, 0) / Math.max(totalQuestions, 1),
      avgScore: players.reduce((sum, p) => sum + (p.score || 0), 0) / Math.max(totalPlayers, 1),
      duration: session.startedAt && session.finishedAt 
        ? Math.round((new Date(session.finishedAt).getTime() - new Date(session.startedAt).getTime()) / 1000 / 60)
        : null,
      completionRate: totalPlayers > 0 
        ? (players.filter(p => p.totalAnswers === totalQuestions).length / totalPlayers) * 100 
        : 0
    };

    return c.json({
      success: true,
      data: {
        session: {
          id: session.id,
          quizTitle: session.quizTitle,
          playedAt: session.playedAt,
          startedAt: session.startedAt,
          finishedAt: session.finishedAt,
          status: session.status
        },
        metrics: sessionMetrics,
        questionAnalytics,
        playerAnalytics,
        leaderboard: playerAnalytics.slice(0, 10) // Top 10 players
      }
    });

  } catch (error) {
    console.error('Error getting session analytics:', error);
    return c.json({ error: 'Failed to get session analytics' }, 500);
  }
});

// Get global analytics (admin only)
analyticsRoutes.get('/global', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    // Check if user is admin (you can implement admin check here)
    // For now, we'll allow any authenticated user to see global stats
    
    // Get all teachers
    const teachers = await kv.getByPrefix('teacher:');
    
    // Get all quizzes
    const allQuizzes = await kv.getByPrefix('quiz:');
    
    // Get all sessions
    const allSessions = await kv.getByPrefix('session:');

    // Calculate global metrics
    const totalTeachers = teachers.length;
    const totalQuizzes = allQuizzes.length;
    const totalSessions = allSessions.length;
    const totalPlayers = allSessions.reduce((sum, session) => sum + (session.players?.length || 0), 0);

    // Calculate growth metrics (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentTeachers = teachers.filter(teacher => 
      new Date(teacher.createdAt) > thirtyDaysAgo
    ).length;
    
    const recentSessions = allSessions.filter(session => 
      new Date(session.playedAt || session.createdAt) > thirtyDaysAgo
    ).length;

    // Calculate daily activity
    const dailyActivity = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      
      const daySessions = allSessions.filter(session => {
        const sessionDate = new Date(session.playedAt || session.createdAt).toISOString().split('T')[0];
        return sessionDate === dateStr;
      });
      
      dailyActivity.push({
        date: dateStr,
        sessions: daySessions.length,
        players: daySessions.reduce((sum, session) => sum + (session.players?.length || 0), 0)
      });
    }

    // Top performing teachers
    const teacherPerformance = teachers.map(teacher => {
      const teacherSessions = allSessions.filter(session => session.teacherId === teacher.id);
      const teacherQuizzes = allQuizzes.filter(quiz => quiz.teacherId === teacher.id);
      
      return {
        id: teacher.id,
        name: teacher.name,
        email: teacher.email,
        school: teacher.school,
        totalQuizzes: teacherQuizzes.length,
        totalSessions: teacherSessions.length,
        totalPlayers: teacherSessions.reduce((sum, session) => sum + (session.players?.length || 0), 0),
        avgPlayersPerSession: teacherSessions.length > 0 
          ? teacherSessions.reduce((sum, session) => sum + (session.players?.length || 0), 0) / teacherSessions.length 
          : 0
      };
    }).sort((a, b) => b.totalSessions - a.totalSessions);

    return c.json({
      success: true,
      data: {
        global: {
          totalTeachers,
          totalQuizzes,
          totalSessions,
          totalPlayers,
          recentTeachers,
          recentSessions,
          avgPlayersPerSession: totalSessions > 0 ? totalPlayers / totalSessions : 0
        },
        dailyActivity,
        topTeachers: teacherPerformance.slice(0, 10),
        growth: {
          teachersGrowth: recentTeachers,
          sessionsGrowth: recentSessions,
          playersGrowth: allSessions.filter(session => 
            new Date(session.playedAt || session.createdAt) > thirtyDaysAgo
          ).reduce((sum, session) => sum + (session.players?.length || 0), 0)
        }
      }
    });

  } catch (error) {
    console.error('Error getting global analytics:', error);
    return c.json({ error: 'Failed to get global analytics' }, 500);
  }
});

// Track event
analyticsRoutes.post('/track', async (c) => {
  try {
    const { event, data, userId, sessionId } = await c.req.json();
    
    if (!event) {
      return c.json({ error: 'Event name is required' }, 400);
    }

    const eventId = `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const eventData = {
      id: eventId,
      event,
      data,
      userId,
      sessionId,
      timestamp: new Date().toISOString(),
      userAgent: c.req.header('User-Agent'),
      ip: c.req.header('X-Forwarded-For') || c.req.header('X-Real-IP')
    };

    await kv.set(`analytics:${eventId}`, eventData);

    return c.json({ success: true, eventId });
  } catch (error) {
    console.error('Error tracking event:', error);
    return c.json({ error: 'Failed to track event' }, 500);
  }
});

export default analyticsRoutes;