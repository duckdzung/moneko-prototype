import type { SessionCommandResult } from '@/api/ledger-session';
import type { BudgetCommand } from '@/api/contracts';
import type { BudgetCycle } from '@/domain/budget';
import type { Locale } from '@/shared/i18n/locale';
import en from './locales/en.json';
import vi from './locales/vi.json';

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

function createBudgetCopy(messages: typeof vi.copy): BudgetCopy {
  return {
    ...messages,
    detailName: name => messages.detailName.replace(/\{name\}/g, () => name),
    missingScopeItem: id => messages.missingScopeItem.replace(/\{id\}/g, () => id),
    editPeriodHint: (start, end) => messages.editPeriodHint.replace(/\{start\}|\{end\}/g, token => token === '{start}' ? start : end),
  };
}

export const budgetCopy: Record<Locale, BudgetCopy> = {
  vi: createBudgetCopy(vi.copy),
  en: createBudgetCopy(en.copy),
};

export type BudgetCommandError = Extract<SessionCommandResult, { ok: false }>['error'];

// Keep the legacy/domain messages and transport contract unchanged. Only surface
// recognized reasons (or safe action copy for unknown failures) in English.
const knownErrors = new Map([
  ['Tên, hạn mức hoặc phạm vi ngân sách không hợp lệ.', en.errors.known.invalidDetails],
  ['Mã ngân sách không hợp lệ.', en.errors.known.invalidId],
  ['Kỳ tùy chỉnh không lặp lại.', budgetCopy.en.repeatHint.custom],
  ['Ngày tùy chỉnh không áp dụng cho chu kỳ lịch.', en.errors.known.customDates],
  ['Ngày nghiệp vụ không hợp lệ.', en.errors.known.invalidBusinessDay],
  ['Ngân sách không có kỳ.', en.errors.known.missingPeriods],
  ['Quá nhiều kỳ ngân sách cần xử lý.', en.errors.known.tooManyPeriods],
  ['Không thể chỉnh sửa kỳ ngân sách đã kết thúc.', en.errors.known.periodEnded],
  ['Kỳ mới chồng lấn hoặc đứng trước kỳ đã kết thúc. Hãy tạo ngân sách mới.', en.errors.known.overlappingPeriod],
  ['Tài khoản ngân sách không còn tồn tại.', en.errors.known.missingAccount],
  ['Chọn danh mục chi tiêu đang hoạt động.', en.errors.known.invalidCategory],
  ['Dữ liệu yêu cầu không hợp lệ.', budgetCopy.en.invalidDraft],
]);

const actionErrors: Record<BudgetCommand['action'], string> = en.errors.action;

export function budgetErrorMessage(locale: Locale, action: BudgetCommand['action'], error: BudgetCommandError): string {
  if (locale === 'vi') return error.message;
  switch (error.code) {
    case 'RECONCILIATION_REQUIRED': return en.errors.code.reconciliationRequired;
    case 'BUSY': return en.errors.code.busy;
    case 'NOT_FOUND': return en.errors.code.notFound;
    case 'CONFLICT': return en.errors.code.conflict;
    default: return knownErrors.get(error.message) ?? actionErrors[action];
  }
}
