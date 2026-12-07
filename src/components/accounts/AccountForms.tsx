import React, { useState, useRef, useId } from 'react';
import { Banknote, Landmark, Smartphone, Wallet, CreditCard, Coins, Briefcase, Gift, TrendingUp, House, X, Info, Check } from 'lucide-react';
import { Button, IconButton, Input, Textarea, Checkbox, Alert } from '../../shared/ui/Controls';
import { DialogSurface } from '../../shared/ui/DialogSurface';
import { AmountInput } from '../../shared/business/AmountInput';
import { allowDiscard } from '../../shared/business/discard';
import { useDraftNavigation } from '../../shared/business/draft-navigation';
import { useLocale } from '../../shared/i18n/locale';
import { accountFormSchema } from '../../api/validation';
import { accountTypes, adjustmentPreview } from './account-utils';
import type { AccountRecord, AccountType, AccountAction } from './account-utils';
import { accountActionBlockMessage, accountAmount, accountCopy, accountSaveErrorMessage, accountSignedAmount } from './account-copy';
import type { AccountSaveError } from './account-copy';
import { useAccountDirectory } from './account-directory';

export type PrototypeAccount = AccountRecord & { Icon: typeof Wallet; tone: string; note: string };

const accountIconChoices = [
  { Icon: Banknote, key: 'cash' }, { Icon: Landmark, key: 'bank' },
  { Icon: Smartphone, key: 'ewallet' }, { Icon: Wallet, key: 'wallet' },
  { Icon: CreditCard, key: 'card' }, { Icon: Coins, key: 'savings' },
  { Icon: Briefcase, key: 'work' }, { Icon: Gift, key: 'gift' },
  { Icon: TrendingUp, key: 'investment' }, { Icon: House, key: 'family' }
] as const;
const accountColorChoices = ['green', 'blue', 'oat', 'amber', 'pink'] as const;
const accountDefaults: Record<AccountType, { iconIndex: number; tone: string }> = {
  cash: { iconIndex: 0, tone: 'green' }, bank: { iconIndex: 1, tone: 'blue' }, ewallet: { iconIndex: 2, tone: 'oat' }
};
export type AccountInput = Pick<PrototypeAccount, 'label' | 'type' | 'openingBalance' | 'Icon' | 'tone' | 'note'>;

