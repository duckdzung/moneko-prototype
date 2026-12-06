import type { SessionCommandResult } from '@/api/ledger-session';
import type { BudgetCommand } from '@/api/contracts';
import type { BudgetCycle } from '@/domain/budget';
import type { BudgetProgressCopy } from '@/shared/business/BudgetProgress';
import type { Locale } from '@/shared/i18n/locale';

export type BudgetScopeCopy = { label: string; all: string; selected: string };
type BudgetCopy = {
  title: string;
  pageHint: string;
  add: string;
  empty: string;
  emptyHint: string;
  otherPeriods: string;
  details: string;
  detailTitle: string;
  detailName: (name: string) => string;
  close: string;
  cardState: Record<'upcoming' | 'ended' | 'stopped' | 'repeating' | 'once', string>;
  repeatState: Record<'stopped' | 'repeating' | 'once', string>;
  edit: string;
  stop: string;
  stopConfirm: string;
  delete: string;
  deleteConfirm: string;
  history: string;
  relatedTransactions: string;
  noSpending: string;
  discard: string;
  invalidDraft: string;
  archived: string;
  missingScopeItem: (id: string) => string;
  name: string;
  limit: string;
  editPeriodHint: (start: string, end: string) => string;
  cycle: string;
  cycles: Record<BudgetCycle, string>;
  from: string;
  to: string;
  repeatEachPeriod: string;
  repeatHint: Record<'custom' | 'repeating' | 'once', string>;
  accounts: BudgetScopeCopy;
  categories: BudgetScopeCopy;
  scopeHint: string;
  save: string;
};

export const budgetCopy: Record<Locale, BudgetCopy> = {
  vi: {
    title: 'Ngân sách',
    pageHint: 'Theo dõi giới hạn chi tiêu theo kỳ.',
    add: 'Thêm ngân sách',
    empty: 'Chưa có ngân sách trong kỳ',
    emptyHint: 'Tạo ngân sách để theo dõi chi tiêu theo mục tiêu của bạn.',
    otherPeriods: 'Kỳ khác',
    details: 'Chi tiết',
    detailTitle: 'Chi tiết ngân sách',
    detailName: name => `Chi tiết ngân sách: ${name}`,
    close: 'Đóng',
    cardState: { upcoming: 'Sắp tới', ended: 'Đã kết thúc', stopped: 'Đã dừng lặp', repeating: 'Lặp lại', once: 'Một kỳ' },
    repeatState: { stopped: 'Đã dừng lặp lại', repeating: 'Lặp lại mỗi kỳ', once: 'Không lặp lại' },
    edit: 'Chỉnh sửa ngân sách',
    stop: 'Dừng lặp lại',
    stopConfirm: 'Dừng lặp lại ngân sách? Kỳ hiện tại và lịch sử vẫn được giữ.',
    delete: 'Xóa ngân sách',
    deleteConfirm: 'Xóa ngân sách và toàn bộ lịch sử các kỳ? Giao dịch và số dư không thay đổi. Không thể hoàn tác.',
    history: 'Lịch sử các kỳ',
    relatedTransactions: 'Giao dịch liên quan',
    noSpending: 'Chưa có chi tiêu trong kỳ này.',
    discard: 'Bỏ thay đổi chưa lưu?',
    invalidDraft: 'Kiểm tra tên, hạn mức nguyên VND, phạm vi và ngày của ngân sách.',
    archived: 'Đã lưu trữ',
    missingScopeItem: id => `Không còn tồn tại: ${id}`,
    name: 'Tên ngân sách',
    limit: 'Hạn mức (VND)',
    editPeriodHint: (start, end) => `Kỳ hiện tại hoặc sắp tới: ${start} – ${end}. Không thay đổi kỳ đã kết thúc. Nếu kỳ mới chồng lấn lịch sử, hãy tạo ngân sách mới.`,
    cycle: 'Chu kỳ',
    cycles: { week: 'Tuần', month: 'Tháng', year: 'Năm', custom: 'Tùy chỉnh' },
    from: 'Từ ngày',
    to: 'Đến ngày',
    repeatEachPeriod: 'Lặp lại mỗi kỳ',
    repeatHint: { custom: 'Kỳ tùy chỉnh không lặp lại.', repeating: 'Ngân sách tiếp tục lặp lại theo chu kỳ mới.', once: 'Ngân sách không tự bật lặp lại.' },
    accounts: { label: 'Tài khoản', all: 'Tất cả tài khoản', selected: 'Chọn tài khoản' },
    categories: { label: 'Danh mục', all: 'Tất cả danh mục', selected: 'Chọn danh mục' },
    scopeHint: 'Danh mục cha bao gồm danh mục con. Chỉ tính chi tiêu và phí chuyển tiền; vượt hạn mức không chặn giao dịch.',
    save: 'Lưu ngân sách',
  },
  en: {
    title: 'Budgets',
    pageHint: 'Track spending limits for each budget period.',
    add: 'Add budget',
    empty: 'No budgets for this period',
    emptyHint: 'Create a budget to track spending against your goals.',
    otherPeriods: 'Other periods',
    details: 'Details',
    detailTitle: 'Budget details',
    detailName: name => `Budget details: ${name}`,
    close: 'Close',
    cardState: { upcoming: 'Upcoming', ended: 'Ended', stopped: 'Repeating stopped', repeating: 'Repeats', once: 'One period' },
    repeatState: { stopped: 'Repeating stopped', repeating: 'Repeats each period', once: 'Does not repeat' },
    edit: 'Edit budget',
    stop: 'Stop repeating',
    stopConfirm: 'Stop this budget from repeating? The current period and its history will be kept.',
    delete: 'Delete budget',
    deleteConfirm: 'Delete this budget and its entire period history? Transactions and balances will not change. This cannot be undone.',
    history: 'Period history',
    relatedTransactions: 'Related transactions',
    noSpending: 'No spending in this period.',
    discard: 'Discard unsaved changes?',
    invalidDraft: 'Check the budget name, limit in whole VND, scope, and dates.',
    archived: 'Archived',
    missingScopeItem: id => `No longer available: ${id}`,
    name: 'Budget name',
    limit: 'Limit (VND)',
    editPeriodHint: (start, end) => `Current or upcoming period: ${start} – ${end}. Ended periods stay unchanged. If the new period overlaps a previous period, create a new budget instead.`,
    cycle: 'Cycle',
    cycles: { week: 'Week', month: 'Month', year: 'Year', custom: 'Custom' },
    from: 'Start date',
    to: 'End date',
    repeatEachPeriod: 'Repeat each period',
    repeatHint: { custom: 'Custom periods do not repeat.', repeating: 'This budget will keep repeating on the new cycle.', once: 'Changing the cycle will not make this budget repeat.' },
    accounts: { label: 'Accounts', all: 'All accounts', selected: 'Choose accounts' },
    categories: { label: 'Categories', all: 'All categories', selected: 'Choose categories' },
    scopeHint: 'Parent categories include their subcategories. Only expenses and transfer fees count. Going over the limit does not block transactions.',
    save: 'Save budget',
  },
};

