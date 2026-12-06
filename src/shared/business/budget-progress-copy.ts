import type { BudgetPeriodView } from '@/domain/budget-lifecycle';
import type { Locale } from '@/shared/i18n/locale';

export type BudgetProgressCopy = {
  status: Record<BudgetPeriodView['status'], string>;
  formatPercent: (value: number) => string;
  exceeded: (amount: string) => string;
  remaining: (amount: string) => string;
};

export const budgetProgressCopy: Record<Locale, BudgetProgressCopy> = {
  vi: {
    status: { within: 'Trong hạn mức', near: 'Sắp đạt hạn mức', reached: 'Đạt hạn mức', exceeded: 'Vượt hạn mức' },
    formatPercent: value => `${value.toLocaleString('vi-VN')}%`,
    exceeded: amount => `Vượt ${amount}`,
    remaining: amount => `Còn ${amount}`,
  },
  en: {
    status: { within: 'Within limit', near: 'Near limit', reached: 'Limit reached', exceeded: 'Over limit' },
    formatPercent: value => `${value.toLocaleString('en-US')}%`,
    exceeded: amount => `${amount} over`,
    remaining: amount => `${amount} remaining`,
  },
};
