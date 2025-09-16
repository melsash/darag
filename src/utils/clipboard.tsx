/**
 * Utility functions for safe clipboard operations with fallbacks
 */

export interface CopyResult {
  success: boolean;
  method: 'clipboard' | 'fallback' | 'alert';
  error?: string;
}

/**
 * Safely copies text to clipboard with multiple fallback methods
 * @param text - The text to copy
 * @param showAlert - Whether to show alert as final fallback (default: true)
 * @returns Promise<CopyResult> - Result of the copy operation
 */
export const copyToClipboard = async (text: string, showAlert: boolean = true): Promise<CopyResult> => {
  try {
    // Method 1: Modern Clipboard API (requires HTTPS or localhost)
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return { success: true, method: 'clipboard' };
    }
    
    // Method 2: Fallback using document.execCommand (deprecated but widely supported)
    const fallbackResult = fallbackCopyTextToClipboard(text);
    if (fallbackResult.success) {
      return fallbackResult;
    }
    
    // Method 3: Final fallback - show alert for manual copying
    if (showAlert) {
      showCopyAlert(text);
      return { success: true, method: 'alert' };
    }
    
    return { 
      success: false, 
      method: 'alert',
      error: 'All copy methods failed and alert was disabled' 
    };
    
  } catch (error) {
    console.error('Clipboard API failed:', error);
    
    // Try fallback method
    const fallbackResult = fallbackCopyTextToClipboard(text);
    if (fallbackResult.success) {
      return fallbackResult;
    }
    
    // Final fallback
    if (showAlert) {
      showCopyAlert(text);
      return { success: true, method: 'alert' };
    }
    
    return { 
      success: false, 
      method: 'alert',
      error: `Copy failed: ${error.message}` 
    };
  }
};

/**
 * Fallback copy method using document.execCommand
 * @param text - The text to copy
 * @returns CopyResult
 */
const fallbackCopyTextToClipboard = (text: string): CopyResult => {
  try {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    
    // Avoid scrolling to bottom
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.position = "fixed";
    textArea.style.opacity = "0";
    textArea.style.pointerEvents = "none";
    textArea.style.width = "1px";
    textArea.style.height = "1px";
    
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    
    if (successful) {
      return { success: true, method: 'fallback' };
    } else {
      return { 
        success: false, 
        method: 'fallback',
        error: 'document.execCommand returned false' 
      };
    }
  } catch (fallbackError) {
    return { 
      success: false, 
      method: 'fallback',
      error: `Fallback method failed: ${fallbackError.message}` 
    };
  }
};

/**
 * Shows an alert with the text for manual copying
 * @param text - The text to display for manual copying
 */
const showCopyAlert = (text: string): void => {
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const shortcut = isMac ? 'Cmd+C' : 'Ctrl+C';
  
  const message = `📋 Копирование PIN кода\n\n${text}\n\n💡 Выделите PIN код выше и нажмите ${shortcut} для копирования в буфер обмена.`;
  alert(message);
};

/**
 * Checks if clipboard operations are supported
 * @returns boolean
 */
export const isClipboardSupported = (): boolean => {
  return !!(navigator.clipboard && window.isSecureContext) || document.queryCommandSupported('copy');
};

// Import React for the hook
import { useState } from 'react';

/**
 * Hook for copying with state management
 */
export const useCopyToClipboard = () => {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const copy = async (text: string, showAlert: boolean = true) => {
    setLoading(true);
    setError(null);
    
    const result = await copyToClipboard(text, showAlert);
    
    if (result.success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      setError(result.error || 'Failed to copy');
    }
    
    setLoading(false);
    return result;
  };

  return { copy, copied, error, loading, isSupported: isClipboardSupported() };
};