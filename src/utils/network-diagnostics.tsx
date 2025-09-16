/**
 * Network Diagnostics Utility
 * Helps diagnose connectivity issues between frontend and backend
 */

import { apiClient } from './api';
import { projectId } from './supabase/info';

export interface NetworkDiagnostics {
  timestamp: Date;
  internetConnectivity: boolean;
  supabaseReachable: boolean;
  backendHealthy: boolean;
  averageLatency?: number;
  errors: string[];
}

export class NetworkDiagnosticsTool {
  async runDiagnostics(): Promise<NetworkDiagnostics> {
    const diagnostics: NetworkDiagnostics = {
      timestamp: new Date(),
      internetConnectivity: false,
      supabaseReachable: false,
      backendHealthy: false,
      errors: []
    };

    console.log('🔍 Running network diagnostics...');

    // Test 1: Basic internet connectivity
    try {
      const start = Date.now();
      const response = await fetch('https://httpbin.org/status/200', {
        method: 'GET',
        mode: 'no-cors',
        cache: 'no-cache'
      });
      const latency = Date.now() - start;
      diagnostics.internetConnectivity = true;
      diagnostics.averageLatency = latency;
      console.log('✅ Internet connectivity: OK');
    } catch (error) {
      diagnostics.errors.push('No internet connectivity');
      console.log('❌ Internet connectivity: Failed');
    }

    // Test 2: Supabase reachability
    try {
      const supabaseUrl = `https://${projectId}.supabase.co`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch(supabaseUrl, {
        method: 'HEAD',
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (response.status < 500) { // Any response other than server error is good
        diagnostics.supabaseReachable = true;
        console.log('✅ Supabase reachable: OK');
      } else {
        diagnostics.errors.push(`Supabase server error: ${response.status}`);
        console.log('⚠️ Supabase reachable: Server error');
      }
    } catch (error) {
      diagnostics.errors.push('Cannot reach Supabase');
      console.log('❌ Supabase reachable: Failed');
    }

    // Test 3: Backend health check
    try {
      const isHealthy = await apiClient.healthCheck();
      diagnostics.backendHealthy = isHealthy;
      if (isHealthy) {
        console.log('✅ Backend health: OK');
      } else {
        diagnostics.errors.push('Backend health check failed');
        console.log('❌ Backend health: Failed');
      }
    } catch (error) {
      diagnostics.errors.push(`Backend error: ${error instanceof Error ? error.message : String(error)}`);
      console.log('❌ Backend health: Error');
    }

    console.log('🔍 Diagnostics complete:', {
      internet: diagnostics.internetConnectivity,
      supabase: diagnostics.supabaseReachable,
      backend: diagnostics.backendHealthy,
      errors: diagnostics.errors.length
    });

    return diagnostics;
  }

  /**
   * Quick connectivity check
   */
  async quickCheck(): Promise<boolean> {
    try {
      const isHealthy = await apiClient.healthCheck();
      return isHealthy;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get user-friendly error message based on diagnostics
   */
  getErrorMessage(diagnostics: NetworkDiagnostics): string {
    if (!diagnostics.internetConnectivity) {
      return 'Нет подключения к интернету. Проверьте ваше интернет-соединение.';
    }

    if (!diagnostics.supabaseReachable) {
      return 'Не удается подключиться к серверу. Попробуйте позже или обратитесь к администратору.';
    }

    if (!diagnostics.backendHealthy) {
      return 'Сервер временно недоступен. Попробуйте обновить страницу или подождите несколько минут.';
    }

    return 'Неизвестная ошибка подключения. Попробуйте обновить страницу.';
  }

  /**
   * Auto-retry with exponential backoff
   */
  async retryWithBackoff<T>(
    operation: () => Promise<T>, 
    maxRetries: number = 3, 
    initialDelay: number = 1000
  ): Promise<T> {
    let lastError: Error | undefined;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        if (attempt === maxRetries) {
          break; // Don't wait after the last attempt
        }

        const delay = initialDelay * Math.pow(2, attempt);
        console.log(`Retry attempt ${attempt + 1}/${maxRetries + 1} failed, waiting ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    throw lastError || new Error('Max retries exceeded');
  }
}

export const networkDiagnostics = new NetworkDiagnosticsTool();