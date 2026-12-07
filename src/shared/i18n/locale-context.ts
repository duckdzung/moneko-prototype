import { createContext, useContext } from 'react';

export type Locale = 'vi' | 'en';

export const LocaleContext = createContext<{
  locale: Locale;
  setLocale?: (locale: Locale) => void;
}>({ locale: 'vi' });

export function useLocale(): Locale {
  return useContext(LocaleContext).locale;
}

export function useSetLocale() {
  const { setLocale } = useContext(LocaleContext);
  if (!setLocale) throw new Error('useSetLocale requires LocaleProvider');
  return setLocale;
}
