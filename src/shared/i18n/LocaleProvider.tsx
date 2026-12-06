import { useLayoutEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { LocaleContext } from './locale-context';
import type { Locale } from './locale-context';

export function LocaleProvider({ children, previewEnabled = false }: {
  children: ReactNode;
  previewEnabled?: boolean;
}) {
  const [previewLocale, setPreviewLocale] = useState<Locale>('vi');
  const locale = previewEnabled ? previewLocale : 'vi';

  useLayoutEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = locale;
    return () => { document.documentElement.lang = previous; };
  }, [locale]);

  return <LocaleContext.Provider value={{
    locale,
    setPreviewLocale: previewEnabled ? setPreviewLocale : undefined,
  }}>{children}</LocaleContext.Provider>;
}
