import type { AccountDto } from '@/api/contracts';
import { getAccountDirectory } from '@/components/accounts/account-utils';
import type { ReportGranularity, ReportPeriod } from '@/domain/reports';
import { money, prettyDate, signedMoney } from '@/shared/business/money';
import type { Locale } from '@/shared/i18n/locale';

export const reportCopy = {
  vi: {
    insights: 'Phân tích',
    budgets: 'Ngân sách',
    reports: 'Báo cáo',
    reportName: 'Báo cáo tài chính',
    intro: 'Hiểu thu chi và biến động số dư theo thời gian.',
    filters: 'Bộ lọc báo cáo',
    period: 'Thời gian',
    periods: { week: 'Tuần này', month: 'Tháng này', year: 'Năm nay', custom: 'Tùy chỉnh' },
    accounts: 'Tài khoản',
    allAccounts: 'Tất cả tài khoản',
    selectAccounts: 'Chọn tài khoản',
    startDate: 'Từ ngày',
    endDate: 'Đến ngày',
    chooseAccounts: 'Chọn một hoặc nhiều tài khoản',
    missingAccount: 'Tài khoản không còn tồn tại:',
    noAccounts: 'Chưa có tài khoản.',
    reportPeriod: 'Kỳ báo cáo:',
    inclusiveEnd: 'Bao gồm ngày kết thúc',
    cashFlowPeriod: 'Thu chi trong kỳ',
    cashFlowSummary: 'Thu chi',
    income: 'Thu nhập',
    expense: 'Chi tiêu',
    net: 'Chênh lệch thu chi',
    cashFlowEmpty: 'Chưa có thu chi trong kỳ.',
    cashFlowHint: 'Chi tiêu bao gồm phí chuyển tiền, không bao gồm khoản điều chỉnh số dư.',
    categoryBreakdown: 'Cơ cấu danh mục',
    breakdownType: 'Loại cơ cấu',
    allCategories: 'Tất cả danh mục',
    viewTransactions: 'Xem giao dịch',
    categoriesEmpty: 'Chưa có dữ liệu danh mục trong kỳ.',
    category: 'Danh mục',
    uncategorized: 'Chưa phân loại',
    direct: 'Trực tiếp',
    archived: 'Đã lưu trữ',
    cashFlowOverTime: 'Dòng tiền theo thời gian',
    cashFlow: 'Dòng tiền',
    balanceTrends: 'Biến động số dư',
    periodStart: 'Đầu kỳ',
    periodEnd: 'Cuối kỳ',
    balanceOnDay: (date: string) => `Số dư theo ngày ${date}`,
    currentBalance: 'Số dư hiện tại',
    balanceHint: 'Số dư hiện tại gồm cả giao dịch tương lai đã ghi nhận. Số dư theo ngày chỉ tính đến hết ngày đó. Số dư ban đầu và điều chỉnh được tính vào báo cáo này.',
    bucketClosingBalance: 'Số dư cuối mốc',
    chartScale: 'Thang đo:',
    chartHint: 'Chọn một mốc để xem giao dịch.',
    flowChart: 'Biểu đồ dòng tiền',
    balanceChart: 'Biểu đồ số dư',
    prev: 'Trước',
    next: 'Sau',
    pointHint: 'Số dưới mỗi mốc là chênh lệch thu chi.',
    drillName: 'Giao dịch báo cáo',
    close: 'Đóng',
    selectedAccounts: (count: number) => `${count} tài khoản đã chọn`,
    noTransactions: 'Không có giao dịch tương ứng.',
    unavailableTransactions: 'Một số giao dịch không còn trong dữ liệu hiện tại.',
    drillIncome: 'Thu',
    drillExpense: 'Chi',
    drillNet: 'Chênh lệch',
    bucketOpen: 'Đầu mốc',
    bucketClose: 'Cuối mốc',
    scopedChange: 'Biến động trong phạm vi:',
    feeOnly: 'Chỉ tính phí:',
    row: {
      viewDetails: 'Xem chi tiết',
      transfer: 'Chuyển khoản',
      adjustment: 'Điều chỉnh',
      balanceAdjustment: 'Điều chỉnh số dư',
      transaction: 'Giao dịch',
      archivedCategory: 'Danh mục đã lưu trữ',
      fee: 'Phí',
    },
  },
  en: {
    insights: 'Insights',
    budgets: 'Budgets',
    reports: 'Reports',
    reportName: 'Financial reports',
    intro: 'See how your income, spending, and balance change over time.',
    filters: 'Report filters',
    period: 'Period',
    periods: { week: 'This week', month: 'This month', year: 'This year', custom: 'Custom' },
    accounts: 'Accounts',
    allAccounts: 'All accounts',
    selectAccounts: 'Select accounts',
    startDate: 'Start date',
    endDate: 'End date',
    chooseAccounts: 'Select one or more accounts',
    missingAccount: 'Account no longer available:',
    noAccounts: 'No accounts yet.',
    reportPeriod: 'Report period:',
    inclusiveEnd: 'End date included',
    cashFlowPeriod: 'Income and spending for the period',
    cashFlowSummary: 'Income and spending',
    income: 'Income',
    expense: 'Spending',
    net: 'Net cash flow',
    cashFlowEmpty: 'No income or spending in this period.',
    cashFlowHint: 'Spending includes transfer fees but excludes balance adjustments.',
    categoryBreakdown: 'Category breakdown',
    breakdownType: 'Breakdown type',
    allCategories: 'All categories',
    viewTransactions: 'View transactions',
    categoriesEmpty: 'No category activity in this period.',
    category: 'Category',
    uncategorized: 'Uncategorized',
    direct: 'Direct',
    archived: 'Archived',
    cashFlowOverTime: 'Cash flow over time',
    cashFlow: 'Cash flow',
    balanceTrends: 'Balance trends',
    periodStart: 'Opening balance',
    periodEnd: 'Closing balance',
    balanceOnDay: (date: string) => `Balance on ${date}`,
    currentBalance: 'Current balance',
    balanceHint: 'Current balance includes recorded transactions dated in the future. The balance on a given date only includes transactions through the end of that day. Starting balances and adjustments are included.',
    bucketClosingBalance: 'Closing balance',
    chartScale: 'Scale:',
    chartHint: 'Select a point to view its transactions.',
    flowChart: 'Cash flow chart',
    balanceChart: 'Balance chart',
    prev: 'Previous',
    next: 'Next',
    pointHint: 'The amount below each point is the net cash flow.',
    drillName: 'Report transactions',
    close: 'Close',
    selectedAccounts: (count: number) => `${count} ${count === 1 ? 'account' : 'accounts'} selected`,
    noTransactions: 'No matching transactions.',
    unavailableTransactions: 'Some transactions are no longer available.',
    drillIncome: 'Income',
    drillExpense: 'Spending',
    drillNet: 'Net',
    bucketOpen: 'Opening balance',
    bucketClose: 'Closing balance',
    scopedChange: 'Balance change for selected accounts:',
    feeOnly: 'Transfer fee only:',
    row: {
      viewDetails: 'View details',
      transfer: 'Transfer',
      adjustment: 'Adjustment',
      balanceAdjustment: 'Balance adjustment',
      transaction: 'Transaction',
      archivedCategory: 'Archived category',
      fee: 'Fee',
    },
  },
} satisfies Record<Locale, { periods: Record<ReportPeriod, string> } & Record<string, unknown>>;

