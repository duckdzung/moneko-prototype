// Draft v1 mock API. No UI values or transport dependency.
import type { CategoryRecord } from '../components/categories/category-utils.js';
import type { AccountType } from '../components/accounts/account-utils.js';
import type { Occurrence, Rule } from '../components/recurring/recurring-utils.js';
import type { BudgetConfiguration, BudgetDraft, BudgetSeries, BudgetSchedule } from '../domain/budget-lifecycle.js';

export const API_VERSION = 'v1' as const;
export const API_PATHS = { snapshot: '/api/v1/ledger', commands: '/api/v1/ledger/commands' } as const;
export type AccountDto = { id: string; serial: number; label: string; type: AccountType; openingBalance: number; icon: string; tone: string; note: string; archived?: boolean };
export type AccountDraft = Pick<AccountDto, 'label' | 'type' | 'openingBalance' | 'icon' | 'tone' | 'note'>;
export type CategoryDto = CategoryRecord;
export type TransactionKind = 'expense' | 'income' | 'transfer';
export type TransactionInput = { kind: TransactionKind; amount: number; account: string; target: string; category: string; date: string; fee: number; feeCategory: string; note: string };
export type TransactionDto = { id: string; name: string; kind: TransactionKind | 'adjustment'; account: string; amount: number; date: string; icon: string; note?: string; categoryId?: string; source?: string; target?: string; fee?: number; feeCategoryId?: string };
export type RuleInput = Omit<TransactionInput, 'date'> & { id: string; interval: number; unit: 'day' | 'week' | 'month' | 'year'; start: string; end: string };
export type RuleDto = RuleInput & { status: Rule['status']; next: string; generated: Occurrence[] };
export type CategoryCommand =
  | { action: 'save'; record: CategoryDto }
  | { action: 'move'; id: string; parentId: string }
  | { action: 'reorder'; id: string; targetId: string }
  | { action: 'archive' | 'restore' | 'delete'; id: string };
export type RuleCommand =
  | { type: 'create'; rule: RuleInput; selected: string[] }
  | { type: 'edit'; rule: RuleInput }
  | { type: 'pause' | 'resume' | 'delete'; id: string };
export type BudgetCommand =
  | { action: 'create'; id: string; draft: BudgetDraft }
  | { action: 'edit'; id: string; config: BudgetConfiguration; schedule?: BudgetSchedule }
  | { action: 'stop' | 'delete'; id: string };
export type LedgerCommand =
  | { type: 'account.save'; id?: string; draft: AccountDraft }
  | { type: 'account.action'; id: string; action: 'archive' | 'restore' | 'delete' }
  | { type: 'category.change'; change: CategoryCommand }
  | { type: 'transaction.save'; id: string; originalId?: string; draft: TransactionInput }
  | { type: 'transaction.delete'; id: string }
  | { type: 'adjustment.save'; id: string; originalId?: string; account: string; delta: number; note: string }
  | { type: 'rule.action'; action: RuleCommand }
  | { type: 'budget.action'; change: BudgetCommand }
  | { type: 'recurring.sync' };
export type ApiError = { code: 'INVALID_BODY' | 'VALIDATION_FAILED' | 'NOT_FOUND' | 'CONFLICT'; message: string; fieldErrors?: Record<string, string> };
export type LedgerSnapshot = {
  version: typeof API_VERSION; revision: number; businessDay: string;
  accounts: AccountDto[]; categories: CategoryDto[]; transactions: TransactionDto[]; rules: RuleDto[];
  budgets: BudgetSeries[];
  recurringErrors: { id: string; message: string }[];
  balances: Record<string, number>; totals: { income: number; expense: number };
};
export type CommandResult = { ok: true; data: LedgerSnapshot; accountId?: string } | { ok: false; error: ApiError };
