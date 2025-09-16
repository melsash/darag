import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { Button } from "./ui/button";
import { ChevronDown, Globe } from "lucide-react";
import { useTranslation, availableLocales, localeNames, Locale } from "../utils/localization";

interface LanguageSelectorProps {
  variant?: "default" | "ghost" | "outline" | "secondary" | "destructive" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
  showIcon?: boolean;
}

export function LanguageSelector({ 
  variant = "ghost", 
  size = "sm", 
  className = "", 
  showIcon = true 
}: LanguageSelectorProps) {
  const { locale, setLocale } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant={variant}
          size={size}
          className={`${className}`}
        >
          {showIcon && <Globe className="w-4 h-4 mr-2" />}
          {locale.toUpperCase()}
          <ChevronDown className="w-3 h-3 ml-1" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-white/95 backdrop-blur-sm border-white/30">
        {availableLocales.map((localeKey) => (
          <DropdownMenuItem 
            key={localeKey}
            onClick={() => setLocale(localeKey)}
            className="cursor-pointer hover:bg-gray-100/50"
          >
            {localeNames[localeKey]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}