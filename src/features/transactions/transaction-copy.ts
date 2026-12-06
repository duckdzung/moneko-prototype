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

const viHistoryCopy = {
  history: 'Lịch sử',
  recurring: 'Định kỳ',
  all: 'Tất cả',
  adjustment: 'Điều chỉnh',
  spending: 'Chi tiêu',
  month: (month: number) => `Tháng ${month}`,
  monthYear: (month: string, year: string) => `${month}, ${year}`,
  chooseMonth: 'Chọn tháng và năm',
  previousMonth: 'Tháng trước',
  nextMonth: 'Tháng sau',
  previousYear: 'Năm trước',
  nextYear: 'Năm sau',
  currentMonth: 'Tháng hiện tại',
  search: 'Tìm ghi chú',
  searchPlaceholder: 'Tìm ghi chú...',
  filter: 'Bộ lọc',
  activeFilters: (count: number) => `Bộ lọc, ${count} điều kiện`,
  filterDialog: 'Bộ lọc giao dịch',
  closeFilter: 'Đóng bộ lọc',
  period: 'Thời gian',
  viewedMonth: 'Theo tháng đang xem',
  customRange: 'Khoảng ngày tùy chỉnh',
  from: 'Từ ngày',
  to: 'Đến ngày',
  invalidRange: 'Chọn khoảng ngày hợp lệ.',
  allAccounts: 'Tất cả tài khoản',
  categoryTypes: 'Chi tiêu hoặc thu nhập',
  allCategories: 'Tất cả danh mục',
  parentCategoryHint: 'Chọn danh mục cha bao gồm các danh mục con.',
  reset: 'Đặt lại',
  apply: 'Áp dụng',
  rangeChip: 'Khoảng tùy chỉnh',
  clearFilters: 'Xóa bộ lọc',
  count: (count: number) => `${count} giao dịch`,
  list: 'Danh sách giao dịch',
  noResults: 'Không tìm thấy giao dịch',
  noResultsHint: 'Thử thay đổi điều kiện tìm kiếm hoặc bộ lọc.',
  empty: 'Chưa có giao dịch trong kỳ',
  emptyHint: 'Thêm giao dịch hoặc chọn khoảng thời gian khác.',
  clearFiltersAndSearch: 'Xóa bộ lọc và tìm kiếm',
  detail: {
    title: 'Chi tiết giao dịch',
    close: 'Đóng chi tiết',
    fee: 'Phí chuyển tiền',
    note: 'Ghi chú',
    readOnly: 'Giao dịch chỉ đọc. Khôi phục tất cả tài khoản liên quan trước khi chỉnh sửa hoặc xóa.',
    duplicateHint: 'Chọn lại tài khoản đang hoạt động trong bản sao.',
    edit: 'Chỉnh sửa',
    duplicate: 'Sao chép',
    delete: 'Xóa giao dịch',
    confirmTitle: 'Xóa giao dịch này?',
    confirmAdjustment: 'Khoản chênh lệch sẽ được hoàn tác khỏi số dư. Không ảnh hưởng thu chi hoặc ngân sách. Không thể hoàn tác thao tác xóa.',
    confirmTransaction: 'Số dư và tổng thu chi sẽ được tính lại. Không thể hoàn tác.',
    cancel: 'Hủy',
    confirm: 'Xác nhận xóa',
    deleted: 'Đã xóa giao dịch mẫu',
    adjustmentDeleted: 'Đã xóa điều chỉnh số dư',
  },
};

const englishMonth = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' });

export const historyCopy = {
  vi: viHistoryCopy,
  en: {
    history: 'History',
    recurring: 'Recurring',
    all: 'All',
    adjustment: 'Adjustment',
    spending: 'Spending',
    month: (month: number) => englishMonth.format(Date.UTC(2000, month - 1, 1)),
    monthYear: (month: string, year: string) => `${month} ${year}`,
    chooseMonth: 'Choose month and year',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    previousYear: 'Previous year',
    nextYear: 'Next year',
    currentMonth: 'Current month',
    search: 'Search notes',
    searchPlaceholder: 'Search notes…',
    filter: 'Filters',
    activeFilters: (count: number) => `Filters, ${count} ${count === 1 ? 'condition' : 'conditions'}`,
    filterDialog: 'Transaction filters',
    closeFilter: 'Close filters',
    period: 'Date range',
    viewedMonth: 'Selected month',
    customRange: 'Custom date range',
    from: 'From date',
    to: 'To date',
    invalidRange: 'Choose a valid date range.',
    allAccounts: 'All accounts',
    categoryTypes: 'Expense or income',
    allCategories: 'All categories',
    parentCategoryHint: 'Selecting a parent category includes its subcategories.',
    reset: 'Reset',
    apply: 'Apply',
    rangeChip: 'Custom range',
    clearFilters: 'Clear filters',
    count: (count: number) => `${count} ${count === 1 ? 'transaction' : 'transactions'}`,
    list: 'Transaction list',
    noResults: 'No matching transactions',
    noResultsHint: 'Try changing your search or filters.',
    empty: 'No transactions in this period',
    emptyHint: 'Add a transaction or choose a different date range.',
    clearFiltersAndSearch: 'Clear filters and search',
    detail: {
      title: 'Transaction details',
      close: 'Close details',
      fee: 'Transfer fee',
      note: 'Note',
      readOnly: 'This transaction is read-only. Restore all related accounts before editing or deleting it.',
      duplicateHint: 'Choose active accounts for the copy.',
      edit: 'Edit',
      duplicate: 'Duplicate',
      delete: 'Delete transaction',
      confirmTitle: 'Delete this transaction?',
      confirmAdjustment: 'This adjustment will be reversed in your balance. Income, spending, and budgets will not change. Deletion cannot be undone.',
      confirmTransaction: 'Balances and totals for income and spending will be recalculated. This cannot be undone.',
      cancel: 'Cancel',
      confirm: 'Confirm deletion',
      deleted: 'Sample transaction deleted',
      adjustmentDeleted: 'Balance adjustment deleted',
    },
  },
} satisfies Record<Locale, typeof viHistoryCopy>;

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
  if (code === 'NOT_FOUND') return 'This transaction no longer exists.';
  if (code === 'RECONCILIATION_REQUIRED') return 'The result is unknown. Reconcile the data before continuing.';
  if (code === 'BUSY') return 'Another action is in progress. Try again once it finishes.';
  if (message === 'Khôi phục tài khoản trước khi xóa giao dịch.') return 'Restore the account before deleting this transaction.';
  return 'Could not delete this transaction.';
}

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
