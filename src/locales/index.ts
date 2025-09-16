import { ru } from './ru';
import { kz } from './kz';
import { en } from './en';

export const locales = {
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