export function AccountForm({ existing, openingLocked, onClose, onSave }: {
  existing?: PrototypeAccount;
  openingLocked: boolean;
  onClose: () => void;
  onSave: (input: AccountInput) => Promise<AccountSaveError | undefined>;
}) {
  const locale = useLocale();
  const { common, form, types } = accountCopy[locale];
  const separator = locale === 'en' ? ',' : '.';
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState(() => ({
    label: existing?.label ?? '', type: existing?.type ?? 'cash' as AccountType,
    amount: String(Math.abs(existing?.openingBalance ?? 0)),
    negative: (existing?.openingBalance ?? 0) < 0,
    iconIndex: existing ? Math.max(0, accountIconChoices.findIndex(c => c.Icon === existing.Icon)) : 0,
    tone: existing?.tone ?? 'green', note: existing?.note ?? ''
  }));
  const original = useRef(JSON.stringify(draft));
  const saving=useRef(false);
  const [pending,setPending]=useState(false);
  useDraftNavigation(() => ({ dirty: JSON.stringify(draft) !== original.current, busy: saving.current }));
  const [error, setError] = useState<AccountSaveError | 'invalid' | null>(null);
  const patch = (change: Partial<typeof draft>) => { setDraft(old => ({ ...old, ...change })); setError(null); };
  const close = () => {
    if(saving.current)return;
    if (!allowDiscard(JSON.stringify(draft), original.current, () => window.confirm(common.discard))) return;
    onClose();
  };
  const amount = Number(draft.amount || '0');
  const balance = amount === 0 ? 0 : (draft.negative ? -amount : amount);
  const selectedIcon = accountIconChoices[draft.iconIndex].Icon;
  const PreviewIcon = selectedIcon;
  const selectedTone = accountColorChoices.find(tone => tone === draft.tone);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(saving.current)return;
    if (!accountFormSchema.safeParse({label:draft.label.trim(),openingBalance:balance}).success || (openingLocked && balance !== existing?.openingBalance)) {
      setError('invalid');
      return;
    }
    saving.current=true;setPending(true);
    const failure = await onSave({ label: draft.label.trim(), type: draft.type, openingBalance: openingLocked ? existing!.openingBalance : balance, Icon: selectedIcon, tone: draft.tone, note: draft.note.trim() });
    saving.current=false;setPending(false);
    if (failure) setError(failure);
  };
  return <DialogSurface kind="form" className="mk-account-form" lang={locale} aria-labelledby={titleId} onDismiss={close} onSubmit={submit} busy={pending} initialFocusRef={closeRef}>
      <div className="mk-section"><h2 id={titleId}>{existing ? form.edit : form.add}</h2><IconButton type="button" ref={closeRef} aria-label={common.close} onClick={close}><X size={24} /></IconButton></div>
      <div className="mk-account-form-preview"><span className={'mk-icon ' + draft.tone}><PreviewIcon size={24} /></span><div><b>{draft.label.trim() || common.accountName}</b><small>{types[draft.type]} · VND</small></div></div>
      <label>{common.accountName}<Input value={draft.label} onChange={e => patch({ label: e.target.value })} placeholder={form.namePlaceholder} maxLength={80} required onInvalid={e => {
        // Browser-provided validation does not follow the in-app preview locale.
        if (locale !== 'en') return;
        e.preventDefault();
        e.currentTarget.focus();
        setError('invalid');
      }} /></label>
      <fieldset className="mk-account-picker"><legend>{common.accountType}</legend><div className="mk-account-type-choices">{accountTypes.map(type => <Button key={type} type="button" aria-pressed={draft.type === type} className={draft.type === type ? 'chosen' : ''} onClick={() => {
        patch(existing ? { type } : { type, ...accountDefaults[type] });
      }}>{types[type]}</Button>)}</div></fieldset>
      <label>{common.openingBalance}<div className="mk-account-opening"><AmountInput aria-label={common.openingBalance} digits={draft.amount} digitLimit={16} groupSeparator={separator} disabled={openingLocked} onDigitsChange={amount => patch({ amount })} placeholder="0" /><span>{common.amountSuffix}</span></div></label>
      <label className="mk-account-negative"><Checkbox checked={draft.negative} disabled={openingLocked} onChange={e => patch({ negative: e.target.checked })} />{common.negativeBalance}</label>
      {openingLocked && <p className="mk-account-lock"><Info size={16} />{form.openingLocked}</p>}
      <fieldset className="mk-account-picker"><legend>{form.icon}</legend><div className="mk-account-icon-choices">{accountIconChoices.map((choice, index) => <Button type="button" key={choice.key} title={form.icons[choice.key]} aria-label={form.icons[choice.key]} aria-pressed={draft.iconIndex === index} className={draft.iconIndex === index ? 'chosen' : ''} onClick={() => patch({ iconIndex: index })}><choice.Icon size={22} /></Button>)}</div><small>{form.icons[accountIconChoices[draft.iconIndex].key]}</small></fieldset>
      <fieldset className="mk-account-picker"><legend>{form.color}</legend><div className="mk-account-color-choices">{accountColorChoices.map(tone => <Button type="button" key={tone} title={form.colors[tone]} aria-label={form.colors[tone]} aria-pressed={draft.tone === tone} className={draft.tone === tone ? 'chosen' : ''} onClick={() => patch({ tone })}><span className={'mk-icon ' + tone}>{draft.tone === tone ? <Check size={20} /> : <span className="mk-account-color-dot" />}</span></Button>)}</div><small>{selectedTone && form.colors[selectedTone]}</small></fieldset>
      <label>{form.note}<Textarea rows={2} value={draft.note} onChange={e => patch({ note: e.target.value })} maxLength={500} placeholder={form.notePlaceholder} /></label>
      {error && <Alert>{error === 'invalid' ? form.invalid : accountSaveErrorMessage(locale, error)}</Alert>}
      <Button variant="primary" type="submit" loading={pending}>{existing ? common.saveChanges : form.create}</Button>
  </DialogSurface>;
}



