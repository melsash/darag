import React from 'react';
import { QRCodeGenerator } from './QRCodeGenerator';

interface QRCodeDisplayProps {
  value: string;
  size?: number;
  className?: string;
  gamePin?: string;
  gameUrl?: string;
  showControls?: boolean;
}

export function QRCodeDisplay({ 
  value, 
  size = 200, 
  className = "", 
  gamePin,
  gameUrl,
  showControls = false 
}: QRCodeDisplayProps) {
  // Extract game PIN from value if not provided
  const pin = gamePin || extractGamePinFromUrl(value);
  
  return (
    <div className={className}>
      <QRCodeGenerator
        gamePin={pin}
        gameUrl={gameUrl || value}
        size={size}
        showControls={showControls}
        className="w-full"
      />
    </div>
  );
}

// Helper function to extract game PIN from URL
function extractGamePinFromUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    const pin = urlObj.searchParams.get('pin');
    return pin || '';
  } catch {
    // If it's not a valid URL, try to extract PIN from the string
    const pinMatch = url.match(/pin[=:]([0-9]+)/i);
    return pinMatch ? pinMatch[1] : '';
  }
}