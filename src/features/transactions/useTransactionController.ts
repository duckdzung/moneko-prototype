import { useState, useRef, useEffect, useCallback } from 'react';
import type { FormEvent } from 'react';
import type { PrototypeAccount } from '@/components/accounts/AccountForms';
import { rowKind, isActiveAccount as accountIsActive, rowAccountsActive as transactionAccountsActive } from '@/components/accounts/account-utils';
import { DEFAULT_FEE_CATEGORY_ID, canUseCategory, resolveFeeCategory } from '@/components/categories/category-utils';
import type { CategoryRecord } from '@/components/categories/category-utils';
import type { getCategoryDirectory } from '@/components/categories/category-directory';
import { flattenCategories } from '@/shared/business/category-options';
import { useDraftNavigation } from '@/shared/business/draft-navigation';
import { allowDiscard } from '@/shared/business/discard';
import { useLocale } from '@/shared/i18n/locale';
import { businessDate as localDate, isoDate, validateTransaction, duplicateSelection, defaultAccount, recentCategoryIds, availableBeforeEdit } from '@/components/transactions/transaction-utils';
import type { TransactionKind, LedgerCommand } from '@/api/contracts';
import type { SessionCommandResult } from '@/api/ledger-session';
import { transactionInputSchema } from '@/api/validation';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import type { TransactionFormProps } from './TransactionForm';
import { transactionCopy } from './transaction-copy';
import type { TransactionDeleteFeedback, TransactionFormError, TransactionSaveOutcome } from './transaction-copy';

export const newTransactionId=()=> 'tx-'+crypto.randomUUID();
type Options={
  accounts:PrototypeAccount[]; accountOptions:PrototypeAccount[]; categories:CategoryRecord[];
  balances:Record<string,number>; categoryDirectory:ReturnType<typeof getCategoryDirectory>;
  execute:(command:LedgerCommand)=>Promise<SessionCommandResult>; isBusy:()=>boolean;
  adjustmentOpen:boolean; setMessage:(message:string)=>void; onNoActiveAccounts:()=>void;
  onSaved:(outcome:TransactionSaveOutcome)=>void;
  onDeleteFeedback:(feedback:TransactionDeleteFeedback)=>void;
};

