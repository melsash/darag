import { useState } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { apiClient } from "../utils/api";
import { getSession } from "../utils/database";

export function QuizSaveDebug() {
  const [debugInfo, setDebugInfo] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const testQuizSave = async () => {
    setIsLoading(true);
    setDebugInfo('');
    
    const testQuiz = {
      title: 'Test Quiz ' + Date.now(),
      description: 'Test description',
      questions: [
        {
          id: '1',
          text: 'Test question?',
          answers: ['Answer A', 'Answer B', 'Answer C', 'Answer D'],
          correctIndex: 0,
          timeLimit: 30,
          explanation: 'Test explanation'
        }
      ],
      difficulty: 'Medium',
      tags: ['test'],
      questionsCount: 1,
      estimatedTime: 1
    };

    let log = 'Quiz Save Debug Test\n';
    log += '===================\n\n';

    try {
      // Check session
      log += '1. Checking session...\n';
      const { data: sessionData, error: sessionError } = await getSession();
      
      if (sessionError || !sessionData.session) {
        log += `❌ Session error: ${sessionError?.message || 'No session'}\n`;
        setDebugInfo(log);
        return;
      }
      
      log += `✅ Session found: User ID = ${sessionData.session.user?.id}\n`;
      log += `✅ Token expires at: ${new Date((sessionData.session.expires_at || 0) * 1000).toISOString()}\n\n`;

      // Check API token
      log += '2. Testing API token...\n';
      apiClient.setToken(sessionData.session.access_token);
      
      try {
        const profileResponse = await apiClient.getProfile();
        log += `✅ Profile API works: ${profileResponse.success ? 'Success' : 'Failed'}\n`;
        if (profileResponse.success) {
          log += `   User: ${profileResponse.user?.name} (${profileResponse.user?.email})\n`;
        } else {
          log += `   Error: ${profileResponse.error}\n`;
        }
      } catch (profileError) {
        log += `❌ Profile API error: ${profileError}\n`;
      }
      log += '\n';

      // Test quiz save
      log += '3. Testing quiz save...\n';
      log += `Quiz data: ${JSON.stringify(testQuiz, null, 2)}\n\n`;
      
      try {
        const saveResponse = await apiClient.saveQuiz(testQuiz);
        log += `Save response: ${JSON.stringify(saveResponse, null, 2)}\n\n`;
        
        if (saveResponse.success) {
          log += '✅ Quiz saved successfully!\n';
          
          // Test loading quizzes
          log += '4. Testing quiz loading...\n';
          const loadResponse = await apiClient.getQuizzes();
          log += `Load response: ${JSON.stringify(loadResponse, null, 2)}\n\n`;
          
          if (loadResponse.success) {
            log += `✅ Found ${loadResponse.data?.quizzes?.length || 0} quizzes\n`;
          } else {
            log += `❌ Load failed: ${loadResponse.error}\n`;
          }
        } else {
          log += `❌ Quiz save failed: ${saveResponse.error}\n`;
        }
      } catch (saveError) {
        log += `❌ Quiz save error: ${saveError}\n`;
      }

    } catch (error) {
      log += `❌ Test failed: ${error}\n`;
    } finally {
      setDebugInfo(log);
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>🔧 Quiz Save Debug Tool</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button onClick={testQuizSave} disabled={isLoading}>
          {isLoading ? 'Testing...' : 'Test Quiz Save'}
        </Button>
        
        {debugInfo && (
          <div className="bg-gray-100 p-4 rounded-lg">
            <pre className="text-sm whitespace-pre-wrap font-mono">
              {debugInfo}
            </pre>
          </div>
        )}
      </CardContent>
    </Card>
  );
}