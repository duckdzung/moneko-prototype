import type { Locale } from '@/shared/i18n/locale';
import type { SessionCommandResult } from '@/api/ledger-session';
import { precisionError } from '@/components/accounts/account-utils';
import en from './locales/en.json';
import vi from './locales/vi.json';

export type TransactionSaveOutcome = 'transaction-saved' | 'transaction-updated';

export const transactionSaveMessages = {
  vi: vi.saveMessages,
  en: en.saveMessages,
} satisfies Record<Locale, Record<TransactionSaveOutcome, string>>;

function createTransactionCopy(messages: typeof vi.form) {
  return {
    ...messages,
    totalDebit: (amount: string) => messages.totalDebit.replace(/\{amount\}/g, () => amount),
    negativeBalance: (amount: string) => messages.negativeBalance.replace(/\{amount\}/g, () => amount),
    category: {
      ...messages.category,
      expand: (name: string) => messages.category.expand.replace(/\{name\}/g, () => name),
      collapse: (name: string) => messages.category.collapse.replace(/\{name\}/g, () => name),
    },
  };
}

export const transactionCopy = {
  vi: createTransactionCopy(vi.form),
  en: createTransactionCopy(en.form),
} satisfies Record<Locale, object>;

const englishMonth = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' });

function createHistoryCopy(messages: typeof vi.history, locale: Locale) {
  return {
    ...messages,
    month: (month: number) => {
      const monthLabel = locale === 'vi' ? String(month) : englishMonth.format(Date.UTC(2000, month - 1, 1));
      return messages.month.replace(/\{month\}/g, () => monthLabel);
    },
    monthYear: (month: string, year: string) => messages.monthYear
      .replace(/\{month\}|\{year\}/g, token => token === '{month}' ? month : year),
    activeFilters: (count: number) => messages.activeFilters[count === 1 ? 'one' : 'other']
      .replace(/\{count\}/g, () => String(count)),
    count: (count: number) => messages.count[count === 1 ? 'one' : 'other']
      .replace(/\{count\}/g, () => String(count)),
  };
}

export const historyCopy = {
  vi: createHistoryCopy(vi.history, 'vi'),
  en: createHistoryCopy(en.history, 'en'),
} satisfies Record<Locale, ReturnType<typeof createHistoryCopy>>;

type ErrorCode = Extract<SessionCommandResult, { ok: false }>['error']['code'];
export type TransactionFormError = { message: string; code?: ErrorCode };
type TransactionDeleteError = Extract<SessionCommandResult, { ok: false }>['error'];
export type TransactionDeleteFeedback =
  | { kind: 'transaction-deleted'; adjustment: boolean }
  | { kind: 'transaction-delete-error'; error: TransactionDeleteError };

export function transactionDeleteMessage(locale: Locale, feedback: TransactionDeleteFeedback): string {
  if (feedback.kind === 'transaction-deleted') {
    const { deleted, adjustmentDeleted } = historyCopy[locale].detail;
    return feedback.adjustment ? adjustmentDeleted : deleted;
  }
  const { code, message } = feedback.error;
  if (locale === 'vi') return message;
  if (code === 'NOT_FOUND') return en.errors.delete.notFound;
  if (code === 'RECONCILIATION_REQUIRED') return en.errors.reconciliationRequired;
  if (code === 'BUSY') return en.errors.busy;
  if (message === 'Khôi phục tài khoản trước khi xóa giao dịch.') return en.errors.delete.restoreAccount;
  return en.errors.delete.fallback;
}

// The legacy validators return Vietnamese strings. Translate known results at
// the form boundary rather than changing validation or the wire contract.
const knownErrors = new Map([
  ['Không thể chỉnh sửa giao dịch gốc.', en.errors.known.originalNotEditable],
  ['Loại giao dịch không hợp lệ.', en.errors.known.invalidType],
  ['Nhập số tiền nguyên lớn hơn 0.', transactionCopy.en.amountError],
  ['Chọn ngày giao dịch hợp lệ.', en.errors.known.invalidDate],
  ['Chọn tài khoản đang hoạt động.', en.errors.known.invalidAccount],
  ['Chọn tài khoản đích đang hoạt động và khác nguồn.', en.errors.known.invalidTarget],
  ['Phí chuyển tiền không hợp lệ.', en.errors.known.invalidFee],
  ['Chọn danh mục phí đang hoạt động.', en.errors.known.invalidFeeCategory],
  ['Chọn danh mục phù hợp.', en.errors.known.invalidCategory],
  ['Dữ liệu yêu cầu không hợp lệ.', en.errors.known.invalidDraft],
  [precisionError, en.errors.known.unsafeAmount],
]);

export function transactionErrorMessage(locale: Locale, { message, code }: TransactionFormError): string {
  if (locale === 'vi') return message;
  if (code === 'RECONCILIATION_REQUIRED') return en.errors.reconciliationRequired;
  if (code === 'BUSY') return en.errors.busy;
  if (code === 'NOT_FOUND') return en.errors.save.notFound;
  if (code === 'CONFLICT') return en.errors.save.conflict;
  return knownErrors.get(message) ?? en.errors.save.fallback;
}
