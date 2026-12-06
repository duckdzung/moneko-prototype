import { LayoutDashboard, ArrowUpRight, ArrowDownLeft, ArrowLeftRight, Wallet } from 'lucide-react';
import { getAccountDirectory } from '@/components/accounts/account-utils';
import type { AccountRecord } from '@/components/accounts/account-utils';
import type { Locale } from '@/shared/i18n/locale';
import { historyCopy, transactionCopy } from './transaction-copy';

export const historyTypes = [{
  id: 'all',
  Icon: LayoutDashboard
}, {
  id: 'expense',
  Icon: ArrowUpRight
}, {
  id: 'income',
  Icon: ArrowDownLeft
}, {
  id: 'transfer',
  Icon: ArrowLeftRight
}, {
  id: 'adjustment',
  Icon: Wallet
}] as const;

export function historyTypeLabel(kind: string, locale: Locale) {
  if (kind === 'all' || kind === 'adjustment') return historyCopy[locale][kind];
  if (kind === 'expense' || kind === 'income' || kind === 'transfer') return transactionCopy[locale].types[kind];
}

export function transactionDisplayDate(date: string, locale: Locale) {
  // The view model supplies DD/MM/YYYY. Reorder the same business day, without a timezone conversion.
  return locale === 'en' ? date.slice(3, 5) + '/' + date.slice(0, 2) + date.slice(5) : date;
}

export function transactionAccountLabel(accounts: AccountRecord[], locale: Locale) {
  if (locale === 'vi') return getAccountDirectory(accounts).accountLabel;
  // Reuse duplicate-account numbering without translating any part of a stored name.
  const directory = getAccountDirectory(accounts.map(a => ({ ...a, archived: false })));
  const archived = transactionCopy[locale].category.archived;
  return (id?: string) => directory.accountLabel(id)
    + (accounts.find(a => a.value === id)?.archived ? ' · ' + archived : '');
}
