import type { Locale } from '@/shared/i18n/locale';
import type { AppView } from './routes';
import en from './locales/en.json';
import vi from './locales/vi.json';

type ShellCopy = {
  title: Record<AppView, string>;
  description: Record<Exclude<AppView, 'overview'>, string>;
  overviewDescription: (month: number, year: string) => string;
  addTransaction: string;
  footer: string;
  notFound: { title: string; description: string; back: string };
  nextLocaleLabel: string;
  discardDraft: string;
  noActiveAccounts: string;
  transferNeedsAccounts: string;
  dismissNotice: string;
  recurringError: string;
  retry: string;
  sessionNotice: { transport: string; recurringSync: string };
  recovery: {
    blocked: string;
    reviewed: string;
    failed: string;
    reconcile: string;
    resume: string;
    confirmResume: string;
  };
};

const englishMonth = new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' });

function createShellCopy(messages: typeof vi, locale: Locale): ShellCopy {
  return {
    ...messages,
    overviewDescription: (month, year) => {
      const monthLabel = locale === 'vi' ? String(month) : englishMonth.format(Date.UTC(2000, month - 1, 1));
      return messages.overviewDescription.replace(/\{month\}|\{year\}/g, token => token === '{month}' ? monthLabel : year);
    },
  };
}

export const shellCopy: Record<Locale, ShellCopy> = {
  vi: createShellCopy(vi, 'vi'),
  en: createShellCopy(en, 'en'),
};
