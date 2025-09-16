import { Hono } from 'npm:hono';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { wsManager, handleWebSocketMessage } from './websocket-server.tsx';

const websocketRoutes = new Hono();

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

// WebSocket upgrade endpoint
websocketRoutes.get('/ws', async (c) => {
  const upgrade = c.req.header('upgrade');
  
  if (upgrade !== 'websocket') {
    return c.json({ error: 'Expected WebSocket upgrade' }, 400);
  }

  const { socket, response } = Deno.upgradeWebSocket(c.req.raw);
  const connectionId = `conn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  socket.onopen = () => {
    console.log(`WebSocket connection opened: ${connectionId}`);
    wsManager.addConnection(connectionId, socket);
    
    // Send welcome message
    socket.send(JSON.stringify({
      type: 'connected',
      connectionId,
      timestamp: new Date().toISOString()
    }));
  };

  socket.onmessage = async (event) => {
    try {
      const message = JSON.parse(event.data);
      
      // Extract game info from message if available
      const gameId = message.gameId;
      const playerId = message.playerId;
      const isHost = message.isHost || false;
      
      await handleWebSocketMessage(connectionId, message, gameId, playerId, isHost);
    } catch (error) {
      console.error('Error processing WebSocket message:', error);
      socket.send(JSON.stringify({
        type: 'error',
        message: 'Invalid message format'
      }));
    }
  };

  socket.onclose = () => {
    console.log(`WebSocket connection closed: ${connectionId}`);
    wsManager.removeConnection(connectionId);
  };

  socket.onerror = (error) => {
    console.error(`WebSocket error for connection ${connectionId}:`, error);
    wsManager.removeConnection(connectionId);
  };

  return response;
};

// WebSocket connection info endpoint
websocketRoutes.get('/ws/info', async (c) => {
  const gameId = c.req.query('gameId');
  
  if (gameId) {
    const gameConnections = wsManager.getGameConnections(gameId);
    return c.json({
      success: true,
      data: {
        gameId,
        connectionCount: gameConnections.length,
        connections: gameConnections.map(conn => ({
          id: conn.id,
          playerId: conn.playerId,
          isHost: conn.isHost,
          connectedAt: new Date(conn.lastPing).toISOString()
        }))
      }
    });
  } else {
    return c.json({
      success: true,
      data: {
        totalConnections: wsManager.getConnectionCount(),
        activeGames: wsManager['gameConnections'].size
      }
    });
  }
});

// Send message to specific game
websocketRoutes.post('/ws/broadcast/:gameId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const gameId = c.req.param('gameId');
    const message = await c.req.json();

    // Broadcast message to all connections in the game
    wsManager.broadcastToGame(gameId, {
      type: 'admin_message',
      data: message,
      timestamp: new Date().toISOString()
    });

    return c.json({ success: true, message: 'Broadcast sent' });
  } catch (error) {
    console.error('Error broadcasting message:', error);
    return c.json({ error: 'Failed to broadcast message' }, 500);
  }
});

// Send message to specific connection
websocketRoutes.post('/ws/send/:connectionId', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const connectionId = c.req.param('connectionId');
    const message = await c.req.json();

    const success = wsManager.sendToConnection(connectionId, {
      type: 'admin_message',
      data: message,
      timestamp: new Date().toISOString()
    });

    if (success) {
      return c.json({ success: true, message: 'Message sent' });
    } else {
      return c.json({ error: 'Connection not found or closed' }, 404);
    }
  } catch (error) {
    console.error('Error sending message:', error);
    return c.json({ error: 'Failed to send message' }, 500);
  }
});

// Get WebSocket statistics
websocketRoutes.get('/ws/stats', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1];
    
    if (!accessToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    
    if (!user?.id || authError) {
      return c.json({ error: 'Invalid token' }, 401);
    }

    const stats = {
      totalConnections: wsManager.getConnectionCount(),
      activeGames: wsManager['gameConnections'].size,
      gameStats: Array.from(wsManager['gameConnections'].entries()).map(([gameId, connections]) => ({
        gameId,
        connectionCount: connections.size
      }))
    };

    return c.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error getting WebSocket stats:', error);
    return c.json({ error: 'Failed to get stats' }, 500);
  }
});

export default websocketRoutes;