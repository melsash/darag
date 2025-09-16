import { apiClient } from './api';

interface SyncState {
  isConnected: boolean;
  isReconnecting: boolean;
  lastSyncTime: Date | null;
  syncErrors: number;
  consecutiveErrors: number;
  maxRetries: number;
}

interface GameSyncData {
  status: string;
  currentPhase: string;
  currentQuestion: number;
  questionTimeRemaining: number;
  players: any[];
}

type SyncCallback = (data: GameSyncData) => void;
type StatusCallback = (status: SyncState) => void;

class SyncManager {
  private gameId: string | null = null;
  private pollInterval: NodeJS.Timeout | null = null;
  private callbacks: Set<SyncCallback> = new Set();
  private statusCallbacks: Set<StatusCallback> = new Set();
  private state: SyncState = {
    isConnected: true,
    isReconnecting: false,
    lastSyncTime: null,
    syncErrors: 0,
    consecutiveErrors: 0,
    maxRetries: 5
  };
  
  // Adaptive polling intervals
  private normalInterval = 800; // 800ms for smooth experience
  private fastInterval = 500;   // 500ms during critical moments
  private slowInterval = 2000;  // 2s when connection is poor
  private currentInterval = this.normalInterval;

  start(gameId: string) {
    console.log('🔄 SyncManager: Starting sync for game:', gameId);
    this.gameId = gameId;
    this.resetState();
    this.startPolling();
  }

  stop() {
    console.log('🛑 SyncManager: Stopping sync');
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    this.gameId = null;
    this.callbacks.clear();
    this.statusCallbacks.clear();
  }

  subscribe(callback: SyncCallback): () => void {
    this.callbacks.add(callback);
    return () => this.callbacks.delete(callback);
  }

  subscribeToStatus(callback: StatusCallback): () => void {
    this.statusCallbacks.add(callback);
    // Immediately call with current state
    callback(this.state);
    return () => this.statusCallbacks.delete(callback);
  }

  private resetState() {
    this.state = {
      isConnected: true,
      isReconnecting: false,
      lastSyncTime: null,
      syncErrors: 0,
      consecutiveErrors: 0,
      maxRetries: 5
    };
    this.currentInterval = this.normalInterval;
    this.notifyStatusCallbacks();
  }

  private startPolling() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
    }

    this.pollInterval = setInterval(() => {
      this.pollGameState();
    }, this.currentInterval);

    // Immediate first poll
    this.pollGameState();
  }

  private async pollGameState() {
    if (!this.gameId) return;

    try {
      console.log(`🔍 SyncManager: Polling game state (interval: ${this.currentInterval}ms)`);
      
      const response = await apiClient.getGameSession(this.gameId);
      
      if (response.success && response.data) {
        this.handleSuccessfulSync(response.data);
      } else {
        this.handleSyncError(new Error(response.error || 'Unknown API error'));
      }
    } catch (error) {
      this.handleSyncError(error);
    }
  }

  private handleSuccessfulSync(data: GameSyncData) {
    const wasDisconnected = !this.state.isConnected;
    
    // Update state
    this.state.isConnected = true;
    this.state.isReconnecting = false;
    this.state.lastSyncTime = new Date();
    this.state.consecutiveErrors = 0;
    
    // Reduce sync errors gradually on successful syncs
    if (this.state.syncErrors > 0) {
      this.state.syncErrors = Math.max(0, this.state.syncErrors - 1);
    }

    // Adjust polling interval based on connection stability
    if (this.state.syncErrors === 0) {
      this.currentInterval = this.normalInterval;
    }

    // Log reconnection
    if (wasDisconnected) {
      console.log('✅ SyncManager: Reconnected successfully');
    }

    // Restart polling with new interval if changed
    if (this.currentInterval !== this.normalInterval && this.state.syncErrors === 0) {
      this.restartPolling();
    }

    // Notify callbacks
    this.notifyStatusCallbacks();
    this.notifyDataCallbacks(data);
  }

  private handleSyncError(error: any) {
    console.warn('❌ SyncManager: Sync error:', error);

    this.state.consecutiveErrors++;
    this.state.syncErrors++;
    
    // Determine connection status based on error type
    const errorMsg = error instanceof Error ? error.message : String(error);
    const isNetworkError = errorMsg.includes('Failed to fetch') || 
                          errorMsg.includes('NetworkError') || 
                          errorMsg.includes('TypeError');

    if (isNetworkError) {
      this.state.isConnected = false;
    }

    // Start aggressive reconnection after multiple failures
    if (this.state.consecutiveErrors >= 3 && !this.state.isReconnecting) {
      this.startReconnection();
    }

    // Adjust polling interval based on error frequency
    if (this.state.syncErrors > 3) {
      this.currentInterval = this.slowInterval;
      this.restartPolling();
    } else if (this.state.syncErrors > 1) {
      this.currentInterval = this.fastInterval;
      this.restartPolling();
    }

    this.notifyStatusCallbacks();
  }

  private startReconnection() {
    if (this.state.isReconnecting) return;

    console.log('🔄 SyncManager: Starting aggressive reconnection');
    this.state.isReconnecting = true;
    this.notifyStatusCallbacks();

    // Use faster polling during reconnection
    this.currentInterval = this.fastInterval;
    this.restartPolling();

    // Set timeout to stop aggressive reconnection
    setTimeout(() => {
      if (this.state.isReconnecting) {
        console.log('⏰ SyncManager: Stopping aggressive reconnection');
        this.state.isReconnecting = false;
        
        if (!this.state.isConnected) {
          this.currentInterval = this.slowInterval;
          this.restartPolling();
        }
        
        this.notifyStatusCallbacks();
      }
    }, 10000); // 10 seconds of aggressive reconnection
  }

  private restartPolling() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
    }
    this.startPolling();
  }

  private notifyStatusCallbacks() {
    this.statusCallbacks.forEach(callback => {
      try {
        callback({ ...this.state });
      } catch (error) {
        console.error('Error in status callback:', error);
      }
    });
  }

  private notifyDataCallbacks(data: GameSyncData) {
    this.callbacks.forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error('Error in sync callback:', error);
      }
    });
  }

  // Manual retry method
  retryConnection = () => {
    console.log('🔄 SyncManager: Manual retry requested');
    this.state.consecutiveErrors = 0;
    this.state.isReconnecting = true;
    this.currentInterval = this.fastInterval;
    this.restartPolling();
    this.notifyStatusCallbacks();
  }

  // Method to set fast polling during critical moments
  setFastMode(enabled: boolean) {
    const newInterval = enabled ? this.fastInterval : this.normalInterval;
    
    if (newInterval !== this.currentInterval && this.state.isConnected) {
      console.log(`🚀 SyncManager: ${enabled ? 'Enabling' : 'Disabling'} fast mode`);
      this.currentInterval = newInterval;
      this.restartPolling();
    }
  }

  // Get current sync status
  getStatus(): SyncState {
    return { ...this.state };
  }
}

// Export singleton instance
export const syncManager = new SyncManager();