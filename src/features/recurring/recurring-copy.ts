import type { SessionCommandResult } from '@/api/ledger-session';
import type { Locale } from '@/shared/i18n/locale';
import en from './locales/en.json';
import vi from './locales/vi.json';

export function fillRecurringMessage(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (token, key: string) => values[key] ?? token);
}

function createCopy(messages: typeof vi) {
  return {
    ...messages,
    categoryPicker: {
      ...messages.form.category,
      expand: (name: string) => fillRecurringMessage(messages.form.category.expand, { name }),
      collapse: (name: string) => fillRecurringMessage(messages.form.category.collapse, { name }),
    },
  };
}

export const recurringCopy = {
  vi: createCopy(vi),
  en: createCopy(en),
} satisfies Record<Locale, ReturnType<typeof createCopy>>;

type CommandError = Extract<SessionCommandResult, { ok: false }>['error'];
export type RecurringError = { key: 'dayChanged' | 'invalidDraft' } | { message: string; code?: CommandError['code'] };

// Recurring validation and snapshot notices carry exact legacy messages, not
// specific reason codes. Match only known messages at the presentation boundary.
const knownReasons = [
  'invalidDraft', 'checkSchedule', 'invalidSchedule', 'calendarRange', 'occurrenceLimit',
  'missingNext', 'mismatchedNext', 'duplicateId', 'backfillChanged', 'notFound', 'ended', 'notPaused',
  'notActive', 'invalidAction', 'invalidType', 'invalidAmount', 'invalidDate', 'invalidAccount',
  'invalidTarget', 'invalidFee', 'invalidFeeCategory', 'invalidCategory', 'unsafeAmount',
] as const;
const englishReasons = new Map<string, string>(knownReasons.map(key => [vi.errors[key], en.errors[key]]));

export function recurringErrorMessage(locale: Locale, error: RecurringError): string {
  if ('key' in error) return recurringCopy[locale].errors[error.key];
  if (locale === 'vi') return error.message;
  switch (error.code) {
    case 'BUSY': return en.errors.busy;
    case 'RECONCILIATION_REQUIRED': return en.errors.reconciliationRequired;
    case 'NOT_FOUND': return en.errors.notFound;
    case 'INVALID_BODY': return en.errors.invalidDraft;
    case 'TRANSPORT': return en.errors.transport;
    case 'CONFLICT': return englishReasons.get(error.message) ?? en.errors.conflict;
    default: return englishReasons.get(error.message) ?? en.errors.fallbackAction;
  }
}

export function occurrenceErrorNotice(locale: Locale, name: string, reason: string): string {
  const message = locale === 'vi' ? reason : englishReasons.get(reason) ?? en.errors.fallbackOccurrence;
  return fillRecurringMessage(recurringCopy[locale].rule.errorNotice, { name, message });
}
