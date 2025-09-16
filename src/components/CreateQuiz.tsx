import { useState, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Plus, Trash2, Brain, Clock, Image, Edit3, Save, X, Upload, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Label } from "./ui/label";
import { toast } from "sonner@2.0.3";
import { useTranslation } from "../utils/localization";
import { apiClient } from "../utils/api";

interface Question {
  id: string;
  text: string;
  answers: string[];
  correctIndex: number;
  timeLimit: number;
  explanation?: string;
  image?: string;
}

interface CreateQuizProps {
  onSave: (quiz: {
    title: string;
    description: string;
    questions: Question[];
    difficulty: string;
    tags: string[];
  }) => void;
  onCancel: () => void;
  editingQuiz?: {
    title: string;
    description: string;
    questions: Question[];
    difficulty: string;
    tags: string[];
  } | null;
}

export function CreateQuiz({ onSave, onCancel, editingQuiz }: CreateQuizProps) {
  const { t } = useTranslation();
  const [quizTitle, setQuizTitle] = useState(editingQuiz?.title || "");
  const [quizDescription, setQuizDescription] = useState(editingQuiz?.description || "");
  const [questions, setQuestions] = useState<Question[]>(editingQuiz?.questions || []);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question>({
    id: "",
    text: "",
    answers: ["", "", "", ""],
    correctIndex: 0,
    timeLimit: 30,
    explanation: ""
  });
  const [aiPrompt, setAiPrompt] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addQuestion = () => {
    if (currentQuestion.text.trim() && currentQuestion.answers.every(a => a.trim())) {
      const newQuestion = { 
        ...currentQuestion, 
        id: Date.now().toString(),
        text: currentQuestion.text.trim(),
        answers: currentQuestion.answers.map(a => a.trim()),
        explanation: currentQuestion.explanation?.trim() || ""
      };
      setQuestions([...questions, newQuestion]);
      setCurrentQuestion({
        id: "",
        text: "",
        answers: ["", "", "", ""],
        correctIndex: 0,
        timeLimit: 30,
        explanation: "",
        image: undefined
      });
      toast.success("Вопрос добавлен!", {
        description: `Теперь у вас ${questions.length + 1} вопросов в викторине`
      });
    }
  };

  const removeQuestion = (id: string) => {
    setQuestions(questions.filter(q => q.id !== id));
    toast.success("Вопрос удален");
  };

  const editQuestion = (id: string) => {
    const questionToEdit = questions.find(q => q.id === id);
    if (questionToEdit) {
      setCurrentQuestion(questionToEdit);
      setEditingQuestionId(id);
    }
  };

  const updateQuestion = () => {
    if (currentQuestion.text.trim() && currentQuestion.answers.every(a => a.trim()) && editingQuestionId) {
      const updatedQuestion = {
        ...currentQuestion,
        text: currentQuestion.text.trim(),
        answers: currentQuestion.answers.map(a => a.trim()),
        explanation: currentQuestion.explanation?.trim() || ""
      };
      setQuestions(questions.map(q => 
        q.id === editingQuestionId ? updatedQuestion : q
      ));
      setCurrentQuestion({
        id: "",
        text: "",
        answers: ["", "", "", ""],
        correctIndex: 0,
        timeLimit: 30,
        explanation: "",
        image: undefined
      });
      setEditingQuestionId(null);
      toast.success("Вопрос ��бновлен!");
    }
  };

  const cancelEdit = () => {
    setCurrentQuestion({
      id: "",
      text: "",
      answers: ["", "", "", ""],
      correctIndex: 0,
      timeLimit: 30,
      explanation: "",
      image: undefined
    });
    setEditingQuestionId(null);
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Неподдерживаемый формат файла", {
        description: "Поддерживаются только изображения: JPEG, PNG, GIF, WebP"
      });
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Файл слишком большой", {
        description: "Максимальный размер файла: 5 МБ"
      });
      return;
    }

    setIsUploadingImage(true);

    try {
      console.log('🖼️ Uploading image:', {
        name: file.name,
        size: file.size,
        type: file.type
      });

      const response = await apiClient.uploadQuizImage(file);

      if (response.success && response.data?.imageUrl) {
        console.log('✅ Image uploaded successfully:', response.data.imageUrl);
        
        // Update current question with image URL
        setCurrentQuestion(prev => ({
          ...prev,
          image: response.data.imageUrl
        }));

        toast.success("Изображение загружено", {
          description: `Файл "${response.data.originalName}" успешно загружен`
        });
      } else {
        throw new Error(response.error || 'Upload failed');
      }
    } catch (error) {
      console.error('❌ Image upload error:', error);
      
      const errorMsg = error instanceof Error ? error.message : String(error);
      
      if (errorMsg.includes('Authentication') || 
          errorMsg.includes('Session expired') ||
          errorMsg.includes('No valid session')) {
        toast.error("Ошибка аутентификации", {
          description: "Войдите в систему заново и попробуйте снова"
        });
      } else if (errorMsg.includes('Network error') || 
                 errorMsg.includes('timeout')) {
        toast.error("Ошибка сети", {
          description: "Проверьте подключение к интернету и попробуйте снова"
        });
      } else if (errorMsg.includes('Invalid file type')) {
        toast.error("Неподдерживаемый формат", {
          description: "Поддерживаются только изображения: JPEG, PNG, GIF, WebP"
        });
      } else if (errorMsg.includes('File too large')) {
        toast.error("Файл слишком большой", {
          description: "Максимальный размер файла: 5 МБ"
        });
      } else {
        toast.error("Ошибка загрузки", {
          description: "Не удалось загрузить изображение. Попробуйте еще раз."
        });
      }
    } finally {
      setIsUploadingImage(false);
      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = () => {
    setCurrentQuestion(prev => ({
      ...prev,
      image: undefined
    }));
    toast.success("Изображение удалено");
  };

  const generateWithAI = () => {
    // Mock AI generation based on the prompt
    const topicKeywords = aiPrompt.toLowerCase();
    let mockQuestions: Question[] = [];

    if (topicKeywords.includes('математика') || topicKeywords.includes('мат')) {
      mockQuestions = [
        {
          id: Date.now() + "_1",
          text: "Чему равен корень из 144?",
          answers: ["10", "12", "14", "16"],
          correctIndex: 1,
          timeLimit: 30,
          explanation: "√144 = 12, потому что 12² = 144"
        },
        {
          id: Date.now() + "_2",
          text: "Какая формула площади круга?",
          answers: ["πr", "πr²", "2πr", "πd"],
          correctIndex: 1,
          timeLimit: 25,
          explanation: "Площадь круга равна π умноженному на радиус в квадрате"
        }
      ];
    } else if (topicKeywords.includes('история') || topicKeywords.includes('казахстан')) {
      mockQuestions = [
        {
          id: Date.now() + "_1",
          text: "Какая столица Казахстана?",
          answers: ["Алматы", "Астана", "Шымкент", "Актобе"],
          correctIndex: 1,
          timeLimit: 30,
          explanation: "Астана (ранее Нур-Султан) является столицей с 1997 года."
        },
        {
          id: Date.now() + "_2",
          text: "В каком году Казахстан получил независимость?",
          answers: ["1990", "1991", "1992", "1993"],
          correctIndex: 1,
          timeLimit: 25,
          explanation: "Казахстан провозгласил независимость 16 декабря 1991 года"
        }
      ];
    } else {
      // Generic questions
      mockQuestions = [
        {
          id: Date.now() + "_1",
          text: "Какой язык программирования известен своей простотой?",
          answers: ["C++", "Python", "Assembly", "Java"],
          correctIndex: 1,
          timeLimit: 30,
          explanation: "Python разработан для простоты и читаемости кода."
        },
        {
          id: Date.now() + "_2",
          text: "Сколько континентов на Земле?",
          answers: ["5", "6", "7", "8"],
          correctIndex: 2,
          timeLimit: 25,
          explanation: "Традиционно выделяют 7 континентов: Азия, Африка, Европа, Северная Америка, Южная Америка, Австралия и Антарктида"
        }
      ];
    }
    
    setQuestions(prevQuestions => [...prevQuestions, ...mockQuestions]);
    setAiPrompt(""); // Clear the prompt after generation
    toast.success("Вопросы сгенерированы!", {
      description: `Добавлено ${mockQuestions.length} новых вопросов`
    });
  };

  const handleSave = () => {
    // Check if title is provided
    if (!quizTitle.trim()) {
      toast.warning(t.createQuiz.titleRequired || "Название обязательно", {
        description: t.createQuiz.titleRequiredDescription || "Введите название викторины"
      });
      return;
    }

    // Require at least one question
    if (questions.length === 0) {
      toast.warning("Добавьте вопросы", {
        description: "Викторина должна содержать хотя бы один вопрос"
      });
      return;
    }

    console.log('💾 CreateQuiz: Saving quiz with data:', {
      title: quizTitle.trim(),
      questionsCount: questions.length,
      description: quizDescription.trim()
    });

    toast.success("Викторина сохранена", {
      description: `${questions.length} ${questions.length === 1 ? 'вопрос' : 'вопросов'} добавлено`
    });
    
    onSave({ 
      title: quizTitle.trim(), 
      description: quizDescription.trim(), 
      questions, 
      difficulty: "Medium", 
      tags: [] 
    });
  };
  
  // Check if current question is valid for adding/updating
  const isQuestionValid = currentQuestion.text.trim().length > 0 && 
    currentQuestion.answers.every(a => a.trim().length > 0);

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl mb-2">
              {editingQuiz ? t.createQuiz.editTitle : t.createQuiz.title}
            </h1>
            <p className="text-muted-foreground">
              {editingQuiz ? t.createQuiz.editSubtitle : t.createQuiz.subtitle}
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={onCancel} variant="outline">{t.cancel}</Button>
            <Button onClick={handleSave} disabled={!quizTitle.trim()}>
              <Save className="w-4 h-4 mr-2" />
              {editingQuiz ? t.createQuiz.saveChanges : t.createQuiz.saveQuiz}
            </Button>
          </div>
        </div>

        {/* Quiz Info Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{t.createQuiz.quizInfo}</CardTitle>
            <CardDescription>
              {t.createQuiz.quizInfoDescription}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="quiz-title">{t.createQuiz.quizTitleRequired}</Label>
              <Input
                id="quiz-title"
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder={t.createQuiz.quizTitlePlaceholder}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="quiz-description">{t.createQuiz.quizDescription}</Label>
              <Textarea
                id="quiz-description"
                value={quizDescription}
                onChange={(e) => setQuizDescription(e.target.value)}
                placeholder={t.createQuiz.quizDescriptionPlaceholder}
                className="mt-1"
              />
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="questions" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="questions">{t.createQuiz.questionsTab.replace('{count}', questions.length.toString())}</TabsTrigger>
            <TabsTrigger value="ai">{t.createQuiz.aiTab}</TabsTrigger>
          </TabsList>

          <TabsContent value="questions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {editingQuestionId ? (
                    <>
                      <Edit3 className="w-5 h-5" />
                      Редактировать вопрос
                    </>
                  ) : (
                    <>
                      <Plus className="w-5 h-5" />
                      Создать новый вопрос
                    </>
                  )}
                </CardTitle>
                <CardDescription>
                  {editingQuestionId 
                    ? "Внесите изменения в существующий вопрос и сохраните" 
                    : "Создайте вопрос с 4 вариантами ответов и отметьте правильный"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Progress indicator for non-editing mode */}
                {!editingQuestionId && (
                  <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-medium text-sm">1</span>
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-blue-900">Шаг 1: Напишите вопрос</h4>
                      <p className="text-sm text-blue-700">Сформулируйте четкий и понятный вопрос</p>
                    </div>
                  </div>
                )}

                {/* Question text input */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="question-text" className="font-medium">
                      Текст вопроса *
                    </Label>
                    <span className="text-xs text-muted-foreground">
                      {currentQuestion.text.length}/500
                    </span>
                  </div>
                  <Textarea
                    id="question-text"
                    value={currentQuestion.text}
                    onChange={(e) => setCurrentQuestion({...currentQuestion, text: e.target.value})}
                    placeholder="Например: Какая столица Казахстана?"
                    className="min-h-[80px] resize-none"
                    maxLength={500}
                  />
                  {currentQuestion.text.length === 0 && (
                    <p className="text-xs text-amber-600 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      Вопрос обязателен для заполнения
                    </p>
                  )}
                </div>

                {/* Step 2 indicator */}
                {!editingQuestionId && currentQuestion.text.trim() && (
                  <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                      <span className="text-green-600 font-medium text-sm">2</span>
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-green-900">Шаг 2: Добавьте варианты ответов</h4>
                      <p className="text-sm text-green-700">Заполните все 4 варианта и выберите правильный</p>
                    </div>
                  </div>
                )}

                {/* Answer options */}
                <div className="space-y-3">
                  <Label className="font-medium">Варианты ответов *</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {currentQuestion.answers.map((answer, index) => {
                      const isCorrect = index === currentQuestion.correctIndex;
                      const shapes = ['▲', '◆', '●', '■'];
                      const colors = ['text-red-500', 'text-blue-500', 'text-yellow-500', 'text-green-500'];
                      const bgColors = ['bg-red-50', 'bg-blue-50', 'bg-yellow-50', 'bg-green-50'];
                      const borderColors = ['border-red-200', 'border-blue-200', 'border-yellow-200', 'border-green-200'];
                      
                      return (
                        <div 
                          key={index} 
                          className={`p-4 border-2 rounded-xl transition-all ${
                            isCorrect 
                              ? 'border-green-400 bg-green-50 shadow-md' 
                              : `${borderColors[index]} ${bgColors[index]} hover:shadow-sm`
                          }`}
                        >
                          <div className="flex items-center gap-3 mb-3">
                            <div className={`text-xl ${colors[index]}`}>
                              {shapes[index]}
                            </div>
                            <Label 
                              htmlFor={`answer-${index}`} 
                              className="font-medium flex-1"
                            >
                              Вариант {index + 1}
                            </Label>
                            {isCorrect && (
                              <Badge className="bg-green-500 text-white text-xs px-2 py-1">
                                ✓ Правильный
                              </Badge>
                            )}
                          </div>
                          
                          <Input
                            id={`answer-${index}`}
                            value={answer}
                            onChange={(e) => {
                              const newAnswers = [...currentQuestion.answers];
                              newAnswers[index] = e.target.value;
                              setCurrentQuestion({...currentQuestion, answers: newAnswers});
                            }}
                            placeholder={`Введите ${index + 1}-й вариант ответа...`}
                            className={`mb-3 ${isCorrect ? 'border-green-300' : ''}`}
                            maxLength={200}
                          />
                          
                          <Button
                            type="button"
                            variant={isCorrect ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCurrentQuestion({...currentQuestion, correctIndex: index})}
                            className={`w-full transition-all ${
                              isCorrect 
                                ? 'bg-green-500 hover:bg-green-600 text-white' 
                                : 'hover:bg-gray-50'
                            }`}
                          >
                            {isCorrect ? (
                              <>
                                <CheckCircle2 className="w-3 h-3 mr-2" />
                                Это правильный ответ
                              </>
                            ) : (
                              <>
                                <span className="w-3 h-3 mr-2 border border-current rounded-full"></span>
                                Отметить как правильный
                              </>
                            )}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                  
                  {/* Validation message */}
                  {currentQuestion.answers.some(a => !a.trim()) && (
                    <p className="text-xs text-amber-600 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      Заполните все варианты ответов
                    </p>
                  )}
                </div>

                {/* Step 3 indicator */}
                {!editingQuestionId && isQuestionValid && (
                  <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg border border-purple-200">
                    <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                      <span className="text-purple-600 font-medium text-sm">3</span>
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-purple-900">Шаг 3: Настройте параметры</h4>
                      <p className="text-sm text-purple-700">Выберите время и добавьте дополнительные материалы</p>
                    </div>
                  </div>
                )}

                {/* Settings section */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Time limit */}
                  <div className="space-y-3">
                    <Label className="font-medium flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Время на ответ
                    </Label>
                    <div className="grid grid-cols-3 gap-2">
                      {[10, 30, 60].map((time) => (
                        <Button
                          key={time}
                          type="button"
                          variant={currentQuestion.timeLimit === time ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCurrentQuestion({...currentQuestion, timeLimit: time})}
                          className="py-2"
                        >
                          <Clock className="w-3 h-3 mr-1" />
                          {time}с
                        </Button>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Рекомендуется: 30 секунд для обычных вопросов
                    </p>
                  </div>

                  {/* Image upload */}
                  <div className="space-y-3">
                    <Label className="font-medium flex items-center gap-2">
                      <Image className="w-4 h-4" />
                      Изображение (необязательно)
                    </Label>
                    <div className="space-y-2">
                      {currentQuestion.image ? (
                        <div className="relative group">
                          <img 
                            src={currentQuestion.image} 
                            alt="Question image" 
                            className="w-full h-32 object-cover rounded-lg border cursor-pointer hover:opacity-80 transition-opacity"
                            onClick={() => window.open(currentQuestion.image, '_blank')}
                            title="Нажмите для просмотра в полном размере"
                          />
                          <Button
                            type="button"
                            onClick={handleRemoveImage}
                            variant="destructive"
                            size="sm"
                            className="absolute top-2 right-2 opacity-80 hover:opacity-100"
                            title="Удалить изображение"
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                            onChange={handleImageUpload}
                            className="hidden"
                            id="image-upload"
                          />
                          <Button 
                            type="button"
                            variant="outline" 
                            className="w-full h-20 border-dashed border-2 hover:border-solid hover:bg-blue-50 transition-all"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUploadingImage}
                          >
                            {isUploadingImage ? (
                              <div className="flex flex-col items-center gap-1">
                                <Loader2 className="w-5 h-5 animate-spin" />
                                <span className="text-sm">Загрузка...</span>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center gap-1">
                                <Upload className="w-5 h-5" />
                                <span className="text-sm">Загрузить изображение</span>
                              </div>
                            )}
                          </Button>
                          <p className="text-xs text-muted-foreground text-center">
                            JPEG, PNG, GIF, WebP • Максимум 5 МБ
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Explanation */}
                <div className="space-y-2">
                  <Label htmlFor="explanation" className="font-medium">
                    Объяснение правильного ответа (необязательно)
                  </Label>
                  <Textarea
                    id="explanation"
                    value={currentQuestion.explanation}
                    onChange={(e) => setCurrentQuestion({...currentQuestion, explanation: e.target.value})}
                    placeholder="Например: Астана является столицей Казахстана с 1997 года..."
                    className="min-h-[60px] resize-none"
                    maxLength={300}
                  />
                  <div className="flex justify-between items-center">
                    <p className="text-xs text-muted-foreground">
                      Объяснение поможет студентам понять правильный ответ
                    </p>
                    <span className="text-xs text-muted-foreground">
                      {currentQuestion.explanation?.length || 0}/300
                    </span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex gap-3 pt-4 border-t">
                  {editingQuestionId ? (
                    <>
                      <Button 
                        onClick={updateQuestion} 
                        className="flex-1 h-12" 
                        disabled={!isQuestionValid}
                      >
                        <Save className="w-4 h-4 mr-2" />
                        Сохранить изменения
                      </Button>
                      <Button onClick={cancelEdit} variant="outline" className="h-12">
                        <X className="w-4 h-4 mr-2" />
                        Отмена
                      </Button>
                    </>
                  ) : (
                    <Button 
                      onClick={addQuestion} 
                      className="w-full h-12" 
                      disabled={!isQuestionValid}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      {isQuestionValid 
                        ? "Добавить вопрос" 
                        : "Заполните все поля для добавления вопроса"
                      }
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Questions List */}
            {questions.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-green-500" />
                    Созданные вопросы ({questions.length})
                  </CardTitle>
                  <CardDescription>
                    Просмотрите и отредактируйте ваши вопросы
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {questions.map((question, index) => (
                      <div key={question.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                        <div className="flex-1">
                          <div className="font-medium flex items-center gap-2 mb-2">
                            <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                              {index + 1}
                            </span>
                            {question.text}
                            {question.image && (
                              <Image className="w-4 h-4 text-blue-500" />
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground flex items-center gap-4 flex-wrap">
                            <span className="flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-green-500" />
                              Правильно: {question.answers[question.correctIndex]}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {question.timeLimit}с
                            </span>
                            {question.explanation && (
                              <span className="flex items-center gap-1">
                                <Brain className="w-3 h-3" />
                                Есть объяснение
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => editQuestion(question.id)}
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-primary"
                          >
                            <Edit3 className="w-4 h-4" />
                          </Button>
                          <Button
                            onClick={() => removeQuestion(question.id)}
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="ai" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="w-6 h-6" />
                  ИИ-генератор вопросов
                </CardTitle>
                <CardDescription>Позвольте ИИ помочь вам создать вопросы на основе вашей темы</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="ai-prompt">Тема или учебный материал</Label>
                  <Textarea
                    id="ai-prompt"
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Опишите тему или вставьте учебный материал сюда..."
                    className="mt-1 min-h-[100px]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Количество вопросов</Label>
                    <Select>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Выберите..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5 вопросов</SelectItem>
                        <SelectItem value="10">10 вопросов</SelectItem>
                        <SelectItem value="15">15 вопросов</SelectItem>
                        <SelectItem value="20">20 вопросов</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Тип вопросов</Label>
                    <Select>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Множественный выбор" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="multiple">Множественный выбор</SelectItem>
                        <SelectItem value="truefalse">Правда/Ложь</SelectItem>
                        <SelectItem value="mixed">Смешанные</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button onClick={generateWithAI} className="w-full" disabled={!aiPrompt.trim()}>
                  <Brain className="w-4 h-4 mr-2" />
                  Генерировать вопросы с ИИ
                </Button>

                <div className="text-sm text-muted-foreground">
                  ИИ проанализирует вашу тему и создаст увлекательные вопросы с правильным распределением сложности.
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}