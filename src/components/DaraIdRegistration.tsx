import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Alert, AlertDescription } from "./ui/alert";
import { Loader2, User, Phone, Calendar, GraduationCap, Lock, ArrowRight, ArrowLeft } from "lucide-react";
import { StudentRegistrationData, ThinkingStyleAnswers } from "../types/dara-id";
import { validatePhoneNumber, formatPhoneNumber, THINKING_STYLE_QUESTIONS, calculateThinkingStyle } from "../utils/thinking-style-quiz";
import daraLogo from 'figma:asset/5f00620e2f0ffa04b4a55d8781300be6e77faedb.png';

interface DaraIdRegistrationProps {
  onRegistrationComplete: (daraId: string, passcode: string, registrationData?: any) => void;
  onBack?: () => void;
}

type RegistrationStep = 'personal-data' | 'thinking-quiz' | 'complete';

export function DaraIdRegistration({ onRegistrationComplete, onBack }: DaraIdRegistrationProps) {
  const [currentStep, setCurrentStep] = useState<RegistrationStep>('personal-data');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // Personal data form
  const [personalData, setPersonalData] = useState<StudentRegistrationData>({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: 'male',
    school: '',
    phoneNumber: '',
    passcode: ''
  });

  // Thinking style quiz answers
  const [quizAnswers, setQuizAnswers] = useState<ThinkingStyleAnswers>({});
  const [thinkingStyle, setThinkingStyle] = useState<any>(null);

  // Form validation
  const [validationErrors, setValidationErrors] = useState<Partial<StudentRegistrationData>>({});

  const validatePersonalData = (): boolean => {
    const errors: Partial<StudentRegistrationData> = {};

    if (!personalData.firstName.trim()) {
      errors.firstName = 'Имя обязательно';
    }

    if (!personalData.lastName.trim()) {
      errors.lastName = 'Фамилия обязательна';
    }

    if (!personalData.dateOfBirth) {
      errors.dateOfBirth = 'Дата рождения обязательна';
    } else {
      const birthDate = new Date(personalData.dateOfBirth);
      const today = new Date();
      const age = today.getFullYear() - birthDate.getFullYear();
      
      if (age < 6 || age > 100) {
        errors.dateOfBirth = 'Возраст должен быть от 6 до 100 лет';
      }
    }

    if (!personalData.school.trim()) {
      errors.school = 'Школа обязательна';
    }

    if (!personalData.phoneNumber.trim()) {
      errors.phoneNumber = 'Номер телефона обязателен';
    } else if (!validatePhoneNumber(personalData.phoneNumber)) {
      errors.phoneNumber = 'Введите корректный номер телефона';
    }

    if (!personalData.passcode.trim()) {
      errors.passcode = 'Пароль обязателен';
    } else if (personalData.passcode.length < 4) {
      errors.passcode = 'Пароль должен содержать минимум 4 символа';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePersonalDataSubmit = () => {
    if (validatePersonalData()) {
      setCurrentStep('thinking-quiz');
      setError("");
    }
  };

  const handleQuizAnswer = (questionId: number, answer: string | boolean) => {
    setQuizAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const isQuizComplete = () => {
    return Object.keys(quizAnswers).length === 13;
  };

  const handleQuizSubmit = async () => {
    if (!isQuizComplete()) {
      setError("Пожалуйста, ответьте на все вопросы");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      // Convert quizAnswers object to array
      const answersArray = Array.from({ length: 13 }, (_, index) => {
        const answer = quizAnswers[index + 1];
        if (typeof answer === 'boolean') {
          return answer ? 0 : 1; // Convert boolean to number
        }
        return answer ? parseInt(answer.toString()) : 0;
      });
      
      // Calculate thinking style from answers
      const calculatedThinkingStyle = calculateThinkingStyle(answersArray);
      setThinkingStyle(calculatedThinkingStyle);
      
      console.log('Calculated thinking style:', calculatedThinkingStyle);

      // Move to complete step
      setCurrentStep('complete');
    } catch (err) {
      console.error('Error calculating thinking style:', err);
      setError("Ошибка при расчете стиля мышления. Попробуйте еще раз.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhoneChange = (value: string) => {
    // Auto-format phone number as user types
    const cleanValue = value.replace(/\D/g, '');
    let formatted = cleanValue;
    
    if (cleanValue.length > 0) {
      if (cleanValue.startsWith('8')) {
        formatted = `+7 (${cleanValue.slice(1, 4)}) ${cleanValue.slice(4, 7)}-${cleanValue.slice(7, 9)}-${cleanValue.slice(9)}`;
      } else if (cleanValue.startsWith('7')) {
        formatted = `+7 (${cleanValue.slice(1, 4)}) ${cleanValue.slice(4, 7)}-${cleanValue.slice(7, 9)}-${cleanValue.slice(9)}`;
      } else if (cleanValue.length <= 10) {
        formatted = `+7 (${cleanValue.slice(0, 3)}) ${cleanValue.slice(3, 6)}-${cleanValue.slice(6, 8)}-${cleanValue.slice(8)}`;
      }
    }

    setPersonalData(prev => ({
      ...prev,
      phoneNumber: formatted
    }));

    // Clear validation error when user starts typing
    if (validationErrors.phoneNumber) {
      setValidationErrors(prev => ({
        ...prev,
        phoneNumber: undefined
      }));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-600 via-purple-500 to-blue-500 flex flex-col relative overflow-hidden">
      {/* Header */}
      <div className="flex justify-between items-center p-4 sm:p-6 relative z-10">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onBack}
          className="text-white/90 hover:text-white hover:bg-white/10 border border-white/30 rounded-full px-3 py-2 backdrop-blur-sm"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Назад
        </Button>
        
        <div className="flex items-center justify-center">
          <img 
            src={daraLogo} 
            alt="DARA Logo" 
            className="w-10 h-10 sm:w-12 sm:h-12 object-contain"
          />
        </div>
        
        <div className="w-20"></div>
      </div>

      {/* Progress Indicator */}
      <div className="px-4 sm:px-6 mb-6">
        <div className="flex items-center justify-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${currentStep === 'personal-data' ? 'bg-white' : 'bg-white/30'}`}></div>
          <div className={`w-8 h-1 rounded-full ${currentStep === 'thinking-quiz' ? 'bg-white' : 'bg-white/30'}`}></div>
          <div className={`w-3 h-3 rounded-full ${currentStep === 'complete' ? 'bg-white' : 'bg-white/30'}`}></div>
        </div>
        <p className="text-center text-white/80 text-sm mt-2">
          {currentStep === 'personal-data' && 'Личные данные'}
          {currentStep === 'thinking-quiz' && 'Тест на стиль мышления'}
          {currentStep === 'complete' && 'Завершение'}
        </p>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 pb-6">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-gray-900">
              {currentStep === 'personal-data' && 'Регистрация Dara ID'}
              {currentStep === 'thinking-quiz' && 'Тест на стиль мышления'}
              {currentStep === 'complete' && 'Регистрация завершена!'}
            </CardTitle>
            <p className="text-gray-600 mt-2">
              {currentStep === 'personal-data' && 'Заполните личные данные для создания вашего Dara ID'}
              {currentStep === 'thinking-quiz' && 'Ответьте на 13 вопросов, чтобы определить ваш стиль мышления'}
              {currentStep === 'complete' && 'Ваш Dara ID успешно создан!'}
            </p>
          </CardHeader>

          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {currentStep === 'personal-data' && (
              <PersonalDataForm
                data={personalData}
                onChange={setPersonalData}
                errors={validationErrors}
                onPhoneChange={handlePhoneChange}
                onSubmit={handlePersonalDataSubmit}
              />
            )}

            {currentStep === 'thinking-quiz' && (
              <ThinkingStyleQuiz
                answers={quizAnswers}
                onAnswer={handleQuizAnswer}
                onSubmit={handleQuizSubmit}
                isLoading={isLoading}
                onBack={() => setCurrentStep('personal-data')}
              />
            )}

            {currentStep === 'complete' && (
              <RegistrationComplete
                daraId={personalData.phoneNumber.replace(/\D/g, '')}
                thinkingStyle={thinkingStyle}
                onContinue={() => {
                  // Convert quizAnswers object to array
                  const answersArray = Array.from({ length: 13 }, (_, index) => {
                    const answer = quizAnswers[index + 1];
                    if (typeof answer === 'boolean') {
                      return answer ? 0 : 1; // Convert boolean to number
                    }
                    return answer ? parseInt(answer.toString()) : 0;
                  });
                  
                  onRegistrationComplete(
                    personalData.phoneNumber.replace(/\D/g, ''),
                    personalData.passcode,
                    {
                      ...personalData,
                      quizAnswers: answersArray,
                      thinkingStyle
                    }
                  );
                }}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Personal Data Form Component
function PersonalDataForm({ 
  data, 
  onChange, 
  errors, 
  onPhoneChange, 
  onSubmit 
}: {
  data: StudentRegistrationData;
  onChange: (data: StudentRegistrationData) => void;
  errors: Partial<StudentRegistrationData>;
  onPhoneChange: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="firstName">Имя *</Label>
          <Input
            id="firstName"
            value={data.firstName}
            onChange={(e) => onChange({ ...data, firstName: e.target.value })}
            placeholder="Введите имя"
            className={errors.firstName ? 'border-red-500' : ''}
          />
          {errors.firstName && <p className="text-red-500 text-sm mt-1">{errors.firstName}</p>}
        </div>
        <div>
          <Label htmlFor="lastName">Фамилия *</Label>
          <Input
            id="lastName"
            value={data.lastName}
            onChange={(e) => onChange({ ...data, lastName: e.target.value })}
            placeholder="Введите фамилию"
            className={errors.lastName ? 'border-red-500' : ''}
          />
          {errors.lastName && <p className="text-red-500 text-sm mt-1">{errors.lastName}</p>}
        </div>
      </div>

      <div>
        <Label htmlFor="dateOfBirth">Дата рождения *</Label>
        <Input
          id="dateOfBirth"
          type="date"
          value={data.dateOfBirth}
          onChange={(e) => onChange({ ...data, dateOfBirth: e.target.value })}
          className={errors.dateOfBirth ? 'border-red-500' : ''}
        />
        {errors.dateOfBirth && <p className="text-red-500 text-sm mt-1">{errors.dateOfBirth}</p>}
      </div>

      <div>
        <Label htmlFor="gender">Пол *</Label>
        <Select value={data.gender} onValueChange={(value: 'male' | 'female' | 'other') => onChange({ ...data, gender: value })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="male">Мужской</SelectItem>
            <SelectItem value="female">Женский</SelectItem>
            <SelectItem value="other">Другой</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="school">Школа *</Label>
        <Input
          id="school"
          value={data.school}
          onChange={(e) => onChange({ ...data, school: e.target.value })}
          placeholder="Название школы"
          className={errors.school ? 'border-red-500' : ''}
        />
        {errors.school && <p className="text-red-500 text-sm mt-1">{errors.school}</p>}
      </div>

      <div>
        <Label htmlFor="phoneNumber">Номер телефона *</Label>
        <Input
          id="phoneNumber"
          value={data.phoneNumber}
          onChange={(e) => onPhoneChange(e.target.value)}
          placeholder="+7 (777) 123-45-67"
          className={errors.phoneNumber ? 'border-red-500' : ''}
        />
        {errors.phoneNumber && <p className="text-red-500 text-sm mt-1">{errors.phoneNumber}</p>}
        <p className="text-gray-500 text-sm mt-1">Этот номер станет вашим Dara ID</p>
      </div>

      <div>
        <Label htmlFor="passcode">Пароль *</Label>
        <Input
          id="passcode"
          type="password"
          value={data.passcode}
          onChange={(e) => onChange({ ...data, passcode: e.target.value })}
          placeholder="Минимум 4 символа"
          className={errors.passcode ? 'border-red-500' : ''}
        />
        {errors.passcode && <p className="text-red-500 text-sm mt-1">{errors.passcode}</p>}
      </div>

      <Button onClick={onSubmit} className="w-full" size="lg">
        Продолжить
        <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </div>
  );
}

// Thinking Style Quiz Component
function ThinkingStyleQuiz({ 
  answers, 
  onAnswer, 
  onSubmit, 
  isLoading, 
  onBack 
}: {
  answers: ThinkingStyleAnswers;
  onAnswer: (questionId: number, answer: string | boolean) => void;
  onSubmit: () => void;
  isLoading: boolean;
  onBack: () => void;
}) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const question = THINKING_STYLE_QUESTIONS[currentQuestion];

  const handleAnswer = (answer: string | boolean) => {
    onAnswer(question.id, answer);
    
    if (currentQuestion < THINKING_STYLE_QUESTIONS.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    } else {
      onSubmit();
    }
  };

  const handleBack = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
    } else {
      onBack();
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="text-sm text-gray-600 mb-2">
          Вопрос {currentQuestion + 1} из {THINKING_STYLE_QUESTIONS.length}
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-purple-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${((currentQuestion + 1) / THINKING_STYLE_QUESTIONS.length) * 100}%` }}
          ></div>
        </div>
      </div>

      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          {question.text}
        </h3>
      </div>

      <div className="space-y-3">
        {question.type === 'choice' && question.options ? (
          question.options.map((option, index) => (
            <Button
              key={index}
              variant="outline"
              className="w-full justify-start h-auto p-4 text-left"
              onClick={() => handleAnswer(option.value)}
            >
              {option.text}
            </Button>
          ))
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              className="h-12"
              onClick={() => handleAnswer(true)}
            >
              Да
            </Button>
            <Button
              variant="outline"
              className="h-12"
              onClick={() => handleAnswer(false)}
            >
              Нет
            </Button>
          </div>
        )}
      </div>

      <div className="flex justify-between">
        <Button variant="ghost" onClick={handleBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Назад
        </Button>
        
        {isLoading && (
          <div className="flex items-center text-gray-600">
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Обработка...
          </div>
        )}
      </div>
    </div>
  );
}

// Registration Complete Component
function RegistrationComplete({ 
  daraId, 
  thinkingStyle,
  onContinue 
}: {
  daraId: string;
  thinkingStyle?: any;
  onContinue: () => void;
}) {
  const getAvatarInfo = (avatarType: string) => {
    switch (avatarType) {
      case 'creative-dreamer':
        return { name: 'Креативный мечтатель', emoji: '🎨', color: 'bg-purple-100 text-purple-800' };
      case 'logical-explorer':
        return { name: 'Логический исследователь', emoji: '🔬', color: 'bg-blue-100 text-blue-800' };
      case 'practical-experimenter':
        return { name: 'Практик-экспериментатор', emoji: '🔧', color: 'bg-green-100 text-green-800' };
      case 'philosopher-thinker':
        return { name: 'Философ-мыслитель', emoji: '🤔', color: 'bg-orange-100 text-orange-800' };
      default:
        return { name: 'Неизвестный тип', emoji: '❓', color: 'bg-gray-100 text-gray-800' };
    }
  };

  const avatarInfo = thinkingStyle ? getAvatarInfo(thinkingStyle.avatarType) : null;

  return (
    <div className="text-center space-y-6">
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
        <User className="w-8 h-8 text-green-600" />
      </div>
      
      <div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          Регистрация завершена!
        </h3>
        <p className="text-gray-600 mb-4">
          Ваш Dara ID успешно создан
        </p>
        
        <div className="space-y-3">
          <div className="bg-gray-100 rounded-lg p-4">
            <p className="text-sm text-gray-600 mb-1">Ваш Dara ID:</p>
            <p className="text-lg font-mono font-bold text-gray-900">
              {daraId}
            </p>
          </div>
          
          {avatarInfo && (
            <div className={`rounded-lg p-4 ${avatarInfo.color}`}>
              <p className="text-sm text-gray-600 mb-1">Ваш тип мышления:</p>
              <p className="text-lg font-semibold">
                {avatarInfo.emoji} {avatarInfo.name}
              </p>
            </div>
          )}
        </div>
      </div>

      <Button onClick={onContinue} className="w-full" size="lg">
        Присоединиться к игре
        <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </div>
  );
}
