import { DEFAULT_FEE_CATEGORY_ID } from '@/components/categories/category-utils';
import { getCategoryDirectory } from '@/components/categories/category-directory';
import { getAccountDirectory } from '@/components/accounts/account-utils';
import type { AccountRecord } from '@/components/accounts/account-utils';
import { businessDate as localDate } from '@/components/transactions/transaction-utils';
import type { Rule } from '@/components/recurring/recurring-utils';
import { prettyDate } from '@/shared/business/money';
import type { Locale } from '@/shared/i18n/locale';
import { fillRecurringMessage, recurringCopy } from './recurring-copy';

export const units = ['day', 'week', 'month', 'year'] as const;
export const statusFilters = ['all', 'active', 'paused', 'ended'] as const;
export const blankRule = (): Rule => ({
  id: '',
  kind: 'expense',
  amount: '',
  account: 'cash-1',
  target: 'bank-1',
  category: '',
  fee: '',
  feeCategory: DEFAULT_FEE_CATEGORY_ID,
  note: '',
  interval: '1',
  unit: 'month',
  start: localDate(),
  end: '',
  status: 'active',
  next: '',
  generated: []
});
export function ruleName(r: Rule | undefined, allHistoryCats: ReturnType<typeof getCategoryDirectory>['allHistoryCats'], locale: Locale) {
  const copy = recurringCopy[locale];
  return r?.kind === 'transfer' ? copy.form.types.transfer : allHistoryCats.find(c => c.id === r?.category)?.value ?? copy.rule.fallbackName;
}

export function ruleFrequency(r: Rule, locale: Locale) {
  const unit = units.find(u => u === r.unit) ?? 'month';
  const frequency = recurringCopy[locale].rule.frequency[unit];
  return fillRecurringMessage(frequency[Number(r.interval) === 1 ? 'one' : 'other'], { count: r.interval });
}

export function ruleDisplayDate(date: string, locale: Locale) {
  // Reorder the same Vietnam business date without a timezone conversion.
  if (!date || locale === 'vi') return prettyDate(date);
  const [year, month, day] = date.split('-');
  return `${month}/${day}/${year}`;
}

export function ruleArchivedName(name: string, locale: Locale) {
  return fillRecurringMessage(recurringCopy[locale].rule.archivedName, { name });
}

export function ruleAccountLabel(accounts: AccountRecord[], locale: Locale) {
  if (locale === 'vi') return getAccountDirectory(accounts).accountLabel;
  // Derive duplicate-name disambiguation without translating any stored label.
  const { accountLabel } = getAccountDirectory(accounts.map(a => ({ ...a, archived: false })));
  return (id?: string) => {
    const name = accountLabel(id);
    return accounts.find(a => a.value === id)?.archived ? ruleArchivedName(name, locale) : name;
  };
}
