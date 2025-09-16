import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { getSession, signOut } from '../utils/database';
import { apiClient } from '../utils/api';
import { copyToClipboard, isClipboardSupported } from '../utils/clipboard';

export function AuthDebugPanel() {
  const [sessionInfo, setSessionInfo] = useState<any>(null);
  const [profileInfo, setProfileInfo] = useState<any>(null);
  const [healthCheck, setHealthCheck] = useState<boolean | null>(null);
  const [clipboardTest, setClipboardTest] = useState<any>(null);

  const checkSession = async () => {
    try {
      const { data, error } = await getSession();
      const now = Math.floor(Date.now() / 1000);
      setSessionInfo({
        hasSession: !!data.session,
        hasToken: !!data.session?.access_token,
        expiresAt: data.session?.expires_at,
        isExpired: data.session?.expires_at ? data.session.expires_at <= now : false,
        error: error?.message
      });
    } catch (error) {
      setSessionInfo({ error: error.message });
    }
  };

  const checkProfile = async () => {
    try {
      console.log('Debug: Testing profile request...');
      const profile = await apiClient.getProfile();
      setProfileInfo(profile);
      console.log('Debug: Profile response:', profile);
    } catch (error) {
      console.log('Debug: Profile error:', error);
      setProfileInfo({ error: error.message });
    }
  };

  const checkHealth = async () => {
    try {
      const healthy = await apiClient.healthCheck();
      setHealthCheck(healthy);
    } catch (error) {
      setHealthCheck(false);
    }
  };

  useEffect(() => {
    checkSession();
    checkHealth();
  }, []);

  const now = Date.now() / 1000;

  return (
    <div className="p-6 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Auth Debug Panel</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Session Status */}
          <div>
            <h3 className="text-lg font-medium mb-2">Session Status</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant={sessionInfo?.hasSession ? "default" : "destructive"}>
                  {sessionInfo?.hasSession ? "Session Present" : "No Session"}
                </Badge>
                <Badge variant={sessionInfo?.hasToken ? "default" : "destructive"}>
                  {sessionInfo?.hasToken ? "Token Present" : "No Token"}
                </Badge>
              </div>
              
              {sessionInfo?.expiresAt && (
                <div className="text-sm text-muted-foreground">
                  Token expires: {new Date(sessionInfo.expiresAt * 1000).toLocaleString()}
                  {sessionInfo.isExpired && <span className="text-red-500"> (EXPIRED)</span>}
                </div>
              )}
              
              {sessionInfo?.error && (
                <div className="text-sm text-red-500">
                  Session Error: {sessionInfo.error}
                </div>
              )}
            </div>
            <Button onClick={checkSession} size="sm" className="mt-2">
              Refresh Session Info
            </Button>
          </div>

          {/* Backend Health */}
          <div>
            <h3 className="text-lg font-medium mb-2">Backend Status</h3>
            <div className="flex items-center gap-2">
              <Badge variant={healthCheck ? "default" : "destructive"}>
                {healthCheck ? "Backend Healthy" : "Backend Unavailable"}
              </Badge>
            </div>
            <Button onClick={checkHealth} size="sm" className="mt-2">
              Check Backend Health
            </Button>
          </div>

          {/* Profile Status */}
          <div>
            <h3 className="text-lg font-medium mb-2">Profile Status</h3>
            <div className="space-y-2">
              {profileInfo && (
                <div className="text-sm">
                  <Badge variant={profileInfo.success ? "default" : "destructive"}>
                    {profileInfo.success ? "Profile OK" : "Profile Error"}
                  </Badge>
                  {profileInfo.error && (
                    <div className="text-red-500 mt-1">
                      Error: {profileInfo.error}
                    </div>
                  )}
                  {profileInfo.user && (
                    <div className="text-muted-foreground mt-1">
                      User: {profileInfo.user.name} ({profileInfo.user.email})
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex gap-2 mt-2">
              <Button onClick={checkProfile} size="sm">
                Test Profile Request
              </Button>
              <Button 
                onClick={() => {
                  console.log('Debug: Current API token:', apiClient.token ? 'Present' : 'None');
                  console.log('Debug: Clearing API token');
                  apiClient.clearToken();
                }} 
                size="sm" 
                variant="outline"
              >
                Clear Token
              </Button>
            </div>
          </div>
          
          {/* Additional Debug Info */}
          <div>
            <h3 className="text-lg font-medium mb-2">Debug Actions</h3>
            <div className="flex flex-wrap gap-2">
              <Button 
                onClick={() => {
                  console.log('=== DEBUG INFO ===');
                  console.log('Session info:', sessionInfo);
                  console.log('Profile info:', profileInfo);
                  console.log('Backend healthy:', healthCheck);
                  console.log('==================');
                }} 
                size="sm" 
                variant="outline"
              >
                Log Debug Info
              </Button>
              <Button 
                onClick={async () => {
                  try {
                    const response = await apiClient.request('/auth/admin/fix-unconfirmed-emails', {
                      method: 'POST'
                    });
                    console.log('Fix emails response:', response);
                    alert(`Fixed unconfirmed emails:\n${JSON.stringify(response, null, 2)}`);
                  } catch (error) {
                    console.error('Fix emails error:', error);
                    alert(`Error: ${error.message}`);
                  }
                }} 
                size="sm" 
                variant="default"
                className="bg-orange-600 hover:bg-orange-700"
              >
                Fix Unconfirmed Emails
              </Button>
              <Button 
                onClick={async () => {
                  try {
                    await signOut();
                    window.location.reload();
                  } catch (error) {
                    console.error('Force logout error:', error);
                  }
                }} 
                size="sm" 
                variant="destructive"
              >
                Force Logout
              </Button>
            </div>
          </div>
          
          {/* Clipboard Test */}
          <div>
            <h3 className="text-lg font-medium mb-2">Clipboard Test</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant={isClipboardSupported() ? "default" : "destructive"}>
                  {isClipboardSupported() ? "Clipboard Supported" : "Clipboard Not Supported"}
                </Badge>
              </div>
              <div className="text-sm text-muted-foreground">
                Test copying functionality with different methods
              </div>
            </div>
            <Button 
              onClick={async () => {
                const testText = "123456";
                const result = await copyToClipboard(testText, false);
                alert(`Copy test result:\nSuccess: ${result.success}\nMethod: ${result.method}\nError: ${result.error || 'None'}`);
              }}
              size="sm" 
              className="mt-2"
            >
              Test Copy Function
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}