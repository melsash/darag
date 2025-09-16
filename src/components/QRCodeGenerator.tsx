import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Download, Copy, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

interface QRCodeGeneratorProps {
  gamePin: string;
  gameUrl?: string;
  className?: string;
  size?: number;
  showControls?: boolean;
}

export const QRCodeGenerator: React.FC<QRCodeGeneratorProps> = ({
  gamePin,
  gameUrl,
  className = '',
  size = 200,
  showControls = true
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);

  // Generate the URL for joining the game
  const generateGameUrl = () => {
    if (gameUrl) {
      return gameUrl;
    }
    
    // Use current origin + game join path
    const origin = window.location.origin;
    return `${origin}/join?pin=${gamePin}`;
  };

  // Generate QR code
  const generateQRCode = async () => {
    if (!canvasRef.current) return;

    setIsGenerating(true);
    
    try {
      const url = generateGameUrl();
      
      // Generate QR code options
      const options = {
        width: size,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        },
        errorCorrectionLevel: 'M' as const
      };

      // Generate QR code to canvas
      await QRCode.toCanvas(canvasRef.current, url, options);
      
      // Also generate data URL for download
      const dataUrl = await QRCode.toDataURL(url, options);
      setQrDataUrl(dataUrl);
      
    } catch (error) {
      console.error('Error generating QR code:', error);
      toast.error('Failed to generate QR code');
    } finally {
      setIsGenerating(false);
    }
  };

  // Generate QR code on mount and when gamePin changes
  useEffect(() => {
    if (gamePin) {
      generateQRCode();
    }
  }, [gamePin, gameUrl, size]);

  // Copy game URL to clipboard
  const copyGameUrl = async () => {
    try {
      const url = generateGameUrl();
      await navigator.clipboard.writeText(url);
      toast.success('Game URL copied to clipboard');
    } catch (error) {
      console.error('Failed to copy URL:', error);
      toast.error('Failed to copy URL');
    }
  };

  // Download QR code as image
  const downloadQRCode = () => {
    if (!qrDataUrl) return;

    const link = document.createElement('a');
    link.download = `dara-game-${gamePin}.png`;
    link.href = qrDataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success('QR code downloaded');
  };

  // Regenerate QR code
  const regenerateQRCode = () => {
    generateQRCode();
  };

  if (!gamePin) {
    return (
      <div className={`flex items-center justify-center p-8 ${className}`}>
        <p className="text-muted-foreground">No game PIN provided</p>
      </div>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="text-center">
        <CardTitle className="text-lg">Join Game</CardTitle>
        <p className="text-sm text-muted-foreground">
          Scan QR code or use PIN: <span className="font-mono font-bold text-lg">{gamePin}</span>
        </p>
      </CardHeader>
      <CardContent className="flex flex-col items-center space-y-4">
        {/* QR Code Canvas */}
        <div className="relative">
          <canvas
            ref={canvasRef}
            className="border rounded-lg"
            style={{ width: size, height: size }}
          />
          {isGenerating && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/80 rounded-lg">
              <RefreshCw className="h-6 w-6 animate-spin" />
            </div>
          )}
        </div>

        {/* Game URL */}
        <div className="w-full max-w-sm">
          <p className="text-xs text-muted-foreground mb-2 text-center">Game URL:</p>
          <div className="flex items-center space-x-2">
            <code className="flex-1 text-xs bg-muted px-2 py-1 rounded truncate">
              {generateGameUrl()}
            </code>
            <Button
              size="sm"
              variant="outline"
              onClick={copyGameUrl}
              className="shrink-0"
            >
              <Copy className="h-3 w-3" />
            </Button>
          </div>
        </div>

        {/* Controls */}
        {showControls && (
          <div className="flex space-x-2">
            <Button
              size="sm"
              variant="outline"
              onClick={regenerateQRCode}
              disabled={isGenerating}
            >
              <RefreshCw className={`h-3 w-3 mr-1 ${isGenerating ? 'animate-spin' : ''}`} />
              Regenerate
            </Button>
            <Button
              size="sm"
              onClick={downloadQRCode}
              disabled={!qrDataUrl || isGenerating}
            >
              <Download className="h-3 w-3 mr-1" />
              Download
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Hook for generating QR codes programmatically
export const useQRCode = () => {
  const generateQRCodeDataURL = async (text: string, options?: any) => {
    try {
      const defaultOptions = {
        width: 200,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        },
        errorCorrectionLevel: 'M' as const,
        ...options
      };
      
      return await QRCode.toDataURL(text, defaultOptions);
    } catch (error) {
      console.error('Error generating QR code:', error);
      throw error;
    }
  };

  const generateQRCodeCanvas = async (canvas: HTMLCanvasElement, text: string, options?: any) => {
    try {
      const defaultOptions = {
        width: 200,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        },
        errorCorrectionLevel: 'M' as const,
        ...options
      };
      
      await QRCode.toCanvas(canvas, text, defaultOptions);
    } catch (error) {
      console.error('Error generating QR code:', error);
      throw error;
    }
  };

  return {
    generateQRCodeDataURL,
    generateQRCodeCanvas
  };
};

export default QRCodeGenerator;