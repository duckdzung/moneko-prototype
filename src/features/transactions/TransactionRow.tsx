import React from 'react';
import { getAccountDirectory, rowKind, rowAccountEffect } from '@/components/accounts/account-utils';
import { CategoryDirectory } from '@/components/categories/category-directory';
import { englishMoney, money } from '@/shared/business/money';
import { TransactionRowView } from '@/shared/business/TransactionRowView';
import type { TransactionRowDisplay } from '@/shared/business/TransactionRowView';
import { AccountDirectory } from '@/components/accounts/account-directory';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import type { Locale } from '@/shared/i18n/locale';

const englishDisplay: TransactionRowDisplay = {
  formatAmount: englishMoney,
  viewDetails: 'View details',
  transfer: 'Transfer',
  adjustment: 'Adjustment',
};

export function TransactionRow({
  r,
  showDate = false,
  accountId,
  display,
  locale = 'vi',
  onSelect
}: {
  r: HistoryRow;
  showDate?: boolean;
  accountId?: string;
  display?: TransactionRowDisplay & { fallbackName?: string; describe: (categoryArchived: boolean) => string };
  locale?: Locale;
  onSelect?: (r: HistoryRow) => void;
}) {
  const accounts = React.useContext(AccountDirectory);
  const english = locale === 'en';
  // Reuse duplicate-account numbering without translating any part of an actual account name.
  const directory = getAccountDirectory(english ? accounts.map(a => ({ ...a, archived: false })) : accounts);
  const accountLabel = (id?: string) => directory.accountLabel(id)
    + (english && accounts.find(a => a.value === id)?.archived ? ' · Archived' : '');
  const { allHistoryCats } = React.useContext(CategoryDirectory);
  const k = rowKind(r),
    cat = allHistoryCats.find(c => c.id === r.categoryId);
  const displayName = cat?.value ?? display?.fallbackName ?? (english ? englishRowName(r) : r.name);
  const DisplayIcon = cat?.Icon ?? r.Icon;
  const contextualTransfer = !!accountId && k === 'transfer';
  const displayAmount = contextualTransfer ? rowAccountEffect(r, accountId!) : r.amount;
  const tone = contextualTransfer ? displayAmount < 0 ? 'red' : 'green' : k === 'income' ? 'green' : k === 'expense' ? 'red' : 'oat';
  const archived = english ? 'Archived category' : 'Danh mục đã lưu trữ';
  const description = display ? display.describe(!!cat?.archived)
    : (cat?.archived ? archived + ' · ' : '') + rowAccountLabel(r, accountLabel, english)
      + (r.note ? ' · ' + r.note : '') + (showDate ? ' · ' + shortDate(r.date, english) : '');
  const sign = contextualTransfer ? displayAmount < 0 ? '−' : '+' : k === 'expense' ? '−' : k === 'income' ? '+' : k === 'adjustment' ? r.amount < 0 ? '−' : '+' : '';
  return <TransactionRowView id={r.id} name={displayName} icon={DisplayIcon} iconTone={cat?.tone ?? 'oat'} description={description} displayAmount={displayAmount} sign={sign} tone={tone} kind={k} display={display ?? (english ? englishDisplay : undefined)} onSelect={() => onSelect?.(r)} />;
}

function englishRowName(row: HistoryRow) {
  if (row.kind === 'transfer') return englishDisplay.transfer;
  if (row.kind === 'adjustment') return 'Balance adjustment';
  // Uncategorized legacy rows have no system-name ID; keep any other stored name verbatim.
  return !row.categoryId && row.name === 'Giao dịch' ? 'Transaction' : row.name;
}

function shortDate(date: string, english: boolean) {
  // The presentation adapter supplies DD/MM/YYYY. Reorder that same day without a timezone conversion.
  return english ? date.slice(3, 5) + '/' + date.slice(0, 2) : date.slice(0, 5);
}

function rowAccountLabel(r: HistoryRow, accountLabel: (id?: string) => string, english: boolean) {
  return rowKind(r) === 'transfer'
    ? accountLabel(r.source) + ' → ' + accountLabel(r.target)
      + (r.fee ? ' · ' + (english ? 'Fee ' + englishMoney(r.fee) : 'Phí ' + money(r.fee)) : '')
    : accountLabel(r.account);
}
