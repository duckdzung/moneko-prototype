import type { Locale } from './locale-context';

const storageKey = 'moneko.locale';

function isLocale(value: unknown): value is Locale {
  return value === 'vi' || value === 'en';
}

export function readLocalePreference(): Locale {
  try {
    const value = window.localStorage.getItem(storageKey);
    if (isLocale(value)) return value;
  } catch {
    // Browsers can deny even access to localStorage.
  }
  return 'vi';
}

export function writeLocalePreference(locale: Locale): void {
  if (!isLocale(locale)) return;
  try {
    window.localStorage.setItem(storageKey, locale);
  } catch {
    // Changing language still works without persistence.
  }
}
