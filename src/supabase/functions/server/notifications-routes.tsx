import { Hono } from 'npm:hono';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import * as kv from './kv_store.tsx';

const notificationsRoutes = new Hono();

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

// Send notification to user
notificationsRoutes.post('/send', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const { 
      type, 
      title, 
      message, 
      data, 
      recipientId, 
      gameId,
      priority = 'normal' 
    } = await c.req.json();

    if (!type || !title || !message) {
      return c.json({ error: 'Missing required fields' }, 400);
    }

    const notificationId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const notification = {
      id: notificationId,
      type,
      title,
      message,
      data: data || {},
      senderId: user.id,
      recipientId: recipientId || user.id,
      gameId,
      priority,
      read: false,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days
    };

    // Store notification
    await kv.set(`notification:${notificationId}`, notification);

    // Add to user's notification list
    const userNotifications = await kv.get(`user_notifications:${recipientId || user.id}`) || [];
    userNotifications.unshift(notificationId);
    
    // Keep only last 100 notifications per user
    if (userNotifications.length > 100) {
      userNotifications.splice(100);
    }
    
    await kv.set(`user_notifications:${recipientId || user.id}`, userNotifications);

    return c.json({ success: true, notificationId });

  } catch (error) {
    console.error('Error sending notification:', error);
    return c.json({ error: 'Failed to send notification' }, 500);
  }
});

// Get user notifications
notificationsRoutes.get('/user/:userId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const userId = c.req.param('userId');
    const limit = parseInt(c.req.query('limit') || '20');
    const offset = parseInt(c.req.query('offset') || '0');
    const unreadOnly = c.req.query('unreadOnly') === 'true';

    // Verify user can access these notifications
    if (user.id !== userId) {
      return c.json({ error: 'Access denied' }, 403);
    }

    // Get user's notification IDs
    const userNotifications = await kv.get(`user_notifications:${userId}`) || [];
    
    // Get notification details
    const notifications = [];
    for (const notificationId of userNotifications.slice(offset, offset + limit)) {
      const notification = await kv.get(`notification:${notificationId}`);
      if (notification) {
        // Filter by read status if requested
        if (!unreadOnly || !notification.read) {
          notifications.push(notification);
        }
      }
    }

    // Count unread notifications
    const unreadCount = notifications.filter(n => !n.read).length;

    return c.json({
      success: true,
      data: {
        notifications,
        unreadCount,
        total: userNotifications.length,
        hasMore: offset + limit < userNotifications.length
      }
    });

  } catch (error) {
    console.error('Error getting notifications:', error);
    return c.json({ error: 'Failed to get notifications' }, 500);
  }
});

// Mark notification as read
notificationsRoutes.put('/:notificationId/read', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const notificationId = c.req.param('notificationId');
    const notification = await kv.get(`notification:${notificationId}`);
    
    if (!notification) {
      return c.json({ error: 'Notification not found' }, 404);
    }

    // Verify user can modify this notification
    if (notification.recipientId !== user.id) {
      return c.json({ error: 'Access denied' }, 403);
    }

    // Mark as read
    notification.read = true;
    notification.readAt = new Date().toISOString();
    
    await kv.set(`notification:${notificationId}`, notification);

    return c.json({ success: true });

  } catch (error) {
    console.error('Error marking notification as read:', error);
    return c.json({ error: 'Failed to mark notification as read' }, 500);
  }
});

// Mark all notifications as read
notificationsRoutes.put('/user/:userId/read-all', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const userId = c.req.param('userId');
    
    // Verify user can modify these notifications
    if (user.id !== userId) {
      return c.json({ error: 'Access denied' }, 403);
    }

    // Get user's notification IDs
    const userNotifications = await kv.get(`user_notifications:${userId}`) || [];
    
    // Mark all as read
    let updatedCount = 0;
    for (const notificationId of userNotifications) {
      const notification = await kv.get(`notification:${notificationId}`);
      if (notification && !notification.read) {
        notification.read = true;
        notification.readAt = new Date().toISOString();
        await kv.set(`notification:${notificationId}`, notification);
        updatedCount++;
      }
    }

    return c.json({ success: true, updatedCount });

  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    return c.json({ error: 'Failed to mark all notifications as read' }, 500);
  }
});

