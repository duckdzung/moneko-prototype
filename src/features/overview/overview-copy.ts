import type { Locale } from '@/shared/i18n/locale';
import en from './locales/en.json';
import vi from './locales/vi.json';

type OverviewCopy = {
  totalBalance: string;
  balanceSummary: (accountCount: number) => string;
  income: string;
  spending: string;
  thisMonth: string;
  budgets: string;
  budgetPeriod: string;
  noBudgets: string;
  createBudget: string;
  recentTransactions: string;
  recentHint: string;
  viewAll: string;
  viewAllBudgets: string;
  viewAllTransactions: string;
};

function createOverviewCopy(messages: typeof vi): OverviewCopy {
  return {
    ...messages,
    balanceSummary: count => messages.balanceSummary[count === 1 ? 'one' : 'other']
      .replace(/\{count\}/g, () => String(count)),
  };
}

export const overviewCopy: Record<Locale, OverviewCopy> = {
  vi: createOverviewCopy(vi),
  en: createOverviewCopy(en),
};
