import React, { useState, useRef, useId } from 'react';
import { Banknote, Landmark, Smartphone, Wallet, CreditCard, Coins, Briefcase, Gift, TrendingUp, House, X, Info, Check } from 'lucide-react';
import { Button, IconButton, Input, Textarea, Checkbox, Alert } from '../../shared/ui/Controls';
import { DialogSurface } from '../../shared/ui/DialogSurface';
import { AmountInput } from '../../shared/business/AmountInput';
import { money, signedMoney } from '../../shared/business/money';
import { allowDiscard } from '../../shared/business/discard';
import { useDraftNavigation } from '../../shared/business/draft-navigation';
import { accountFormSchema } from '../../api/validation';
import { accountGroups, accountTypeLabel, adjustmentPreview } from './account-utils';
import type { AccountRecord, AccountType, AccountAction } from './account-utils';

export type PrototypeAccount = AccountRecord & { Icon: typeof Wallet; tone: string; note: string };

const accountIconChoices = [
  { Icon: Banknote, label: 'Tiền mặt' }, { Icon: Landmark, label: 'Ngân hàng' },
  { Icon: Smartphone, label: 'Ví điện tử' }, { Icon: Wallet, label: 'Ví tiền' },
  { Icon: CreditCard, label: 'Thẻ' }, { Icon: Coins, label: 'Tiết kiệm' },
  { Icon: Briefcase, label: 'Công việc' }, { Icon: Gift, label: 'Quà tặng' },
  { Icon: TrendingUp, label: 'Đầu tư' }, { Icon: House, label: 'Gia đình' }
];
const accountColorChoices = [
  { tone: 'green', label: 'Xanh lá' }, { tone: 'blue', label: 'Xanh dương' },
  { tone: 'oat', label: 'Nâu kem' }, { tone: 'amber', label: 'Vàng' },
  { tone: 'pink', label: 'Hồng' }
];
const accountDefaults: Record<AccountType, { iconIndex: number; tone: string }> = {
  cash: { iconIndex: 0, tone: 'green' }, bank: { iconIndex: 1, tone: 'blue' }, ewallet: { iconIndex: 2, tone: 'oat' }
};
export type AccountInput = Pick<PrototypeAccount, 'label' | 'type' | 'openingBalance' | 'Icon' | 'tone' | 'note'>;