// Delete notification
notificationsRoutes.delete('/:notificationId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const notificationId = c.req.param('notificationId');
    const notification = await kv.get(`notification:${notificationId}`);
    
    if (!notification) {
      return c.json({ error: 'Notification not found' }, 404);
    }

    // Verify user can delete this notification
    if (notification.recipientId !== user.id) {
      return c.json({ error: 'Access denied' }, 403);
    }

    // Delete notification
    await kv.del(`notification:${notificationId}`);

    // Remove from user's notification list
    const userNotifications = await kv.get(`user_notifications:${user.id}`) || [];
    const updatedNotifications = userNotifications.filter(id => id !== notificationId);
    await kv.set(`user_notifications:${user.id}`, updatedNotifications);

    return c.json({ success: true });

  } catch (error) {
    console.error('Error deleting notification:', error);
    return c.json({ error: 'Failed to delete notification' }, 500);
  }
});

// Get notification settings
notificationsRoutes.get('/settings/:userId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const userId = c.req.param('userId');
    
    // Verify user can access these settings
    if (user.id !== userId) {
      return c.json({ error: 'Access denied' }, 403);
    }

    // Get user's notification settings
    const settings = await kv.get(`notification_settings:${userId}`) || {
      email: true,
      push: true,
      gameUpdates: true,
      quizUpdates: true,
      systemUpdates: true,
      marketing: false
    };

    return c.json({ success: true, data: settings });

  } catch (error) {
    console.error('Error getting notification settings:', error);
    return c.json({ error: 'Failed to get notification settings' }, 500);
  }
});

// Update notification settings
notificationsRoutes.put('/settings/:userId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const userId = c.req.param('userId');
    const settings = await c.req.json();
    
    // Verify user can modify these settings
    if (user.id !== userId) {
      return c.json({ error: 'Access denied' }, 403);
    }

    // Validate settings
    const validSettings = {
      email: typeof settings.email === 'boolean' ? settings.email : true,
      push: typeof settings.push === 'boolean' ? settings.push : true,
      gameUpdates: typeof settings.gameUpdates === 'boolean' ? settings.gameUpdates : true,
      quizUpdates: typeof settings.quizUpdates === 'boolean' ? settings.quizUpdates : true,
      systemUpdates: typeof settings.systemUpdates === 'boolean' ? settings.systemUpdates : true,
      marketing: typeof settings.marketing === 'boolean' ? settings.marketing : false
    };

    // Save settings
    await kv.set(`notification_settings:${userId}`, validSettings);

    return c.json({ success: true, data: validSettings });

  } catch (error) {
    console.error('Error updating notification settings:', error);
    return c.json({ error: 'Failed to update notification settings' }, 500);
  }
});

// Send game notifications (internal use)
export const sendGameNotification = async (
  gameId: string, 
  type: string, 
  title: string, 
  message: string, 
  data: any = {}
) => {
  try {
    // Get game session to find players
    const gameSession = await kv.get(gameId);
    if (!gameSession) return;

    // Send notification to all players
    for (const player of gameSession.players || []) {
      const notificationId = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const notification = {
        id: notificationId,
        type,
        title,
        message,
        data: { ...data, gameId },
        senderId: gameSession.hostId,
        recipientId: player.id,
        gameId,
        priority: 'normal',
        read: false,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      };

      await kv.set(`notification:${notificationId}`, notification);

      // Add to player's notification list
      const playerNotifications = await kv.get(`user_notifications:${player.id}`) || [];
      playerNotifications.unshift(notificationId);
      
      if (playerNotifications.length > 100) {
        playerNotifications.splice(100);
      }
      
      await kv.set(`user_notifications:${player.id}`, playerNotifications);
    }
  } catch (error) {
    console.error('Error sending game notification:', error);
  }
};

export default notificationsRoutes;