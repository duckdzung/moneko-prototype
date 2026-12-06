import type { Locale } from '@/shared/i18n/locale';
import type { SessionCommandResult } from '@/api/ledger-session';
import { precisionError } from '@/components/accounts/account-utils';

export type TransactionSaveOutcome = 'transaction-saved' | 'transaction-updated';

export const transactionSaveMessages = {
  vi: {
    'transaction-saved': 'Đã lưu giao dịch mẫu',
    'transaction-updated': 'Đã cập nhật giao dịch mẫu',
  },
  en: {
    'transaction-saved': 'Sample transaction saved',
    'transaction-updated': 'Sample transaction updated',
  },
} satisfies Record<Locale, Record<TransactionSaveOutcome, string>>;

export const transactionCopy = {
  vi: {
    titles: { create: 'Thêm giao dịch', edit: 'Chỉnh sửa giao dịch', duplicate: 'Sao chép giao dịch' },
    close: 'Đóng',
    type: 'Loại giao dịch',
    types: { expense: 'Chi tiêu', income: 'Thu nhập', transfer: 'Chuyển khoản' },
    transferNeedsAccounts: 'Chuyển khoản cần ít nhất 2 tài khoản hoạt động.',
    amount: 'Số tiền',
    amountError: 'Nhập số tiền nguyên lớn hơn 0.',
    account: 'Tài khoản',
    source: 'Tài khoản nguồn',
    target: 'Tài khoản đích',
    accountPlaceholder: 'Chọn tài khoản',
    noSuitableAccount: 'Không có tài khoản phù hợp',
    fee: 'Phí chuyển tiền (không bắt buộc)',
    feeCategory: 'Danh mục phí',
    totalDebit: (amount: string) => `Tổng tiền trừ nguồn: ${amount}`,
    category: {
      label: 'Danh mục',
      placeholder: 'Chọn danh mục',
      search: 'Tìm danh mục',
      searchPlaceholder: 'Tìm danh mục...',
      clearSearch: 'Xóa tìm kiếm',
      noResults: 'Không tìm thấy danh mục.',
      noActive: 'Chưa có danh mục đang hoạt động.',
      archived: 'Đã lưu trữ',
      expense: 'Chi tiêu',
      income: 'Thu nhập',
      expand: (name: string) => `Mở rộng ${name}`,
      collapse: (name: string) => `Thu gọn ${name}`,
    },
    recent: 'Sử dụng gần đây',
    negativeBalance: (amount: string) => `Số dư hiện tại ${amount}. Giao dịch có thể làm số dư âm, bạn vẫn có thể lưu.`,
    date: 'Ngày giao dịch',
    today: 'Hôm nay',
    yesterday: 'Hôm qua',
    note: 'Ghi chú (không bắt buộc)',
    saving: 'Đang lưu…',
    save: 'Lưu giao dịch',
    discard: 'Bỏ thay đổi chưa lưu?',
  },
  en: {
    titles: { create: 'Add transaction', edit: 'Edit transaction', duplicate: 'Duplicate transaction' },
    close: 'Close',
    type: 'Transaction type',
    types: { expense: 'Expense', income: 'Income', transfer: 'Transfer' },
    transferNeedsAccounts: 'Transfers need at least two active accounts.',
    amount: 'Amount',
    amountError: 'Enter a whole amount greater than 0.',
    account: 'Account',
    source: 'From account',
    target: 'To account',
    accountPlaceholder: 'Choose an account',
    noSuitableAccount: 'No eligible accounts',
    fee: 'Transfer fee (optional)',
    feeCategory: 'Fee category',
    totalDebit: (amount: string) => `Total debited from source: ${amount}`,
    category: {
      label: 'Category',
      placeholder: 'Choose a category',
      search: 'Search categories',
      searchPlaceholder: 'Search categories…',
      clearSearch: 'Clear search',
      noResults: 'No categories found.',
      noActive: 'There are no active categories yet.',
      archived: 'Archived',
      expense: 'Expense',
      income: 'Income',
      expand: (name: string) => `Expand ${name}`,
      collapse: (name: string) => `Collapse ${name}`,
    },
    recent: 'Recently used',
    negativeBalance: (amount: string) => `Current balance: ${amount}. You can still save this transaction, but it may leave the account with a negative balance.`,
    date: 'Transaction date',
    today: 'Today',
    yesterday: 'Yesterday',
    note: 'Note (optional)',
    saving: 'Saving…',
    save: 'Save transaction',
    discard: 'Discard unsaved changes?',
  },
} satisfies Record<Locale, object>;

type ErrorCode = Extract<SessionCommandResult, { ok: false }>['error']['code'];
export type TransactionFormError = { message: string; code?: ErrorCode };

// The legacy validators return Vietnamese strings. Translate known results at
// the form boundary rather than changing validation or the wire contract.
const knownErrors = new Map([
  ['Không thể chỉnh sửa giao dịch gốc.', 'The original transaction cannot be edited.'],
  ['Loại giao dịch không hợp lệ.', 'Choose a valid transaction type.'],
  [transactionCopy.vi.amountError, transactionCopy.en.amountError],
  ['Chọn ngày giao dịch hợp lệ.', 'Choose a valid transaction date.'],
  ['Chọn tài khoản đang hoạt động.', 'Choose an active account.'],
  ['Chọn tài khoản đích đang hoạt động và khác nguồn.', 'Choose an active destination account that differs from the source.'],
  ['Phí chuyển tiền không hợp lệ.', 'Enter a valid transfer fee.'],
  ['Chọn danh mục phí đang hoạt động.', 'Choose an active fee category.'],
  ['Chọn danh mục phù hợp.', 'Choose a category that matches the transaction type.'],
  ['Dữ liệu yêu cầu không hợp lệ.', 'Check the transaction details and try again.'],
  [precisionError, "This exceeds the prototype's safe limit for whole VND amounts. Reduce the amount."],
]);

export function transactionErrorMessage(locale: Locale, { message, code }: TransactionFormError): string {
  if (locale === 'vi') return message;
  if (code === 'RECONCILIATION_REQUIRED') return 'The result is unknown. Reconcile the data before continuing.';
  if (code === 'BUSY') return 'Another action is in progress. Try again once it finishes.';
  if (code === 'NOT_FOUND') return 'The original transaction no longer exists. Close the form and check your transactions.';
  if (code === 'CONFLICT') return 'The transaction ID is already in use or reserved.';
  return knownErrors.get(message) ?? 'Could not save the transaction. Check the details and try again.';
}