// Own only transaction UI/draft lifecycle; the confirmed ledger remains in the shared session.
export function useTransactionController({accounts,accountOptions,categories,balances,categoryDirectory,execute,isBusy,adjustmentOpen,setMessage,onNoActiveAccounts,onSaved,onDeleteFeedback}:Options){
  const locale = useLocale();
  const { expenses, incomes, allHistoryCats }=categoryDirectory;
  const isActiveAccount=(id?:string)=>accountIsActive(accounts,id);
  const rowAccountsActive=(row:HistoryRow)=>transactionAccountsActive(row,accounts);
  const [error,setError]=useState<TransactionFormError|null>(null);
  const clearError=()=>setError(null);
  const [recent, setRecent] = useState<Record<string, string[]>>({
    expense: ['e012', 'e011', 'e041', 'e03'],
    income: ['i011']
  });
  const [fee, setFee] = useState('');
  const [feePreference, setFeePreference] = useState(DEFAULT_FEE_CATEGORY_ID);
  const [feeCategory, setFeeCategory] = useState(DEFAULT_FEE_CATEGORY_ID);
  const [feeReplacement, setFeeReplacement] = useState(false);
  const [saving, setSaving] = useState(false);
  const amountRef = useRef<HTMLInputElement>(null);
  const savingRef = useRef(false);
  const [dialog, setDialog] = useState(false);
  const [detail, setDetail] = useState<HistoryRow | null>(null),
    [editing, setEditing] = useState<HistoryRow | null>(null),
    [formMode, setFormMode] = useState<'create' | 'edit' | 'duplicate'>('create'),
    [confirmDelete, setConfirmDelete] = useState(false);
  const formBaseline = useRef('');
  const detailClose = useRef<HTMLButtonElement>(null);
  const transactionClose = useRef<HTMLButtonElement>(null);
  const transactionReturnFocus = useRef<HTMLElement|null>(null);
  const selectTransaction = (r:HistoryRow) => { transactionReturnFocus.current=document.activeElement as HTMLElement;setConfirmDelete(false);setDetail(r); };
  useEffect(() => {
    if (detail) detailClose.current?.focus();
  }, [detail]);
  const [kind, setKind] = useState('expense');
  const [amount, setAmount] = useState('');
  const [account, setAccount] = useState('cash-1');
  const lastManualAccount = useRef('');
  const [category, setCategory] = useState('');
  const [target, setTarget] = useState('bank-1');
  const [date, setDate] = useState(localDate());
  const [note, setNote] = useState('');
  const activeCategories = flattenCategories(kind === 'income' ? incomes : expenses);
  const suggestions = (recent[kind] ?? []).map(id => activeCategories.find(o => o.id === id)).filter((o): o is NonNullable<typeof o> => !!o).slice(0, 3);
  const feeItem = allHistoryCats.find(o => o.id === feeCategory && canUseCategory(categories, feeCategory, 'expense', formMode === 'edit' ? editing?.feeCategoryId : undefined));
  const outgoing = kind === 'income' ? 0 : Number(amount || 0) + (kind === 'transfer' ? Number(fee || 0) : 0);
  const available = availableBeforeEdit(balances[account] ?? 0,account,editing);
  const insufficient = outgoing > 0 && outgoing > available;
  const fingerprint = () => JSON.stringify([kind, amount, account, category, target, date, note, fee, feeCategory]);
  useDraftNavigation(() => ({ dirty: dialog && fingerprint() !== formBaseline.current, busy: savingRef.current || isBusy() }));
  const populate = (r: HistoryRow, mode: 'edit' | 'duplicate') => {
    if(mode==='edit'&&!rowAccountsActive(r)||rowKind(r)==='adjustment')return;
    const k=rowKind(r),copy=duplicateSelection(r,accounts,categories);
    const a=mode==='duplicate'?copy.account:r.source??r.account;
    const t=k==='transfer'?(mode==='duplicate'?copy.target:r.target??''):(accountOptions.find(o=>o.value!==a)?.value??'');
    const cat=mode==='duplicate'?copy.category:r.categoryId??'';
    const d=mode==='duplicate'?localDate():isoDate(r.date);
    const n=String(Math.abs(r.amount)),charge=String(r.fee||'');
    const fc=mode==='edit'?r.feeCategoryId??resolveFeeCategory(categories,feePreference)??'':k==='transfer'&&Number(charge)>0?copy.feeCategory:resolveFeeCategory(categories,feePreference)??'';
    setEditing(mode === 'edit' ? r : null);
    setFormMode(mode);
    setKind(k);
    setAmount(n);
    setAccount(a);
    setTarget(t);
    setCategory(cat);
    setDate(d);
    setNote(r.note ?? '');
    setFee(charge);
    setFeeCategory(fc);
    setFeeReplacement(!fc || mode === 'edit' && !!r.feeCategoryId && !resolveFeeCategory(categories,r.feeCategoryId));
    setConfirmDelete(false);
    clearError();
    formBaseline.current = JSON.stringify([k, n, a, cat, t, d, r.note ?? '', charge, fc]);
    setDetail(null);
    setDialog(true);
  };
  const removeDetail = async () => {
    if (isBusy() || !detail || !rowAccountsActive(detail)) return;
    const result=await execute({type:'transaction.delete',id:detail.id});
    if(!result.ok){onDeleteFeedback({kind:'transaction-delete-error',error:result.error});return;}
    setConfirmDelete(false);
    setDetail(null);
    onDeleteFeedback({kind:'transaction-deleted',adjustment:rowKind(detail) === 'adjustment'});
  };
  useEffect(() => {
    if(dialog){if(window.matchMedia('(min-width:1024px)').matches)amountRef.current?.focus();else transactionClose.current?.focus();}
  }, [dialog]);
  useEffect(()=>{
    if(dialog||detail||adjustmentOpen||!transactionReturnFocus.current)return;
    const trigger=transactionReturnFocus.current;transactionReturnFocus.current=null;
    if(trigger.isConnected)trigger.focus({preventScroll:true});
    else document.querySelector<HTMLElement>('.mk-history-scroll')?.focus({preventScroll:true});
  },[dialog,detail,adjustmentOpen]);
  const openTransaction = (initialKind = 'expense', sourceId = defaultAccount(accounts,lastManualAccount.current)) => {
    if (!accountOptions.length) { onNoActiveAccounts(); return; }
    if (initialKind === 'transfer' && accountOptions.length < 2) {
      setMessage(locale === 'vi' ? 'Chuyển tiền cần ít nhất 2 tài khoản hoạt động.' : transactionCopy.en.transferNeedsAccounts);
      return;
    }
    transactionReturnFocus.current=document.activeElement as HTMLElement;
    sourceId = isActiveAccount(sourceId) ? sourceId : defaultAccount(accounts,lastManualAccount.current);
    const nextTarget = target === sourceId || !isActiveAccount(target) ? accountOptions.find(a => a.value !== sourceId)?.value ?? '' : target;
    const today = localDate();
    setEditing(null);
    setFormMode('create');
    setDetail(null);
    setConfirmDelete(false);
    const nextFee = resolveFeeCategory(categories, feePreference) ?? '';
    setFeeCategory(nextFee);
    setFeeReplacement(!nextFee);
    formBaseline.current = JSON.stringify([initialKind, '', sourceId, '', nextTarget, today, '', '', nextFee]);
    setKind(initialKind);
    setAccount(sourceId);
    setTarget(nextTarget);
    setAmount('');
    setCategory('');
    clearError();
    setNote('');
    setDate(today);
    setFee('');
    setDialog(true);
  };
  const open = () => openTransaction();
  const openAccountTransfer = (id: string) => openTransaction('transfer', id);
  const close = () => {
    if (savingRef.current) return;
    if (!allowDiscard(fingerprint(), formBaseline.current, () => window.confirm(transactionCopy[locale].discard))) return;
    setDialog(false);
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (savingRef.current) return;
    const reason=validateTransaction({kind,amount,account,target,category,date,fee,feeCategory},accounts,categories,editing??undefined);
    if(reason){setError({message:reason});return;}
    const n=Number(amount),charge=kind==='transfer'?Number(fee||0):0;
    const draft={kind:kind as TransactionKind,amount:n,account,target,category,date,fee:charge,feeCategory,note};
    if(!transactionInputSchema.safeParse(draft).success){setError({code:'INVALID_BODY',message:'Dữ liệu yêu cầu không hợp lệ.'});return;}
    savingRef.current = true;
    setSaving(true);
    const result=await execute({type:'transaction.save',id:editing?.id??newTransactionId(),originalId:editing?.id,draft});
    if(!result.ok){savingRef.current=false;setSaving(false);setError(result.error);return;}
    if (kind === 'transfer' && charge > 0 && resolveFeeCategory(categories,feeCategory) && feeReplacement) setFeePreference(feeCategory);
    lastManualAccount.current=account;
    if(kind!=='transfer'&&formMode!=='edit')setRecent(old=>({...old,[kind]:recentCategoryIds(old[kind]??[],category)}));
    setTimeout(() => {
      savingRef.current = false;
      setSaving(false);
      setDialog(false);
      onSaved(formMode === 'edit' ? 'transaction-updated' : 'transaction-saved');
      setEditing(null);
    }, 250);
  };

  const reset=useCallback(()=>{
    setDialog(false);setDetail(null);setEditing(null);setConfirmDelete(false);setError(null);
    transactionReturnFocus.current=null;
  },[]);
  const form:TransactionFormProps={close,save,saving,formMode,transactionClose,kind,accountOptions,editing,setKind,setCategory,clearError,amountRef,amount,setAmount,error,account,setAccount,target,setTarget,fee,setFee,feeItem,feeReplacement,feeCategory,expenses,setFeeCategory,category,incomes,suggestions,insufficient,available,date,setDate,note,setNote};
  return {form,dialog,detail,setDetail,detailClose,confirmDelete,setConfirmDelete,selectTransaction,open,openAccountTransfer,populate,removeDetail,reset,feePreference,setFeePreference};
}
