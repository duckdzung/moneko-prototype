import { Wallet, ChevronRight, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { NekoMascot } from '@/shared/brand/Brand';
import { englishMoney, money } from '@/shared/business/money';
import { TransactionRow } from '@/features/transactions/TransactionRow';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import type { BudgetPeriodView } from '@/domain/budget-lifecycle';
import { BudgetProgress } from '@/shared/business/BudgetProgress';
import { budgetProgressCopy } from '@/shared/business/budget-progress-copy';
import { useLocale } from '@/shared/i18n/locale';
import { overviewCopy } from './overview-copy';

type OverviewProps = {
  totalBalance: number;
  accountCount: number;
  monthlySummary: { income: number; expense: number };
  rows: HistoryRow[];
  budgets: BudgetPeriodView[];
  openAccounts: () => void;
  openBudgets: () => void;
  openTransactions: () => void;
  openReports: () => void;
  selectTransaction: (row: HistoryRow) => void;
};

export function OverviewPage({ totalBalance, accountCount, monthlySummary, rows, budgets, openAccounts, openBudgets, openTransactions, openReports, selectTransaction }: OverviewProps) {
  const locale = useLocale();
  const copy = overviewCopy[locale];
  const formatAmount = locale === 'en' ? englishMoney : money;

  return <>
    <section className="mk-summary">
      <button className="mk-balance" onClick={openAccounts}>
        <div className="mk-eyebrow"><Wallet size={20} />{copy.totalBalance}<ChevronRight size={20} /></div>
        <div className="mk-balance-brand">
          <div className="mk-balance-data"><strong>{formatAmount(totalBalance)}</strong><span>{copy.balanceSummary(accountCount)}</span></div>
          <NekoMascot mood="calm" className="mk-neko-balance" />
        </div>
      </button>
      <button className="mk-metric" onClick={openReports}>
        <div className="mk-eyebrow"><span className="mk-icon green"><ArrowDownLeft size={20} /></span>{copy.income}</div>
        <strong className="greenText">{formatAmount(monthlySummary.income)}</strong><span>{copy.thisMonth}</span>
      </button>
      <button className="mk-metric" onClick={openReports}>
        <div className="mk-eyebrow"><span className="mk-icon red"><ArrowUpRight size={20} /></span>{copy.spending}</div>
        <strong className="redText">{formatAmount(monthlySummary.expense)}</strong><span>{copy.thisMonth}</span>
      </button>
    </section>
    <div className="mk-details">
      <section className="mk-card">
        <div className="mk-section">
          <h2>{copy.budgets}</h2>
          <button onClick={openBudgets} aria-label={copy.viewAllBudgets}>{copy.viewAll} <ChevronRight size={16} /></button>
        </div>
        <p className="mk-sub">{copy.budgetPeriod}</p>
        {budgets.length ? budgets.map((period, i) =>
          <BudgetProgress key={period.start + ':' + i} period={period} copy={budgetProgressCopy[locale]} formatAmount={formatAmount} />
        ) : <>
          <p>{copy.noBudgets}</p>
          <button className="mk-primary" onClick={openBudgets}>{copy.createBudget}</button>
        </>}
      </section>
      <section className="mk-card mk-recent-card">
        <div className="mk-section">
          <h2>{copy.recentTransactions}</h2>
          <button onClick={openTransactions} aria-label={copy.viewAllTransactions}>{copy.viewAll} <ChevronRight size={16} /></button>
        </div>
        <p className="mk-sub">{copy.recentHint}</p>
        <div className="mk-overview-scroll" role="region" aria-label={copy.recentTransactions} tabIndex={0}>
          {rows.slice(0, 5).map(r => <TransactionRow key={r.id} r={r} showDate locale={locale} onSelect={selectTransaction} />)}
        </div>
      </section>
    </div>
  </>;
}
