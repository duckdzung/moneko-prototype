import type { Locale } from '@/shared/i18n/locale';
import en from './locales/en.json';
import vi from './locales/vi.json';

const startupCopy: Record<Locale, typeof vi> = { en, vi };

export function resolveStartupCopy(locale: Locale) {
  return startupCopy[locale];
}
