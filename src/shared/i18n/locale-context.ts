import { createContext, useContext } from 'react';

export type Locale = 'vi' | 'en';

export const LocaleContext = createContext<{
  locale: Locale;
  setPreviewLocale?: (locale: Locale) => void;
}>({ locale: 'vi' });

export function useLocale(): Locale {
  return useContext(LocaleContext).locale;
}

export function useLocalePreview() {
  return useContext(LocaleContext).setPreviewLocale;
}