export const englishBudgetProgress: BudgetProgressCopy = {
  status: { within: 'Within limit', near: 'Near limit', reached: 'Limit reached', exceeded: 'Over limit' },
  formatPercent: value => `${value.toLocaleString('en-US')}%`,
  exceeded: amount => `${amount} over`,
  remaining: amount => `${amount} remaining`,
};

export type BudgetCommandError = Extract<SessionCommandResult, { ok: false }>['error'];

// Keep the legacy/domain messages and transport contract unchanged. Only surface
// recognized reasons (or safe action copy for unknown failures) in English.
const knownErrors = new Map([
  ['Tên, hạn mức hoặc phạm vi ngân sách không hợp lệ.', 'Check the budget name, limit, and scope.'],
  ['Mã ngân sách không hợp lệ.', 'The budget ID is invalid.'],
  ['Kỳ tùy chỉnh không lặp lại.', budgetCopy.en.repeatHint.custom],
  ['Ngày tùy chỉnh không áp dụng cho chu kỳ lịch.', 'Custom dates only apply to custom periods.'],
  ['Ngày nghiệp vụ không hợp lệ.', 'The budget date could not be determined.'],
  ['Ngân sách không có kỳ.', 'This budget has no periods.'],
  ['Quá nhiều kỳ ngân sách cần xử lý.', 'There are too many budget periods to process.'],
  ['Không thể chỉnh sửa kỳ ngân sách đã kết thúc.', 'This budget period has ended and cannot be edited.'],
  ['Kỳ mới chồng lấn hoặc đứng trước kỳ đã kết thúc. Hãy tạo ngân sách mới.', 'The new period overlaps or comes before an ended period. Create a new budget instead.'],
  ['Tài khoản ngân sách không còn tồn tại.', 'A selected account no longer exists. Check the accounts in this budget.'],
  ['Chọn danh mục chi tiêu đang hoạt động.', 'Choose an active expense category.'],
  ['Dữ liệu yêu cầu không hợp lệ.', budgetCopy.en.invalidDraft],
]);

const actionErrors: Record<BudgetCommand['action'], string> = {
  create: 'Could not add the budget. Check the details and try again.',
  edit: 'Could not save the budget. Check the details and try again.',
  stop: 'Could not stop this budget from repeating. Try again.',
  delete: 'Could not delete the budget. Try again.',
};

export function budgetErrorMessage(locale: Locale, action: BudgetCommand['action'], error: BudgetCommandError): string {
  if (locale === 'vi') return error.message;
  switch (error.code) {
    case 'RECONCILIATION_REQUIRED': return 'The result is unknown. Reconcile your data before continuing.';
    case 'BUSY': return 'Another action is in progress. Try again once it finishes.';
    case 'NOT_FOUND': return 'This budget no longer exists.';
    case 'CONFLICT': return 'This budget ID is already in use.';
    default: return knownErrors.get(error.message) ?? actionErrors[action];
  }
}
