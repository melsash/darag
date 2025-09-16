import React, { useState } from 'react';
import { QRCodeGenerator } from './QRCodeGenerator';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

export const QRCodeTest: React.FC = () => {
  const [gamePin, setGamePin] = useState('123456');
  const [gameUrl, setGameUrl] = useState('');

  const generateTestPin = () => {
    const newPin = Math.floor(100000 + Math.random() * 900000).toString();
    setGamePin(newPin);
  };

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>QR Code Generator Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Game PIN:</label>
              <div className="flex space-x-2">
                <Input
                  value={gamePin}
                  onChange={(e) => setGamePin(e.target.value)}
                  placeholder="Enter game PIN"
                />
                <Button onClick={generateTestPin} variant="outline">
                  Generate
                </Button>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Custom URL (optional):</label>
              <Input
                value={gameUrl}
                onChange={(e) => setGameUrl(e.target.value)}
                placeholder="Custom game URL"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <QRCodeGenerator
          gamePin={gamePin}
          gameUrl={gameUrl || undefined}
          size={200}
          showControls={true}
        />
        
        <QRCodeGenerator
          gamePin={gamePin}
          gameUrl={gameUrl || undefined}
          size={300}
          showControls={true}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Test URLs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div>
              <strong>Default URL:</strong>
              <code className="block mt-1 p-2 bg-muted rounded text-sm">
                {window.location.origin}/join?pin={gamePin}
              </code>
            </div>
            {gameUrl && (
              <div>
                <strong>Custom URL:</strong>
                <code className="block mt-1 p-2 bg-muted rounded text-sm">
                  {gameUrl}
                </code>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default QRCodeTest;