import React from 'react';
import { rowKind, rowAccountEffect } from '@/components/accounts/account-utils';
import { CategoryDirectory } from '@/components/categories/category-directory';
import { money } from '@/shared/business/money';
import { TransactionRowView } from '@/shared/business/TransactionRowView';
import type { TransactionRowDisplay } from '@/shared/business/TransactionRowView';
import { useAccountDirectory } from '@/components/accounts/account-directory';
import type { HistoryRow } from '@/shared/business/prototype-view-types';

export function TransactionRow({
  r,
  showDate = false,
  accountId,
  display,
  onSelect
}: {
  r: HistoryRow;
  showDate?: boolean;
  accountId?: string;
  display?: TransactionRowDisplay & { fallbackName?: string; describe: (categoryArchived: boolean) => string };
  onSelect?: (r: HistoryRow) => void;
}) {
  const { accountLabel } = useAccountDirectory();
  const { allHistoryCats } = React.useContext(CategoryDirectory);
  const k = rowKind(r),
    cat = allHistoryCats.find(c => c.id === r.categoryId);
  const displayName = cat?.value ?? display?.fallbackName ?? r.name;
  const DisplayIcon = cat?.Icon ?? r.Icon;
  const contextualTransfer = !!accountId && k === 'transfer';
  const displayAmount = contextualTransfer ? rowAccountEffect(r, accountId!) : r.amount;
  const tone = contextualTransfer ? displayAmount < 0 ? 'red' : 'green' : k === 'income' ? 'green' : k === 'expense' ? 'red' : 'oat';
  const description = display ? display.describe(!!cat?.archived)
    : (cat?.archived ? 'Danh mục đã lưu trữ · ' : '') + rowAccountLabel(r, accountLabel) + (r.note ? ' · ' + r.note : '') + (showDate ? ' · ' + r.date.slice(0, 5) : '');
  const sign = contextualTransfer ? displayAmount < 0 ? '−' : '+' : k === 'expense' ? '−' : k === 'income' ? '+' : k === 'adjustment' ? r.amount < 0 ? '−' : '+' : '';
  return <TransactionRowView id={r.id} name={displayName} icon={DisplayIcon} iconTone={cat?.tone ?? 'oat'} description={description} displayAmount={displayAmount} sign={sign} tone={tone} kind={k} display={display} onSelect={() => onSelect?.(r)} />;
}
function rowAccountLabel(r: HistoryRow, accountLabel: (id?: string) => string) {
  return rowKind(r) === 'transfer'
    ? accountLabel(r.source) + ' → ' + accountLabel(r.target) + (r.fee ? ' · Phí ' + money(r.fee) : '')
    : accountLabel(r.account);
}