export type ReportCopy = (typeof reportCopy)[Locale];

const englishAmount = new Intl.NumberFormat('en-US');
const englishPercent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 });
const englishDate = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' });
const englishShortDate = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: '2-digit', day: '2-digit' });
const englishMonth = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', year: 'numeric' });
const dateAt = (iso: string) => new Date(iso + 'T00:00:00Z');
const enMoney = (amount: number) => englishAmount.format(amount) + ' VND';

export const reportFormats = {
  vi: {
    money, signedMoney, date: prettyDate,
    percent: (ratio: number) => (ratio * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%',
    shortDate: (iso: string, grain: ReportGranularity) => grain === 'day'
      ? prettyDate(iso).slice(0, 5)
      : grain === 'month' ? iso.slice(5, 7) + '/' + iso.slice(0, 4) : iso.slice(0, 4),
  },
  en: {
    money: enMoney,
    signedMoney: (amount: number) => (amount > 0 ? '+' : amount < 0 ? '−' : '') + enMoney(Math.abs(amount)),
    date: (iso: string) => englishDate.format(dateAt(iso)),
    percent: (ratio: number) => englishPercent.format(ratio),
    shortDate: (iso: string, grain: ReportGranularity) => grain === 'day'
      ? englishShortDate.format(dateAt(iso))
      : grain === 'month' ? englishMonth.format(dateAt(iso)) : iso.slice(0, 4),
  },
};

export type ReportFormats = (typeof reportFormats)[Locale];

export function reportAccounts(accounts: AccountDto[], locale: Locale) {
  const records = accounts.map(a => ({ ...a, value: a.id }));
  if (locale === 'vi') {
    const directory = getAccountDirectory(records);
    return { options: directory.allAccountOptions, label: directory.accountLabel };
  }
  // Keep the directory's duplicate-name numbering. Only translate the archive
  // marker when the record is actually archived, never text inside a name.
  const directory = getAccountDirectory(records.map(a => ({ ...a, archived: false })));
  const label = (id?: string) => directory.accountLabel(id)
    + (records.find(a => a.id === id)?.archived ? ' · ' + reportCopy.en.archived : '');
  return { options: records.map(a => ({ ...a, label: label(a.id) })), label };
}

// Keep display translation at the Reports boundary; projections still use the
// same business dates, validation order, and errors for all consumers.
const legacyEnglishErrors = new Map([
  ['Invalid custom budget period', {
    vi: 'Nhập ngày bắt đầu và ngày kết thúc hợp lệ. Ngày kết thúc không được trước ngày bắt đầu.',
    en: 'Enter a valid start and end date. The end date cannot be before the start date.',
  }],
  ['Budget date outside supported calendar', {
    vi: 'Chọn ngày trong phạm vi được hỗ trợ.',
    en: 'Choose a date within the supported calendar.',
  }],
  ['Invalid business day', {
    vi: 'Ngày nghiệp vụ hiện tại không hợp lệ.',
    en: 'The current business date is invalid.',
  }],
]);
const englishErrors = new Map([
  ['Khoảng thời gian báo cáo không hợp lệ.', 'Enter a valid report date range.'],
  ['Ngày giao dịch không hợp lệ.', 'A transaction has an invalid date.'],
  ['Chọn tài khoản báo cáo hợp lệ.', 'Select valid accounts for this report.'],
  ['Tổng báo cáo vượt giới hạn VND an toàn.', 'The report total exceeds the safe limit for whole VND amounts.'],
]);

export function reportError(locale: Locale, message: string) {
  const legacy = legacyEnglishErrors.get(message);
  if (legacy) return { message: legacy[locale], lang: locale };
  if (locale === 'vi') return { message, lang: locale };
  return {
    message: englishErrors.get(message) ?? 'The report could not be calculated. Check your filters and try again.',
    lang: locale,
  };
}
