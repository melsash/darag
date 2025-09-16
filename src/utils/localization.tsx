import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { ru } from '../locales/ru';
import { kz } from '../locales/kz';
import { en } from '../locales/en';

interface LocalizationContextType {
  locale: Locale;
  t: LocaleData;
  setLocale: (locale: Locale) => void;
}

// Define locales directly here to avoid import issues
const locales = {
  ru,
  kz,
  en
} as const;

export type Locale = keyof typeof locales;
export type LocaleData = typeof ru;

export const defaultLocale: Locale = 'ru';
export const availableLocales: Locale[] = ['ru', 'kz', 'en'];

export const localeNames = {
  ru: 'RU - Русский',
  kz: 'KZ - Қазақша', 
  en: 'EN - English'
} as const;

const LocalizationContext = createContext<LocalizationContextType | undefined>(undefined);

const STORAGE_KEY = 'daraGame_locale';

export function LocalizationProvider({ children }: { children: ReactNode }) {
  // Initialize with saved locale or default
  const [locale, setLocaleState] = useState<Locale>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && Object.prototype.hasOwnProperty.call(locales, saved)) {
        return saved as Locale;
      }
    } catch (error) {
      console.error('Error loading saved locale:', error);
    }
    return defaultLocale;
  });

  const setLocale = (newLocale: Locale) => {
    if (Object.prototype.hasOwnProperty.call(locales, newLocale)) {
      setLocaleState(newLocale);
      try {
        localStorage.setItem(STORAGE_KEY, newLocale);
      } catch (error) {
        console.error('Error saving locale:', error);
      }
    }
  };

  // Ensure we always have valid locale and translations
  const currentLocale = locale && Object.prototype.hasOwnProperty.call(locales, locale) ? locale : defaultLocale;
  const translations = locales[currentLocale];

  // Additional safety check
  if (!translations) {
    console.error('Translations not found for locale:', currentLocale);
    return (
      <LocalizationContext.Provider value={{
        locale: defaultLocale,
        t: locales[defaultLocale],
        setLocale
      }}>
        {children}
      </LocalizationContext.Provider>
    );
  }

  const value = {
    locale: currentLocale,
    t: translations,
    setLocale
  };

  return (
    <LocalizationContext.Provider value={value}>
      {children}
    </LocalizationContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LocalizationContext);
  if (!context) {
    throw new Error('useTranslation must be used within a LocalizationProvider');
  }
  
  // Additional safety check for translations
  if (!context.t) {
    console.error('Translations not available in context');
    return {
      ...context,
      t: locales[defaultLocale]
    };
  }
  
  return context;
}

// Helper function to interpolate values in strings
export function interpolate(template: string, values: Record<string, any>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) => {
    const value = values[key];
    return value !== undefined ? String(value) : match;
  });
}