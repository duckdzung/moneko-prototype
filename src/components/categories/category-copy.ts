import type { SessionCommandResult } from '../../api/ledger-session';
import type { Locale } from '../../shared/i18n/locale';
import en from './locales/en.json';
import vi from './locales/vi.json';

export const categoryCopy = { en, vi } satisfies Record<Locale, typeof vi>;

export function fillCategoryMessage(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (token, key: string) => String(values[key] ?? token));
}

export function categoryCount(count: number, one: string, other: string) {
  return fillCategoryMessage(count === 1 ? one : other, { count });
}

export type CategoryError = Extract<SessionCommandResult, { ok: false }>['error'];
export type CategoryFeedback =
  | { kind: 'updated' }
  | { kind: 'localBusy' }
  | { kind: 'command'; error: CategoryError; archiveBlockers: string[] };

const knownReasons = new Map(Object.entries(vi.errors).map(([key, message]) =>
  [message, key as keyof typeof vi.errors]));

export function categoryReason(locale: Locale, reason: string, blockers: string[] = []) {
  if (!reason || locale === 'vi') return reason;
  const { errors, references } = categoryCopy[locale];
  const key = knownReasons.get(reason);
  if (key) return errors[key];
  const archiveReason = fillCategoryMessage(vi.errors.archiveBlocked, { references: blockers.join('; ') });
  if (blockers.length && reason === archiveReason) {
    // These labels come from categoryReferences. Only replace its fixed prefix;
    // treat the entire suffix as the original name, including any punctuation.
    const labels = blockers.map(label => {
      for (const kind of ['recurring', 'budget'] as const) {
        const prefix = vi.references[kind].slice(0, -'{name}'.length);
        if (label.startsWith(prefix)) {
          return fillCategoryMessage(references[kind], { name: label.slice(prefix.length) });
        }
      }
      return label;
    });
    return fillCategoryMessage(errors.archiveBlocked, { references: labels.join('; ') });
  }
  return '';
}

export function categoryFeedbackText(locale: Locale, feedback: CategoryFeedback) {
  const { errors, tree } = categoryCopy[locale];
  if (feedback.kind === 'updated') return tree.updated;
  if (feedback.kind === 'localBusy') return errors.busy;
  const { error, archiveBlockers } = feedback;
  if (locale === 'vi') return error.message;
  switch (error.code) {
    case 'BUSY': return errors.busy;
    case 'RECONCILIATION_REQUIRED': return errors.reconciliation;
    case 'TRANSPORT': return errors.transport;
    case 'NOT_FOUND': return errors.notFound;
    case 'INVALID_BODY': return errors.invalidCategory;
    default: return categoryReason(locale, error.message, archiveBlockers) || errors.fallback;
  }
}
