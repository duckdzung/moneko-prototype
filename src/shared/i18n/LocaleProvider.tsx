import { useCallback, useLayoutEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { LocaleContext } from './locale-context';
import type { Locale } from './locale-context';
import { writeLocalePreference } from './locale-preference';

export function LocaleProvider({ children, initialLocale }: {
  children: ReactNode;
  initialLocale: Locale;
}) {
  const [locale, setLocale] = useState(initialLocale);

  const selectLocale = useCallback((nextLocale: Locale) => {
    setLocale(nextLocale);
    writeLocalePreference(nextLocale);
  }, []);

  useLayoutEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = locale;
    return () => { document.documentElement.lang = previous; };
  }, [locale]);

  return <LocaleContext.Provider value={{ locale, setLocale: selectLocale }}>{children}</LocaleContext.Provider>;
}