export function AccountForm({ existing, openingLocked, onClose, onSave }: {
  existing?: PrototypeAccount;
  openingLocked: boolean;
  onClose: () => void;
  onSave: (input: AccountInput) => Promise<string | undefined>;
}) {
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
  const [error, setError] = useState('');
  const patch = (change: Partial<typeof draft>) => { setDraft(old => ({ ...old, ...change })); setError(''); };
  const close = () => {
    if(saving.current)return;
    if (!allowDiscard(JSON.stringify(draft), original.current)) return;
    onClose();
  };
  const amount = Number(draft.amount || '0');
  const balance = amount === 0 ? 0 : (draft.negative ? -amount : amount);
  const selectedIcon = accountIconChoices[draft.iconIndex].Icon;
  const PreviewIcon = selectedIcon;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(saving.current)return;
    if (!accountFormSchema.safeParse({label:draft.label.trim(),openingBalance:balance}).success || (openingLocked && balance !== existing?.openingBalance)) {
      setError('Nhập tên tài khoản và số dư VND hợp lệ.');
      return;
    }
    saving.current=true;setPending(true);
    const failure = await onSave({ label: draft.label.trim(), type: draft.type, openingBalance: openingLocked ? existing!.openingBalance : balance, Icon: selectedIcon, tone: draft.tone, note: draft.note.trim() });
    saving.current=false;setPending(false);
    if (failure) setError(failure);
  };
  return <DialogSurface kind="form" className="mk-account-form" aria-labelledby={titleId} onDismiss={close} onSubmit={submit} busy={pending} initialFocusRef={closeRef}>
      <div className="mk-section"><h2 id={titleId}>{existing ? 'Chỉnh sửa tài khoản' : 'Thêm tài khoản'}</h2><IconButton type="button" ref={closeRef} aria-label="Đóng" onClick={close}><X size={24} /></IconButton></div>
      <div className="mk-account-form-preview"><span className={'mk-icon ' + draft.tone}><PreviewIcon size={24} /></span><div><b>{draft.label.trim() || 'Tên tài khoản'}</b><small>{accountTypeLabel(draft.type)} · VND</small></div></div>
      <label>Tên tài khoản<Input value={draft.label} onChange={e => patch({ label: e.target.value })} placeholder="Ví dụ: Tiền mặt, ngân hàng..." maxLength={80} required /></label>
      <fieldset className="mk-account-picker"><legend>Loại tài khoản</legend><div className="mk-account-type-choices">{accountGroups.map(group => <Button key={group.type} type="button" aria-pressed={draft.type === group.type} className={draft.type === group.type ? 'chosen' : ''} onClick={() => {
        const type = group.type as AccountType;
        patch(existing ? { type } : { type, ...accountDefaults[type] });
      }}>{group.label}</Button>)}</div></fieldset>
      <label>Số dư ban đầu<div className="mk-account-opening"><AmountInput aria-label="Số dư ban đầu" digits={draft.amount} digitLimit={16} disabled={openingLocked} onDigitsChange={amount => patch({ amount })} placeholder="0" /><span>₫</span></div></label>
      <label className="mk-account-negative"><Checkbox  checked={draft.negative} disabled={openingLocked} onChange={e => patch({ negative: e.target.checked })} />Số dư âm</label>
      {openingLocked && <p className="mk-account-lock"><Info size={16} />Tài khoản đã có giao dịch. Dùng Điều chỉnh số dư nếu cần sửa số dư thực tế.</p>}
      <fieldset className="mk-account-picker"><legend>Biểu tượng</legend><div className="mk-account-icon-choices">{accountIconChoices.map((choice, index) => <Button type="button" key={choice.label} title={choice.label} aria-label={choice.label} aria-pressed={draft.iconIndex === index} className={draft.iconIndex === index ? 'chosen' : ''} onClick={() => patch({ iconIndex: index })}><choice.Icon size={22} /></Button>)}</div><small>{accountIconChoices[draft.iconIndex].label}</small></fieldset>
      <fieldset className="mk-account-picker"><legend>Màu sắc</legend><div className="mk-account-color-choices">{accountColorChoices.map(choice => <Button type="button" key={choice.tone} title={choice.label} aria-label={choice.label} aria-pressed={draft.tone === choice.tone} className={draft.tone === choice.tone ? 'chosen' : ''} onClick={() => patch({ tone: choice.tone })}><span className={'mk-icon ' + choice.tone}>{draft.tone === choice.tone ? <Check size={20} /> : <span className="mk-account-color-dot" />}</span></Button>)}</div><small>{accountColorChoices.find(c => c.tone === draft.tone)?.label}</small></fieldset>
      <label>Ghi chú (không bắt buộc)<Textarea rows={2} value={draft.note} onChange={e => patch({ note: e.target.value })} maxLength={500} placeholder="Ghi chú về tài khoản" /></label>
      {error && <Alert>{error}</Alert>}
      <Button variant="primary" type="submit" loading={pending}>{existing ? 'Lưu thay đổi' : 'Tạo tài khoản'}</Button>
  </DialogSurface>;
}