export function AdjustmentForm({ account, balance, original, onClose, onSave }: {
  account: PrototypeAccount;
  balance: number;
  original?: { amount: number; note?: string };
  onClose: () => void;
  onSave: (amount: number, note: string) => Promise<AccountSaveError | undefined>;
}) {
  const locale = useLocale();
  const { common, adjustment: copy } = accountCopy[locale];
  const { accountLabel } = useAccountDirectory(locale);
  const format = accountAmount(locale);
  const amountLabel = original ? copy.amount : copy.target;
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const initialValue = original?.amount ?? balance;
  const [digits, setDigits] = useState(String(Math.abs(initialValue)));
  const [negative, setNegative] = useState(initialValue < 0);
  const [note, setNote] = useState(original?.note ?? '');
  const [error, setError] = useState<AccountSaveError | 'invalid' | null>(null);
  const saving = useRef(false);
  const [pending,setPending]=useState(false);
  const initial = useRef(JSON.stringify([digits, negative, note]));
  useDraftNavigation(() => ({ dirty: JSON.stringify([digits, negative, note]) !== initial.current, busy: saving.current }));
  const inputValue = digits ? Number(digits) * (negative ? -1 : 1) : NaN;
  // Create targets the actual balance; editing changes only the original signed delta.
  const { delta, resultingBalance, valid } = adjustmentPreview(balance, inputValue, original?.amount);
  const changed = original ? delta !== original.amount || note.trim() !== (original.note ?? '') : delta !== 0;
  const canSave = valid && delta !== 0 && changed;
  const close = () => {
    if (saving.current) return;
    if (!allowDiscard(JSON.stringify([digits, negative, note]), initial.current, () => window.confirm(common.discard))) return;
    onClose();
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving.current) return;
    if (!canSave) { setError('invalid'); return; }
    saving.current = true;setPending(true);
    const failure = await onSave(delta, note.trim());
    saving.current=false;setPending(false);
    if (failure) setError(failure);
  };
  return <DialogSurface kind="form" className="mk-adjustment-form" lang={locale} aria-labelledby={titleId} onDismiss={close} onSubmit={submit} busy={pending} initialFocusRef={closeRef}>
      <div className="mk-section"><h2 id={titleId}>{original ? copy.edit : copy.create}</h2><IconButton type="button" ref={closeRef} aria-label={common.close} onClick={close}><X size={24} /></IconButton></div>
      <div className="mk-adjustment-account"><span className={'mk-icon ' + account.tone}><account.Icon size={22} /></span><div><b>{accountLabel(account.value)}</b><small>{common.currentBalance}</small><strong>{format(balance)}</strong></div></div>
      <div className="mk-warning"><Info size={18} /><span>{original ? copy.editWarning : copy.createWarning}</span></div>
      <label>{amountLabel}<div className="mk-account-opening"><AmountInput aria-label={amountLabel} digits={digits} digitLimit={16} groupSeparator={locale === 'en' ? ',' : '.'} onDigitsChange={value => { setDigits(value); setError(null); }} placeholder="0" /><span>{common.amountSuffix}</span></div></label>
      <label className="mk-account-negative"><Checkbox checked={negative} onChange={e => { setNegative(e.target.checked); setError(null); }} />{original ? copy.negative : common.negativeBalance}</label>
      <div className="mk-adjustment-preview" aria-live="polite">
        {original && <div><span>{copy.previous}</span><b>{accountSignedAmount(locale, original.amount)}</b></div>}
        <div><span>{original ? copy.next : copy.difference}</span><b>{valid ? accountSignedAmount(locale, delta) : '—'}</b></div>
        <div className="mk-adjustment-result"><span>{copy.resultingBalance}</span><strong>{valid ? format(resultingBalance) : '—'}</strong></div>
        {valid && delta === 0 && <small>{original ? copy.zeroEdit : copy.zeroCreate}</small>}
        {!valid && digits && <small className="redText">{copy.unsafeAmount}</small>}
      </div>
      <small>{copy.exclusion}</small>
      <label>{copy.reason}<Textarea rows={2} value={note} onChange={e => { setNote(e.target.value); setError(null); }} maxLength={500} placeholder={copy.reasonPlaceholder} /></label>
      {error && <Alert>{error === 'invalid' ? copy.invalid : accountSaveErrorMessage(locale, error)}</Alert>}
      <Button type="submit" variant="primary" disabled={!canSave} loading={pending}>{original ? common.saveChanges : copy.confirm}</Button>
  </DialogSurface>;
}


export function AccountActionDialog({ action, account, reason, balance, total, onClose, onConfirm, busy=false }: {
  action: AccountAction; account: PrototypeAccount; reason: string; balance: number; total: number; onClose: () => void; onConfirm: () => void; busy?:boolean;
}) {
  const locale = useLocale();
  const { action: copy, common } = accountCopy[locale];
  const format = accountAmount(locale);
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  return <DialogSurface className="mk-account-confirm" lang={locale} aria-labelledby={titleId} onDismiss={onClose} initialFocusRef={cancelRef} busy={busy}>
      <h2 id={titleId}>{copy[action].title}</h2>
      <b>{account.label}</b>
      {reason ? <p className="mk-warning" role="alert"><Info size={18} />{accountActionBlockMessage(locale, reason)}</p> : <p>{copy[action].description}</p>}
      {action === 'delete' && !reason && balance !== 0 && <div className="mk-adjustment-preview"><div><span>{copy.balance}</span><b>{format(balance)}</b></div><div><span>{common.totalBalance}</span><b>{format(total)}</b></div><div className="mk-adjustment-result"><span>{copy.totalAfterDelete}</span><strong>{format(total - balance)}</strong></div></div>}
      <div className="mk-account-confirm-actions"><Button type="button" ref={cancelRef} onClick={onClose}>{reason ? copy.acknowledge : copy.cancel}</Button>{!reason && <Button type="button" variant={action === 'delete' ? 'danger' : 'primary'} onClick={onConfirm} loading={busy}>{copy[action].button}</Button>}</div>
  </DialogSurface>;
}
