// DUC-9: pure calendar and spending projection over confirmed ledger DTOs.
// No browser state, clock reads, mutation, persistence or native/runtime dependency.
import { validDate } from '../components/transactions/transaction-utils.js';
import { categoryMatches } from '../components/categories/category-utils.js';
import type { CategoryRecord } from '../components/categories/category-utils.js';
import type { TransactionDto } from '../api/contracts.js';

export type BudgetScope = { mode: 'all' } | { mode: 'selected'; ids: readonly string[] };
export type BudgetCycle = 'week' | 'month' | 'year' | 'custom';
export type BudgetPeriod = { start: string; end: string };
export type BudgetStatus = 'within' | 'near' | 'reached' | 'exceeded';
export type BudgetFilter = { accounts: BudgetScope; categories: BudgetScope };
export type BudgetProjection = {
  spent: number; remaining: number; exceeded: number;
  percent: number; status: BudgetStatus; transactionIds: string[];
};

const dateAt = (day: string) => new Date(day + 'T00:00:00Z');
const dateString = (date: Date): string => {
  const iso = date.toISOString().slice(0, 10);
  if (!validDate(iso)) throw new RangeError('Budget date outside supported calendar');
  return iso;
};
function shiftDay(day: string, offset: number): string {
  const date = dateAt(day);
  date.setUTCDate(date.getUTCDate() + offset);
  return dateString(date);
}
function monthStart(day: string): string { return day.slice(0, 7) + '-01'; }
function nextMonthStart(day: string): string {
  const date = dateAt(monthStart(day));
  date.setUTCMonth(date.getUTCMonth() + 1);
  return dateString(date);
}
export function budgetPeriod(cycle: BudgetCycle, businessDay: string, custom?: BudgetPeriod): BudgetPeriod {
  if (!validDate(businessDay)) throw new RangeError('Invalid business day');
  switch (cycle) {
    case 'week': {
      const offset = (dateAt(businessDay).getUTCDay() + 6) % 7;
      const start = shiftDay(businessDay, -offset);
      return {start, end: shiftDay(start, 6)};
    }
    case 'month': {
      const start = monthStart(businessDay);
      const date = dateAt(start);
      date.setUTCMonth(date.getUTCMonth() + 1, 0);
      return {start, end: dateString(date)};
    }
    case 'year': return {start: businessDay.slice(0, 4) + '-01-01', end: businessDay.slice(0, 4) + '-12-31'};
    case 'custom': {
      if (!custom || !validDate(custom.start) || !validDate(custom.end) || custom.end < custom.start) {
        throw new RangeError('Invalid custom budget period');
      }
      return {start:custom.start,end:custom.end};
    }
  }
}
// Adjacent calendar period, not a lifecycle scheduler; stop/edit/history handled
// by the later ledger command slice. A custom period is never repeatable.
export function nextBudgetPeriod(cycle: Exclude<BudgetCycle, 'custom'>, period: BudgetPeriod): BudgetPeriod {
  if (!validDate(period.start) || !validDate(period.end)) throw new RangeError('Invalid budget period');
  const expected = budgetPeriod(cycle, period.start);
  if (expected.start !== period.start || expected.end !== period.end) throw new RangeError('Noncanonical budget period');
  const start = cycle === 'month' ? nextMonthStart(period.start) : shiftDay(period.end, 1);
  return budgetPeriod(cycle, start);
}
export function validateBudgetFilter(filter: BudgetFilter): string {
  for (const scope of [filter.accounts,filter.categories]) {
    if (scope.mode === 'selected' && (!scope.ids.length || scope.ids.some(id=>!id.trim()) || new Set(scope.ids).size!==scope.ids.length)) {
      return 'Chọn phạm vi ngân sách hợp lệ.';
    }
  }
  return '';
}
export function budgetStatus(spent: number, limit: number): BudgetStatus {
  if (!Number.isSafeInteger(spent) || spent < 0 || !Number.isSafeInteger(limit) || limit <= 0) throw new RangeError('Invalid budget amount');
  // BigInt comparisons avoid overflow/rounding at exact 80% and 100% VND boundaries.
  if (spent > limit) return 'exceeded';
  if (spent === limit) return 'reached';
  return BigInt(spent)*5n >= BigInt(limit)*4n ? 'near' : 'within';
}
export function budgetContribution(row: TransactionDto, filter: BudgetFilter, categories: CategoryRecord[]): number {
  if (row.kind !== 'expense' && row.kind !== 'transfer') return 0;
  const account = row.kind === 'transfer' ? row.source ?? row.account : row.account;
  if (filter.accounts.mode==='selected' && !filter.accounts.ids.includes(account)) return 0;
  const category = row.kind === 'transfer' ? row.feeCategoryId : row.categoryId;
  if (filter.categories.mode==='selected' && !filter.categories.ids.some(id=>categoryMatches(categories,category,id))) return 0;
  // Each transaction contributes at most once regardless of overlapping selected parent/child IDs.
  const amount = row.kind === 'transfer' ? row.fee ?? 0 : Math.abs(row.amount);
  if (!Number.isSafeInteger(amount) || amount < 0) throw new RangeError('Invalid expense amount');
  return amount;
}
export function projectBudget(limit: number, period: BudgetPeriod, filter: BudgetFilter, rows: readonly TransactionDto[], categories: CategoryRecord[]): BudgetProjection {
  if (!Number.isSafeInteger(limit) || limit <= 0 || !validDate(period.start) || !validDate(period.end) || period.end < period.start || validateBudgetFilter(filter)) {
    throw new RangeError('Invalid budget projection inputs');
  }
  let spent = 0;
  const transactionIds: string[] = [];
  for (const row of rows) {
    if (!validDate(row.date)) throw new RangeError('Invalid ledger transaction date');
    if (row.date < period.start || row.date > period.end) continue;
    const contribution = budgetContribution(row, filter, categories);
    if (!contribution) continue;
    if (contribution > Number.MAX_SAFE_INTEGER-spent) throw new RangeError('Budget total outside safe integer VND');
    spent += contribution;
    transactionIds.push(row.id);
  }
  return {
    spent, remaining:Math.max(0,limit-spent), exceeded:Math.max(0,spent-limit),
    percent:spent/limit*100, status:budgetStatus(spent,limit), transactionIds
  };
}