export function AdjustmentForm({ account, balance, original, accountLabel, onClose, onSave }: {
  account: PrototypeAccount;
  balance: number;
  original?: { amount: number; note?: string };
  accountLabel: (id?: string) => string;
  onClose: () => void;
  onSave: (amount: number, note: string) => Promise<string | undefined>;
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const initialValue = original?.amount ?? balance;
  const [digits, setDigits] = useState(String(Math.abs(initialValue)));
  const [negative, setNegative] = useState(initialValue < 0);
  const [note, setNote] = useState(original?.note ?? '');
  const [error, setError] = useState('');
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
    if (!allowDiscard(JSON.stringify([digits, negative, note]), initial.current)) return;
    onClose();
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving.current) return;
    if (!canSave) { setError('Nhập số tiền VND hợp lệ và khác 0 hoặc thay đổi ghi chú.'); return; }
    saving.current = true;setPending(true);
    const failure = await onSave(delta, note.trim());
    saving.current=false;setPending(false);
    if (failure) setError(failure);
  };
  return <DialogSurface kind="form" className="mk-adjustment-form" aria-labelledby={titleId} onDismiss={close} onSubmit={submit} busy={pending} initialFocusRef={closeRef}>
      <div className="mk-section"><h2 id={titleId}>{original ? 'Chỉnh sửa điều chỉnh' : 'Điều chỉnh số dư'}</h2><IconButton type="button" ref={closeRef} aria-label="Đóng" onClick={close}><X size={24} /></IconButton></div>
      <div className="mk-adjustment-account"><span className={'mk-icon ' + account.tone}><account.Icon size={22} /></span><div><b>{accountLabel(account.value)}</b><small>Số dư hiện tại</small><strong>{money(balance)}</strong></div></div>
      <div className="mk-warning"><Info size={18} /><span>{original ? 'Thay đổi khoản điều chỉnh cũ sẽ tính lại số dư hiện tại, không sửa các giao dịch khác.' : 'Hãy kiểm tra giao dịch bị thiếu hoặc nhập trùng trước khi điều chỉnh số dư.'}</span></div>
      <label>{original ? 'Khoản điều chỉnh' : 'Số dư thực tế'}<div className="mk-account-opening"><AmountInput aria-label={original ? 'Khoản điều chỉnh' : 'Số dư thực tế'} digits={digits} digitLimit={16} onDigitsChange={value => { setDigits(value); setError(''); }} placeholder="0" /><span>₫</span></div></label>
      <label className="mk-account-negative"><Checkbox  checked={negative} onChange={e => { setNegative(e.target.checked); setError(''); }} />{original ? 'Khoản điều chỉnh âm' : 'Số dư âm'}</label>
      <div className="mk-adjustment-preview" aria-live="polite">
        {original && <div><span>Điều chỉnh cũ</span><b>{signedMoney(original.amount)}</b></div>}
        <div><span>{original ? 'Điều chỉnh mới' : 'Chênh lệch'}</span><b>{valid ? signedMoney(delta) : '—'}</b></div>
        <div className="mk-adjustment-result"><span>Số dư sau điều chỉnh</span><strong>{valid ? money(resultingBalance) : '—'}</strong></div>
        {valid && delta === 0 && <small>{original ? 'Muốn bỏ khoản điều chỉnh, hãy xóa giao dịch điều chỉnh.' : 'Số dư đã khớp, không cần tạo giao dịch.'}</small>}
        {!valid && digits && <small className="redText">Số tiền vượt giới hạn số nguyên an toàn.</small>}
      </div>
      <small>Không tính khoản điều chỉnh vào thu nhập, chi tiêu hoặc ngân sách.</small>
      <label>Lý do (không bắt buộc)<Textarea rows={2} value={note} onChange={e => { setNote(e.target.value); setError(''); }} maxLength={500} placeholder="Ví dụ: Đối chiếu số dư cuối ngày" /></label>
      {error && <Alert>{error}</Alert>}
      <Button type="submit" variant="primary" disabled={!canSave} loading={pending}>{original ? 'Lưu thay đổi' : 'Xác nhận điều chỉnh'}</Button>
  </DialogSurface>;
}


export function AccountActionDialog({ action, account, reason, balance, total, onClose, onConfirm, busy=false }: {
  action: AccountAction; account: PrototypeAccount; reason: string; balance: number; total: number; onClose: () => void; onConfirm: () => void; busy?:boolean;
}) {
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const label = action === 'archive' ? 'Lưu trữ' : action === 'restore' ? 'Khôi phục' : 'Xóa';
  return <DialogSurface className="mk-account-confirm" aria-labelledby={titleId} onDismiss={onClose} initialFocusRef={cancelRef} busy={busy}>
      <h2 id={titleId}>{label} tài khoản</h2>
      <b>{account.label}</b>
      {reason ? <p className="mk-warning" role="alert"><Info size={18} />{reason}</p> : <p>{action === 'archive' ? 'Tài khoản sẽ được ẩn khỏi danh sách hoạt động. Lịch sử giao dịch được giữ nguyên và có thể khôi phục bất cứ lúc nào.' : action === 'restore' ? 'Tài khoản sẽ trở lại danh sách hoạt động và có thể dùng cho giao dịch mới.' : 'Tài khoản sẽ bị xóa vĩnh viễn. Thao tác này không thể hoàn tác.'}</p>}
      {action === 'delete' && !reason && balance !== 0 && <div className="mk-adjustment-preview"><div><span>Số dư tài khoản</span><b>{money(balance)}</b></div><div><span>Tổng số dư hiện tại</span><b>{money(total)}</b></div><div className="mk-adjustment-result"><span>Tổng số dư sau khi xóa</span><strong>{money(total - balance)}</strong></div></div>}
      <div className="mk-account-confirm-actions"><Button type="button" ref={cancelRef} onClick={onClose}>{reason ? 'Đã hiểu' : 'Hủy'}</Button>{!reason && <Button type="button" variant={action === 'delete' ? 'danger' : 'primary'} onClick={onConfirm} loading={busy}>{label}</Button>}</div>
  </DialogSurface>;
}
