import type { SessionCommandResult } from '@/api/ledger-session';
import type { Locale } from '@/shared/i18n/locale';
import { englishMoney, money, signedMoney } from '@/shared/business/money';
import { precisionError } from './account-utils';
import en from './locales/en.json';
import vi from './locales/vi.json';

export const accountCopy = { vi, en } satisfies Record<Locale, typeof vi>;

export const accountCountMessage = (messages: { one: string; other: string }, count: number) =>
  accountCountPlaceholder(messages[count === 1 ? 'one' : 'other'], count);

export const accountCountPlaceholder = (message: string, count: number) => message.replace('{count}', String(count));

export const accountAmount = (locale: Locale) => locale === 'en' ? englishMoney : money;
export const accountSignedAmount = (locale: Locale, amount: number) => locale === 'vi' ? signedMoney(amount)
  : (amount > 0 ? '+' : amount < 0 ? '−' : '') + englishMoney(Math.abs(amount));

type AccountCommandError = Extract<SessionCommandResult, { ok: false }>['error'];
export type AccountSaveError = AccountCommandError | { key: 'invalidAdjustment' };
export type AccountNotice =
  | { kind: 'account-success'; outcome: keyof typeof vi.success }
  | { kind: 'account-action-error'; error: AccountCommandError };

const blockKeys = ['archiveNonzero', 'archiveActiveRules', 'deleteTransactions', 'deleteRules'] as const;
const [budgetPrefix, budgetSuffix] = vi.errors.blocks.deleteBudgets.split('{names}');

// Legacy account rules expose reasons as Vietnamese strings. Match only the
// fixed messages and the exact budget wrapper, keeping any budget names intact.
function englishActionReason(reason: string): string | undefined {
  const key = blockKeys.find(key => vi.errors.blocks[key] === reason);
  if (key) return en.errors.blocks[key];
  if (reason.startsWith(budgetPrefix) && reason.endsWith(budgetSuffix)) {
    const names = reason.slice(budgetPrefix.length, -budgetSuffix.length);
    return en.errors.blocks.deleteBudgets.replace('{names}', () => names);
  }
}

export function accountActionBlockMessage(locale: Locale, reason: string): string {
  return locale === 'vi' ? reason : englishActionReason(reason) ?? en.errors.blocks.fallback;
}

const commandErrorKeys = {
  INVALID_BODY: 'invalidBody',
  NOT_FOUND: 'notFound',
  CONFLICT: 'conflict',
  BUSY: 'busy',
  RECONCILIATION_REQUIRED: 'reconciliationRequired',
  TRANSPORT: 'transport',
} as const satisfies Record<Exclude<AccountCommandError['code'], 'VALIDATION_FAILED'>, keyof typeof vi.errors>;

const validationErrors = new Map([
  [vi.errors.invalidAdjustment, en.errors.invalidAdjustment],
  [vi.errors.invalidOriginalAdjustment, en.errors.invalidOriginalAdjustment],
  [vi.errors.restoreToEdit, en.errors.restoreToEdit],
  [vi.errors.openingLocked, en.errors.openingLocked],
  [vi.errors.invalidStatus, en.errors.invalidStatus],
  [precisionError, en.errors.unsafeLedger],
]);

function accountCommandMessage(locale: Locale, error: AccountCommandError, context: 'save' | 'action') {
  if (locale === 'vi') return error.message;
  if (error.code !== 'VALIDATION_FAILED') return en.errors[commandErrorKeys[error.code]];
  return validationErrors.get(error.message) ?? englishActionReason(error.message)
    ?? (context === 'save' ? en.errors.saveFallback : en.errors.actionFallback);
}

export function accountSaveErrorMessage(locale: Locale, error: AccountSaveError) {
  return 'key' in error ? accountCopy[locale].errors[error.key] : accountCommandMessage(locale, error, 'save');
}

export function accountNoticeMessage(locale: Locale, notice: AccountNotice): string {
  return notice.kind === 'account-success' ? accountCopy[locale].success[notice.outcome]
    : accountCommandMessage(locale, notice.error, 'action');
}
