import type { AccountDto } from '@/api/contracts';
import { getAccountDirectory } from '@/components/accounts/account-utils';
import type { ReportGranularity, ReportPeriod } from '@/domain/reports';
import { money, prettyDate, signedMoney } from '@/shared/business/money';
import type { Locale } from '@/shared/i18n/locale';
import en from './locales/en.json';
import vi from './locales/vi.json';

function createReportCopy(messages: typeof vi.copy) {
  return {
    ...messages,
    balanceOnDay: (date: string) => messages.balanceOnDay.replace(/\{date\}/g, () => date),
    selectedAccounts: (count: number) => messages.selectedAccounts[count === 1 ? 'one' : 'other']
      .replace(/\{count\}/g, () => String(count)),
  };
}

export const reportCopy = {
  vi: createReportCopy(vi.copy),
  en: createReportCopy(en.copy),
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
const messages = { vi, en };
const legacyEnglishErrors = new Map<string, keyof typeof vi.errors.legacy>([
  ['Invalid custom budget period', 'invalidCustomPeriod'],
  ['Budget date outside supported calendar', 'unsupportedDate'],
  ['Invalid business day', 'invalidBusinessDay'],
]);
const englishErrors = new Map([
  ['Khoảng thời gian báo cáo không hợp lệ.', en.errors.known.invalidPeriod],
  ['Ngày giao dịch không hợp lệ.', en.errors.known.invalidTransactionDate],
  ['Chọn tài khoản báo cáo hợp lệ.', en.errors.known.invalidAccounts],
  ['Tổng báo cáo vượt giới hạn VND an toàn.', en.errors.known.unsafeTotal],
]);

export function reportError(locale: Locale, message: string) {
  const legacy = legacyEnglishErrors.get(message);
  if (legacy) return { message: messages[locale].errors.legacy[legacy], lang: locale };
  if (locale === 'vi') return { message, lang: locale };
  return {
    message: englishErrors.get(message) ?? en.errors.fallback,
    lang: locale,
  };
}
