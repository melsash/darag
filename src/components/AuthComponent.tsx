import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { BookOpen, Mail, Eye, EyeOff, User, School, ArrowLeft, Trash2, Plus } from "lucide-react";
import { useTranslation } from "../utils/localization";
import { LanguageSelector } from "./LanguageSelector";
import { toast } from "sonner@2.0.3";
import { authAdapter } from "../lib/authAdapter";
import DaraLogo from "../assets/5f00620e2f0ffa04b4a55d8781300be6e77faedb.png";
import { apiClient } from "../utils/api";

interface SavedAccount {
  email: string;
  name: string;
  school?: string;
  lastUsed: number;
}

interface AuthScreenProps {
  onLogin: (userData: {
    id: string;
    email: string;
    name: string;
    school?: string;
  }) => void;
  onBack: () => void;
}

export function AuthScreen({ onLogin, onBack }: AuthScreenProps) {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);
  const [showSavedAccounts, setShowSavedAccounts] = useState(true);
  
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  
  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerSchool, setRegisterSchool] = useState("");

  // Load saved accounts on component mount
  useEffect(() => {
    loadSavedAccounts();
  }, []);

  const loadSavedAccounts = () => {
    try {
      const saved = localStorage.getItem('daraGame_savedAccounts');
      if (saved) {
        const accounts = JSON.parse(saved) as SavedAccount[];
        // Sort by last used (most recent first) and limit to 5 accounts
        const sortedAccounts = accounts
          .sort((a, b) => b.lastUsed - a.lastUsed)
          .slice(0, 5);
        setSavedAccounts(sortedAccounts);
      }
    } catch (error) {
      console.error('Error loading saved accounts:', error);
    }
  };

  const saveAccount = (email: string, name: string, school?: string) => {
    try {
      const newAccount: SavedAccount = {
        email,
        name,
        school,
        lastUsed: Date.now()
      };

      // Remove any existing account with the same email
      const filteredAccounts = savedAccounts.filter(acc => acc.email !== email);
      
      // Add new account to the beginning and limit to 5
      const updatedAccounts = [newAccount, ...filteredAccounts].slice(0, 5);
      
      localStorage.setItem('daraGame_savedAccounts', JSON.stringify(updatedAccounts));
      setSavedAccounts(updatedAccounts);
    } catch (error) {
      console.error('Error saving account:', error);
    }
  };

  const removeSavedAccount = (email: string) => {
    try {
      const updatedAccounts = savedAccounts.filter(acc => acc.email !== email);
      localStorage.setItem('daraGame_savedAccounts', JSON.stringify(updatedAccounts));
      setSavedAccounts(updatedAccounts);
    } catch (error) {
      console.error('Error removing saved account:', error);
    }
  };

  const selectSavedAccount = (account: SavedAccount) => {
    setLoginEmail(account.email);
    setShowSavedAccounts(false);
    
    // Update last used time
    const updatedAccounts = savedAccounts.map(acc => 
      acc.email === account.email 
        ? { ...acc, lastUsed: Date.now() }
        : acc
    );
    localStorage.setItem('daraGame_savedAccounts', JSON.stringify(updatedAccounts));
    setSavedAccounts(updatedAccounts);
  };

  // Auto-fix email confirmation issues
  const reconfirmEmail = async (email: string) => {
    try {
      const response = await apiClient.request('/auth/reconfirm-email', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });

      if (response.success) {
        console.log('Email reconfirmed successfully');
        return true;
      }
    } catch (error) {
      console.warn('Auto-reconfirm failed:', error);
    }
    return false;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) return;
    setIsLoading(true);
    try {
      console.log('🔐 Attempting login via backend for:', loginEmail);
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(loginEmail.trim())) {
        toast.error('Пожалуйста, введите правильный адрес электронной почты');
        setIsLoading(false);
        return;
      }
      if (loginPassword.length < 6) {
        toast.error('Пароль должен содержать не менее 6 символов');
        setIsLoading(false);
        return;
      }
      const { data } = await authAdapter.auth.signInWithPassword({
        email: loginEmail.trim().toLowerCase(),
        password: loginPassword,
      });
      if (!data?.session?.access_token) {
        toast.error(t.auth.loginError);
        return;
      }
      apiClient.setToken(data.session.access_token);
      let userData;
      try {
        const profileResponse: any = await apiClient.getProfile();
        if (profileResponse.success && profileResponse.data?.teacher) {
          userData = profileResponse.data.teacher;
        } else {
          userData = {
            id: '',
            email: loginEmail.trim().toLowerCase(),
            name: loginEmail.split('@')[0] || 'Учитель'
          };
        }
      } catch {
        userData = {
          id: '',
          email: loginEmail.trim().toLowerCase(),
          name: loginEmail.split('@')[0] || 'Учитель'
        };
      }
      saveAccount(userData.email, userData.name, userData.school);
      onLogin(userData);
    } catch (error) {
      console.error('Login via backend error:', error);
      toast.error(t.auth.loginError);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerName || !registerEmail || !registerPassword) return;
    setIsLoading(true);
    try {
      console.log('🔐 Attempting registration via backend for:', registerEmail);
      if (registerName.trim().length < 2) {
        toast.error('Имя должно содержать не менее 2 символов');
        setIsLoading(false);
        return;
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(registerEmail.trim())) {
        toast.error('Пожалуйста, введите правильный адрес электронной почты');
        setIsLoading(false);
        return;
      }
      if (registerPassword.length < 6) {
        toast.error('Пароль должен содержать не менее 6 символов');
        setIsLoading(false);
        return;
      }
      if (!/(?=.*[a-zA-Z])(?=.*\d)/.test(registerPassword) && registerPassword.length < 8) {
        toast.info('💡 Для большей безопасности используйте пароль с буквами и цифрами');
      }
      const { data } = await authAdapter.auth.signUp({
        email: registerEmail.trim().toLowerCase(),
        password: registerPassword,
        options: { data: { name: registerName.trim(), school: registerSchool.trim() } }
      });
      if (!data?.session?.access_token) {
        toast.error('Не удалось создать аккаунт. Попробуйте еще раз.');
        return;
      }
      apiClient.setToken(data.session.access_token);
      const userData = {
        id: '',
        email: registerEmail.trim().toLowerCase(),
        name: registerName.trim(),
        school: registerSchool.trim()
      };
      saveAccount(userData.email, userData.name, userData.school);
      toast.success('🎉 Аккаунт успешно создан! Добро пожаловать!');
      onLogin(userData);
    } catch (error) {
      console.error('💥 Registration via backend error:', error);
      const errorMsg = error instanceof Error ? error.message : String(error);
      if (errorMsg.includes('Network') || errorMsg.includes('Failed to fetch')) {
        toast.error('Ошибка подключения к серверу. Проверьте интернет-соединение и попробуйте снова.');
      } else {
        toast.error('Неожиданная ошибка при регистрации. Пожалуйста, попробуйте еще раз.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-cyan-600 flex flex-col p-4">
      <div className="flex justify-between items-center mb-8">
        <Button 
          onClick={onBack}
          variant="ghost" 
          size="sm"
          className="text-white/90 hover:text-white hover:bg-white/10 border border-white/30 rounded-full backdrop-blur-sm"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          {t.back}
        </Button>
        
        <LanguageSelector
          variant="ghost"
          size="sm"
          className="text-white/90 hover:text-white hover:bg-white/10 border border-white/30 rounded-full backdrop-blur-sm"
          showIcon={false}
        />
      </div>

      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md">
          <div className="text-center text-white mb-8">
            <img src={DaraLogo} alt="Dara" className="mx-auto mb-4 h-12" />
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold mb-2">{t.auth.title}</h1>
            <p className="opacity-90">{t.auth.subtitle}</p>
          </div>

          {/* Saved Accounts Section */}
          {savedAccounts.length > 0 && showSavedAccounts && (
            <Card className="mb-4">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">{t.auth.savedAccounts}</CardTitle>
                <CardDescription>{t.auth.savedAccountsDescription}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {savedAccounts.map((account) => (
                  <div
                    key={account.email}
                    className="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer group"
                    onClick={() => selectSavedAccount(account)}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{account.name}</p>
                        <p className="text-sm text-gray-500 truncate">{account.email}</p>
                        {account.school && (
                          <p className="text-xs text-gray-400 truncate">{account.school}</p>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-red-500 p-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeSavedAccount(account.email);
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full mt-2 text-muted-foreground"
                  onClick={() => setShowSavedAccounts(false)}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  {t.auth.useNewAccount}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Main Auth Card */}
          {(!showSavedAccounts || savedAccounts.length === 0) && (
            <Card>
              <CardHeader className="text-center">
                <CardTitle>{t.auth.teacherAccount}</CardTitle>
                <CardDescription>
                  {t.auth.teacherAccountDescription}
                </CardDescription>
                {savedAccounts.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-primary"
                    onClick={() => setShowSavedAccounts(true)}
                  >
                    {t.auth.backToSavedAccounts}
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="register" className="space-y-4">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="login">{t.auth.signIn}</TabsTrigger>
                    <TabsTrigger value="register">{t.auth.signUp}</TabsTrigger>
                  </TabsList>

                <TabsContent value="login" className="space-y-4">
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <Label htmlFor="login-email">{t.auth.email}</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="login-email"
                          type="email"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          placeholder={t.auth.emailPlaceholder}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="login-password">{t.auth.password}</Label>
                      <div className="relative">
                        <Input
                          id="login-password"
                          type={showPassword ? "text" : "password"}
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder={t.auth.passwordPlaceholder}
                          className="pr-10"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? t.auth.signingIn : t.auth.signInButton}
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="register" className="space-y-4">
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div>
                      <Label htmlFor="register-name">{t.auth.fullName}</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="register-name"
                          type="text"
                          value={registerName}
                          onChange={(e) => setRegisterName(e.target.value)}
                          placeholder={t.auth.fullNamePlaceholder}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="register-email">{t.auth.email}</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="register-email"
                          type="email"
                          value={registerEmail}
                          onChange={(e) => setRegisterEmail(e.target.value)}
                          placeholder={t.auth.emailPlaceholder}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="register-school">{t.auth.school}</Label>
                      <div className="relative">
                        <School className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="register-school"
                          type="text"
                          value={registerSchool}
                          onChange={(e) => setRegisterSchool(e.target.value)}
                          placeholder={t.auth.schoolPlaceholder}
                          className="pl-10"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="register-password">{t.auth.password}</Label>
                      <div className="relative">
                        <Input
                          id="register-password"
                          type={showPassword ? "text" : "password"}
                          value={registerPassword}
                          onChange={(e) => setRegisterPassword(e.target.value)}
                          placeholder={t.auth.registerPasswordPlaceholder}
                          className="pr-10"
                          required
                          minLength={6}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {t.auth.passwordMinLength}
                      </p>
                    </div>

                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? t.auth.signingUp : t.auth.signUpButton}
                    </Button>
                  </form>

                  <div className="text-xs text-center text-muted-foreground">
                    {t.auth.termsAgreement}
                  </div>
                </TabsContent>
              </Tabs>

            </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}