import type { FormEvent, RefObject } from 'react';
import { X, Info, Check } from 'lucide-react';
import { Button, Textarea, Alert, IconButton } from '@/shared/ui/Controls';
import { DialogSurface } from '@/shared/ui/DialogSurface';
import { AccountSelector, CategorySelector } from '@/shared/business/Selectors';
import { AmountInput } from '@/shared/business/AmountInput';
import { DateInput } from '@/shared/business/DateInput';
import { TransactionTypeSelector } from '@/shared/business/TransactionTypeSelector';
import { money } from '@/shared/business/money';
import { businessDate as localDate } from '@/components/transactions/transaction-utils';
import { rowKind } from '@/components/accounts/account-utils';
import type { PrototypeAccount } from '@/components/accounts/AccountForms';
import type { CategoryNode } from '@/shared/business/Selectors';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import type { getCategoryDirectory } from '@/components/categories/category-directory';

type CategoryOption=ReturnType<typeof getCategoryDirectory>['allHistoryCats'][number];
type SetField=(value:string)=>void;
export type TransactionFormProps={
  close:()=>void; save:(event:FormEvent)=>Promise<void>; saving:boolean;
  formMode:'create'|'edit'|'duplicate'; transactionClose:RefObject<HTMLButtonElement|null>;
  kind:string; accountOptions:PrototypeAccount[]; editing:HistoryRow|null;
  setKind:SetField; setCategory:SetField; setError:SetField;
  amountRef:RefObject<HTMLInputElement|null>; amount:string; setAmount:SetField; error:string;
  account:string; setAccount:SetField; target:string; setTarget:SetField;
  fee:string; setFee:SetField; feeItem:CategoryOption|undefined; feeReplacement:boolean;
  feeCategory:string; expenses:CategoryNode[]; setFeeCategory:SetField; category:string; incomes:CategoryNode[];
  suggestions:CategoryOption[]; insufficient:boolean; available:number;
  date:string; setDate:SetField; note:string; setNote:SetField;
};

export function TransactionForm({close,save,saving,formMode,transactionClose,kind,accountOptions,editing,setKind,setCategory,setError,amountRef,amount,setAmount,error,account,setAccount,target,setTarget,fee,setFee,feeItem,feeReplacement,feeCategory,expenses,setFeeCategory,category,incomes,suggestions,insufficient,available,date,setDate,note,setNote}:TransactionFormProps){
  return <DialogSurface kind="form" aria-labelledby="mk-title" onDismiss={close} onSubmit={save} manageFocus={false} busy={saving}><div className="mk-section"><h2 id="mk-title">{formMode === "edit" ? "Chỉnh sửa giao dịch" : formMode === "duplicate" ? "Sao chép giao dịch" : "Thêm giao dịch"}</h2><IconButton ref={transactionClose} type="button" aria-label="Đóng" onClick={close}><X /></IconButton></div><TransactionTypeSelector value={kind} transferDisabled={accountOptions.length < 2} allowed={formMode === 'edit' ? rowKind(editing!) === 'transfer' ? ['transfer'] : ['expense', 'income'] : undefined} onChange={v => {setKind(v);setCategory('');setError('');}} />{accountOptions.length < 2 && <small>Chuyển khoản cần ít nhất 2 tài khoản hoạt động.</small>}<label className="mk-amount-box">Số tiền<div className={'mk-amount-field ' + (kind === 'expense' ? 'redText' : kind === 'income' ? 'greenText' : '')}><AmountInput ref={amountRef} aria-label="Số tiền" digits={amount} onDigitsChange={digits => {
              setAmount(digits);
              setError('');
            }} onFocus={e => e.target.select()} placeholder="0" maxLength={21} /><span>₫</span></div>{error && (!Number.isSafeInteger(Number(amount)) || Number(amount) <= 0) && <small className="redText">Nhập số tiền nguyên lớn hơn 0.</small>}</label><AccountSelector label={kind === 'transfer' ? 'Tài khoản nguồn' : 'Tài khoản'} value={account} options={accountOptions} onChange={v => {
          setAccount(v);
          if (v === target) setTarget(formMode==='duplicate'?'':(accountOptions.find(o=>o.value!==v)?.value??''));
        }} />{kind === 'transfer' ? <><AccountSelector label="Tài khoản đích" value={target} options={accountOptions.filter(o => o.value !== account)} onChange={setTarget} /><label>Phí chuyển tiền (không bắt buộc)<AmountInput placeholder="0 ₫" digits={fee} onDigitsChange={setFee} /></label>{Number(fee) > 0 && <div className="mk-fee-info">{feeItem && !feeReplacement ? <span>Danh mục phí: {feeItem.path}{feeItem.archived ? ' · Đã lưu trữ' : ''}</span> : <CategorySelector label="Danh mục phí" retainedId={formMode === 'edit' ? editing?.feeCategoryId : undefined} value={feeCategory} groups={expenses} onChange={setFeeCategory} />}<b>Tổng tiền trừ nguồn: {money(Number(amount || 0) + Number(fee))}</b></div>}</> : <><CategorySelector retainedId={formMode === 'edit' && editing && rowKind(editing) === kind ? editing.categoryId : undefined} key={kind} value={category} groups={kind === 'income' ? incomes : expenses} onChange={setCategory} />{formMode==='create'&&suggestions.length > 0 && <div className="mk-recent"><div className="mk-recent-label">Sử dụng gần đây</div><div className="mk-recent-grid">{suggestions.map(o => <button key={o.id} type="button" aria-pressed={category === o.id} className={'mk-recent-item ' + (category === o.id ? 'chosen' : '')} onClick={() => setCategory(o.id)}><span className={'mk-select-icon ' + o.tone}><o.Icon size={18} /></span><b>{o.value}</b>{o.path !== o.value && <small>{o.path.split(' / ')[0]}</small>}{category === o.id && <Check size={14} className="mk-recent-check" />}</button>)}</div></div>}</>}{insufficient && <div className="mk-warning" role="status"><Info size={18} /><span>Số dư hiện tại {money(available)}. Giao dịch có thể làm số dư âm, bạn vẫn có thể lưu.</span></div>}<label>Ngày giao dịch<DateInput value={date} onChange={e => setDate(e.target.value)} /></label><div className="mk-quick-date">{[[0, 'Hôm nay'], [-1, 'Hôm qua']].map(([d, l]) => <button type="button" key={l} className={date === localDate(Number(d)) ? 'chosen' : ''} onClick={() => setDate(localDate(Number(d)))}>{l}</button>)}</div><label>Ghi chú (không bắt buộc)<Textarea value={note} onChange={e => setNote(e.target.value)} rows={2} /></label>{error && <Alert>{error}</Alert>}<Button variant="primary" type="submit" loading={saving}>{saving ? "Đang lưu…" : "Lưu giao dịch"}</Button></DialogSurface>;
}
