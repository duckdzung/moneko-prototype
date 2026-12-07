import type { BudgetPeriodView } from '@/domain/budget-lifecycle';
import type { Locale } from '@/shared/i18n/locale';
import en from './locales/budget-progress/en.json';
import vi from './locales/budget-progress/vi.json';

export type BudgetProgressCopy = {
  status: Record<BudgetPeriodView['status'], string>;
  formatPercent: (value: number) => string;
  exceeded: (amount: string) => string;
  remaining: (amount: string) => string;
};

function createBudgetProgressCopy(messages: typeof vi, numberLocale: 'vi-VN' | 'en-US'): BudgetProgressCopy {
  return {
    status: messages.status,
    formatPercent: value => `${value.toLocaleString(numberLocale)}%`,
    exceeded: amount => messages.exceeded.replace(/\{amount\}/g, () => amount),
    remaining: amount => messages.remaining.replace(/\{amount\}/g, () => amount),
  };
}

export const budgetProgressCopy: Record<Locale, BudgetProgressCopy> = {
  vi: createBudgetProgressCopy(vi, 'vi-VN'),
  en: createBudgetProgressCopy(en, 'en-US'),
};
