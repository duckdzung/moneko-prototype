import type { Locale } from '@/shared/i18n/locale';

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

export const overviewCopy: Record<Locale, OverviewCopy> = {
  vi: {
    totalBalance: 'Tổng số dư',
    balanceSummary: count => `${count} tài khoản · Số dư hiện tại`,
    income: 'Thu nhập',
    spending: 'Chi tiêu',
    thisMonth: 'Tháng này',
    budgets: 'Ngân sách',
    budgetPeriod: 'Ngân sách trong kỳ hiện tại',
    noBudgets: 'Chưa có ngân sách trong kỳ.',
    createBudget: 'Tạo ngân sách',
    recentTransactions: 'Giao dịch gần đây',
    recentHint: '5 giao dịch mới nhất',
    viewAll: 'Xem tất cả',
    viewAllBudgets: 'Xem tất cả ngân sách',
    viewAllTransactions: 'Xem tất cả giao dịch',
  },
  en: {
    totalBalance: 'Total balance',
    balanceSummary: count => `${count} ${count === 1 ? 'account' : 'accounts'} · Current balance`,
    income: 'Income',
    spending: 'Spending',
    thisMonth: 'This month',
    budgets: 'Budgets',
    budgetPeriod: 'Budgets for the current period',
    noBudgets: 'No budgets for this period.',
    createBudget: 'Create budget',
    recentTransactions: 'Recent transactions',
    recentHint: '5 latest transactions',
    viewAll: 'View all',
    viewAllBudgets: 'View all budgets',
    viewAllTransactions: 'View all transactions',
  },
};
