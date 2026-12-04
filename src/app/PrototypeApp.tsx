import '@/components/generated/OverviewResponsive.css';
import { historyTypes } from '@/features/transactions/transaction-presentation';
import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { normalizePath, pathForView, recurringPath, viewForPath } from './routes';
import type { Screens } from './routes';
import { useDraftNavigation } from '@/shared/business/draft-navigation';
import { Button, Textarea, Alert } from '@/shared/ui/Controls';
import { DialogSurface } from '@/shared/ui/DialogSurface';
import { trapDialogTab } from '@/shared/ui/modal-focus';
import { Wallet, X, Info, Check, Pencil, Copy, Trash2, Archive } from 'lucide-react';
import { SettingsEntry, CategoryManagement } from '@/components/categories/CategoryManagement';
import { AccountForm, AdjustmentForm, AccountActionDialog } from '@/components/accounts/AccountForms';
import type { PrototypeAccount, AccountInput } from '@/components/accounts/AccountForms';
import { getAccountDirectory, rowKind, summarizeRows, hasAccountTransactions, isActiveAccount as accountIsActive, rowAccountsActive as transactionAccountsActive, accountActionReason } from '@/components/accounts/account-utils';
import type { AccountAction } from '@/components/accounts/account-utils';
import { DEFAULT_FEE_CATEGORY_ID, categoryReferences, canUseCategory, resolveFeeCategory } from '@/components/categories/category-utils';
import type { CategoryChange } from '@/components/categories/category-utils';
import { CategoryDirectory, getCategoryDirectory } from '@/components/categories/category-directory';
import { AccountSelector, CategorySelector } from '@/shared/business/Selectors';
import { flattenCategories } from '@/shared/business/category-options';
import { AmountInput } from '@/shared/business/AmountInput';
import { DateInput } from '@/shared/business/DateInput';
import { TransactionTypeSelector } from '@/shared/business/TransactionTypeSelector';
import { money } from '@/shared/business/money';
import { allowDiscard } from '@/shared/business/discard';
import { businessDate as localDate, isoDate, validateTransaction, duplicateSelection, defaultAccount, recentCategoryIds, availableBeforeEdit } from '@/components/transactions/transaction-utils';
import type { RecurringAction } from '@/components/recurring/recurring-utils';
import { AccountDirectory } from '@/components/accounts/account-directory';
import { useLedgerSession } from './useLedgerSession';
import { accountDraft, ruleCommand } from './ledger-presentation';
import type { TransactionKind } from '@/api/contracts';
import { transactionInputSchema, ledgerCommandSchema } from '@/api/validation';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import { NekoMascot } from '@/shared/brand/Brand';
import { AppShell } from '@/app/AppShell';
import { OverviewPage } from '@/features/overview/OverviewPage';
import { History } from '@/features/transactions/History';
import { AccountsList } from '@/features/accounts/AccountsList';
import { AccountDetail } from '@/features/accounts/AccountDetail';
import { ruleName } from '@/features/recurring/rule-presentation';

const newTransactionId = () => 'tx-'+crypto.randomUUID();
type AdjustmentDraft = { accountId: string; original?: HistoryRow };

export const PrototypeApp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = normalizePath(location.pathname);
  const view = viewForPath(pathname);
  const previousPath = useRef(pathname);
  const {snapshot,execute,accounts,rows,rules,mock,busy,writeBlocked,reconciled,notice,reconcile,resumeAfterReview,syncRecurring,isBusy}=useLedgerSession();
  const {categories,businessDay,recurringErrors,balances}=snapshot;
  const categoryDirectory = getCategoryDirectory(categories);
  const { expenses, incomes, allHistoryCats } = categoryDirectory;
  const { accountOptions, accountLabel } = getAccountDirectory(accounts);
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
  const totalBalance = Object.values(balances).reduce((sum, value) => sum + value, 0);
  const categoryRefs = categoryReferences(rows, rules);
  const changeCategory = async (change: CategoryChange) => {
    const result=await execute({type:'category.change',change});
    return result.ok?'':result.error.message;
  };
  const currentMonth = businessDay.slice(0, 7);
  const monthlySummary = summarizeRows(rows.filter(r => isoDate(r.date).startsWith(currentMonth)));
  const [currentYear, currentMonthNumber] = currentMonth.split('-');
  const [message, setMessage] = useState(() => view === 'Phân tích' ? 'Bản xem trước Overview · Phân tích sẽ được thiết kế tiếp.' : '');
  const [error, setError] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const selectedAccount = accounts.find(a => a.value === selectedAccountId);
  const [accountForm, setAccountForm] = useState<'create' | 'edit' | null>(null);
  const [adjustment, setAdjustment] = useState<AdjustmentDraft | null>(null);
  const adjustmentAccount = accounts.find(a => a.value === adjustment?.accountId);
  const [accountAction, setAccountAction] = useState<AccountAction | null>(null);
  const isActiveAccount = (id?: string) => accountIsActive(accounts, id);
  const rowAccountsActive = (r: HistoryRow) => transactionAccountsActive(r, accounts);
  const actionReason = (action: AccountAction, a: PrototypeAccount) => accountActionReason(action, a.value, balances[a.value] ?? 0, rows, rules);
  const confirmAccountAction = async () => {
    if (isBusy() || !accountAction || !selectedAccount || actionReason(accountAction, selectedAccount)) return;
    const id = selectedAccount.value;
    const result=await execute({type:'account.action',id,action:accountAction});
    if(!result.ok){setMessage(result.error.message);return;}
    if (accountAction === 'delete') {
      setSelectedAccountId(null);
      setMessage('Đã xóa tài khoản mẫu');
    } else {
      if (accountAction === 'archive') setSelectedAccountId(null);
      setMessage(accountAction === 'archive' ? 'Đã lưu trữ tài khoản' : 'Đã khôi phục tài khoản');
    }
    setAccountAction(null);
  };
  const accountDetailVisible = view === 'Tài khoản' && !!selectedAccount && !detail && !dialog && !accountForm && !adjustment && !accountAction;
  const openAdjustment = (id: string, original?: HistoryRow) => {
    if (!isActiveAccount(id)) return;
    setMessage('');
    setConfirmDelete(false);
    setDetail(null);
    setAdjustment({ accountId: id, original });
  };
  const saveAdjustment = async (delta: number, reason: string) => {
    if (!adjustment || !adjustmentAccount || adjustmentAccount.archived || !Number.isSafeInteger(delta) || delta === 0) return 'Khoản điều chỉnh hoặc tài khoản không hợp lệ.';
    const original = adjustment.original;
    const result=await execute({type:'adjustment.save',id:original?.id??newTransactionId(),originalId:original?.id,account:adjustmentAccount.value,delta,note:reason});
    if(!result.ok)return result.error.message;
    setAdjustment(null);
    setMessage(original ? 'Đã cập nhật điều chỉnh số dư' : 'Đã điều chỉnh số dư');
  };
  const openAddAccount = () => { setSelectedAccountId(null); setMessage(''); setAccountForm('create'); };
  const saveAccount = async (input: AccountInput) => {
    if (accountForm === 'edit' && selectedAccount && !selectedAccount.archived) {
      const id=selectedAccount.value;
      const draft=accountDraft(input);
      // Keep the existing locked opening balance contract.
      if(hasAccountTransactions(rows,id))draft.openingBalance=selectedAccount.openingBalance;
      const result=await execute({type:'account.save',id,draft});
      if(!result.ok)return result.error.message;
      setMessage('Đã cập nhật tài khoản mẫu');
    } else if (accountForm === 'create') {
      const result=await execute({type:'account.save',draft:accountDraft(input)});
      if(!result.ok)return result.error.message;
      setSelectedAccountId(result.accountId??null);
      setMessage('Đã tạo tài khoản mẫu');
    }
    setAccountForm(null);
  };
  // Clear local overlays only after navigation commits; cancelled POP/PUSH leaves drafts intact.
  useLayoutEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    setSelectedAccountId(null);
    setAccountForm(null);
    setAdjustment(null);
    setAccountAction(null);
    setDialog(false);
    setDetail(null);
    setEditing(null);
    setConfirmDelete(false);
    setError('');
    transactionReturnFocus.current = null;
    setMessage(location.state?.notice === 'no-active-accounts' && !accountOptions.length
      ? 'Thêm hoặc khôi phục tài khoản trước khi tạo giao dịch.'
      : view === 'Phân tích' ? 'Bản xem trước Overview · Phân tích sẽ được thiết kế tiếp.' : '');
  }, [pathname, view, location.state, accountOptions.length]);
  const show = (v: string, notice?: 'no-active-accounts') => {
    const path = pathForView(v);
    if (!path) return;
    if (path === pathname) {
      setMessage(notice === 'no-active-accounts' ? 'Thêm hoặc khôi phục tài khoản trước khi tạo giao dịch.' : v === 'Phân tích' ? 'Bản xem trước Overview · Phân tích sẽ được thiết kế tiếp.' : '');
      return;
    }
    void navigate(path, { state: notice ? { notice } : null });
  };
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
    setError('');
    formBaseline.current = JSON.stringify([k, n, a, cat, t, d, r.note ?? '', charge, fc]);
    setDetail(null);
    setDialog(true);
  };
  useEffect(()=>{
    if(!mock)return;
    const sync=()=>{void syncRecurring();};
    const timer=window.setInterval(sync,30000);
    const foreground=()=>{if(document.visibilityState==='visible')sync();};
    window.addEventListener('focus',sync);document.addEventListener('visibilitychange',foreground);
    return ()=>{window.clearInterval(timer);window.removeEventListener('focus',sync);document.removeEventListener('visibilitychange',foreground);};
  },[syncRecurring,mock]);
  const ruleAction=async (action:RecurringAction)=>{
    const command={type:'rule.action' as const,action:ruleCommand(action)};
    if(!ledgerCommandSchema.safeParse(command).success)return 'Dữ liệu yêu cầu không hợp lệ.';
    const result=await execute(command);
    return result.ok?'':result.error.message;
  };
  const removeDetail = async () => {
    if (isBusy() || !detail || !rowAccountsActive(detail)) return;
    const result=await execute({type:'transaction.delete',id:detail.id});
    if(!result.ok){setMessage(result.error.message);return;}
    setConfirmDelete(false);
    setDetail(null);
    setMessage(rowKind(detail) === 'adjustment' ? 'Đã xóa điều chỉnh số dư' : 'Đã xóa giao dịch mẫu');
  };
  useEffect(() => {
    if (!message.startsWith('Đã ')) return;
    const timer = setTimeout(() => setMessage(''), 3000);
    return () => clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    if(dialog){if(window.matchMedia('(min-width:1024px)').matches)amountRef.current?.focus();else transactionClose.current?.focus();}
  }, [dialog]);
  useEffect(()=>{
    if(dialog||detail||adjustment||!transactionReturnFocus.current)return;
    const trigger=transactionReturnFocus.current;transactionReturnFocus.current=null;
    if(trigger.isConnected)trigger.focus({preventScroll:true});
    else document.querySelector<HTMLElement>('.mk-history-scroll')?.focus({preventScroll:true});
  },[dialog,detail,adjustment]);
  const openTransaction = (initialKind = 'expense', sourceId = defaultAccount(accounts,lastManualAccount.current)) => {
    if (!accountOptions.length) { show('Tài khoản', 'no-active-accounts'); return; }
    if (initialKind === 'transfer' && accountOptions.length < 2) { setMessage('Chuyển tiền cần ít nhất 2 tài khoản hoạt động.'); return; }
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
    setError('');
    setNote('');
    setDate(today);
    setFee('');
    setDialog(true);
  };
  const open = () => openTransaction();
  const openAccountTransfer = (id: string) => openTransaction('transfer', id);
  const close = () => {
    if (savingRef.current) return;
    if (!allowDiscard(fingerprint(), formBaseline.current)) return;
    setDialog(false);
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRef.current) return;
    const reason=validateTransaction({kind,amount,account,target,category,date,fee,feeCategory},accounts,categories,editing??undefined);
    if(reason){setError(reason);return;}
    const n=Number(amount),charge=kind==='transfer'?Number(fee||0):0;
    const draft={kind:kind as TransactionKind,amount:n,account,target,category,date,fee:charge,feeCategory,note};
    if(!transactionInputSchema.safeParse(draft).success){setError('Dữ liệu yêu cầu không hợp lệ.');return;}
    savingRef.current = true;
    setSaving(true);
    const result=await execute({type:'transaction.save',id:editing?.id??newTransactionId(),originalId:editing?.id,draft});
    if(!result.ok){savingRef.current=false;setSaving(false);setError(result.error.message);return;}
    if (kind === 'transfer' && charge > 0 && resolveFeeCategory(categories,feeCategory) && feeReplacement) setFeePreference(feeCategory);
    lastManualAccount.current=account;
    if(kind!=='transfer'&&formMode!=='edit')setRecent(old=>({...old,[kind]:recentCategoryIds(old[kind]??[],category)}));
    setTimeout(() => {
      savingRef.current = false;
      setSaving(false);
      setDialog(false);
      setMessage(formMode === 'edit' ? 'Đã cập nhật giao dịch mẫu' : 'Đã lưu giao dịch mẫu');
      setEditing(null);
    }, 250);
  };
  const DetailIcon = allHistoryCats.find(c => c.id === detail?.categoryId)?.Icon ?? detail?.Icon ?? Wallet;
  const screens: Screens = {
    overview: <OverviewPage totalBalance={totalBalance} accountCount={accountOptions.length} monthlySummary={monthlySummary} rows={rows} show={show} selectTransaction={selectTransaction} />,
    history: <History rows={rows} onAdd={open} onSelect={selectTransaction} rules={rules} onRuleAction={ruleAction} feePreference={feePreference} onFeePreference={setFeePreference} tab={pathname === recurringPath ? 'recurring' : 'history'} onTabChange={tab => { const next = tab === 'recurring' ? recurringPath : '/transactions'; if (next !== pathname) void navigate(next); }} />,
    accounts: <AccountsList balances={balances} total={totalBalance} onSelect={setSelectedAccountId} onAdd={openAddAccount} />,
    settings: <SettingsEntry onCategories={() => show('Danh mục')} />,
    categories: <CategoryManagement onBack={() => show('Cài đặt')} refs={categoryRefs} onChange={changeCategory} />,
    notFound: <section className="mk-card"><h2>Trang không tồn tại</h2><p>Kiểm tra đường dẫn hoặc quay về tổng quan.</p><Button variant="primary" onClick={() => show('Tổng quan')}>Về tổng quan</Button></section>,
  };

  return <CategoryDirectory.Provider value={categoryDirectory}><AccountDirectory.Provider value={accounts}><AppShell view={view} show={show} open={open} currentMonthNumber={currentMonthNumber} currentYear={currentYear} overlays={<>
{accountDetailVisible && selectedAccount && <AccountDetail account={selectedAccount} balance={balances[selectedAccount.value] ?? 0} rows={rows} message={message} onClose={() => setSelectedAccountId(null)} onSelectTransaction={selectTransaction} onTransfer={openAccountTransfer} onAdjust={openAdjustment} onAction={setAccountAction} onEdit={() => { setMessage(''); setAccountForm('edit'); }} />}{accountForm && <AccountForm existing={accountForm === 'edit' ? selectedAccount : undefined} openingLocked={accountForm === 'edit' && !!selectedAccount && hasAccountTransactions(rows, selectedAccount.value)} onClose={() => {if(!isBusy())setAccountForm(null);}} onSave={saveAccount} />}{accountAction && selectedAccount && <AccountActionDialog action={accountAction} account={selectedAccount} reason={actionReason(accountAction, selectedAccount)} balance={balances[selectedAccount.value] ?? 0} total={totalBalance} busy={busy} onClose={() => {if(!isBusy())setAccountAction(null);}} onConfirm={confirmAccountAction} />}{adjustment && adjustmentAccount && <AdjustmentForm accountLabel={accountLabel} account={adjustmentAccount} balance={balances[adjustmentAccount.value] ?? 0} original={adjustment.original} onClose={() => { if(isBusy())return;setAdjustment(null); if (adjustment.original) setDetail(adjustment.original); }} onSave={saveAdjustment} />}{detail && <div className="mk-overlay mk-detail-overlay" onClick={() => {
      if(isBusy())return;
      setConfirmDelete(false);
      setDetail(null);
    }}><section className="mk-detail-panel" role="dialog" aria-modal="true" aria-label="Chi tiết giao dịch" onClick={e => e.stopPropagation()} onKeyDown={e => {
        trapDialogTab(e);
        if (e.key === 'Escape' && !isBusy()) {
          if (confirmDelete) setConfirmDelete(false);else setDetail(null);
        }
      }}><div className="mk-section"><h2>Chi tiết giao dịch</h2><button ref={detailClose} aria-label="Đóng chi tiết" onClick={() => {
            if(isBusy())return;
            setConfirmDelete(false);
            setDetail(null);
          }}><X size={24} /></button></div><div className="mk-detail-hero"><span className={'mk-icon ' + (allHistoryCats.find(c => c.id === detail.categoryId)?.tone ?? 'oat')}><DetailIcon size={28} /></span><span>{historyTypes.find(t => t.id === rowKind(detail))?.label}</span><strong className={rowKind(detail) === 'expense' ? 'redText' : rowKind(detail) === 'income' ? 'greenText' : ''}>{rowKind(detail) === 'expense' ? '−' : rowKind(detail) === 'income' ? '+' : rowKind(detail) === 'adjustment' ? detail.amount < 0 ? '−' : '+' : ''}{money(Math.abs(detail.amount))}</strong></div><dl className="mk-detail-fields">{rowKind(detail) === 'transfer' ? <><dt>Tài khoản nguồn</dt><dd>{accountLabel(detail.source)}</dd><dt>Tài khoản đích</dt><dd>{accountLabel(detail.target)}</dd><dt>Phí chuyển tiền</dt><dd>{money(detail.fee ?? 0)}</dd>{!!detail.fee && <><dt>Danh mục phí</dt><dd>{allHistoryCats.find(c => c.id === detail.feeCategoryId)?.path ?? '—'}{allHistoryCats.find(c => c.id === detail.feeCategoryId)?.archived ? ' · Đã lưu trữ' : ''}</dd></>}</> : <><dt>Tài khoản</dt><dd>{accountLabel(detail.account)}</dd>{rowKind(detail) !== 'adjustment' && <><dt>Danh mục</dt><dd>{allHistoryCats.find(c => c.id === detail.categoryId)?.path ?? detail.name}{allHistoryCats.find(c => c.id === detail.categoryId)?.archived ? ' · Đã lưu trữ' : ''}</dd></>}</>}<dt>Ngày giao dịch</dt><dd>{detail.date}</dd><dt>Ghi chú</dt><dd>{detail.note || '—'}</dd></dl>{!rowAccountsActive(detail) ? <><p className="mk-warning"><Archive size={18} />Giao dịch chỉ đọc. Khôi phục tất cả tài khoản liên quan trước khi chỉnh sửa hoặc xóa.</p>{rowKind(detail)!=='adjustment'&&<div className="mk-detail-actions"><button disabled={!accountOptions.length||rowKind(detail)==='transfer'&&accountOptions.length<2} onClick={()=>populate(detail,'duplicate')}><Copy size={18}/>Sao chép</button><small>Chọn lại tài khoản đang hoạt động trong bản sao.</small></div>}</> : confirmDelete ? <div className="mk-delete-confirm" role="alert"><h3>Xóa giao dịch này?</h3><p>{rowKind(detail) === 'adjustment' ? 'Khoản chênh lệch sẽ được hoàn tác khỏi số dư. Không ảnh hưởng thu chi hoặc ngân sách. Không thể hoàn tác thao tác xóa.' : 'Số dư và tổng thu chi sẽ được tính lại. Không thể hoàn tác.'}</p><div className="mk-detail-actions"><button onClick={() => setConfirmDelete(false)}>Hủy</button><Button variant="danger" loading={busy} onClick={removeDetail}>Xác nhận xóa</Button></div></div> : <div className="mk-detail-actions"><Button variant="primary" onClick={() => rowKind(detail) === 'adjustment' ? openAdjustment(detail.account, detail) : populate(detail, 'edit')}><Pencil size={18} /> Chỉnh sửa</Button>{rowKind(detail) !== 'adjustment' && <button onClick={() => populate(detail, 'duplicate')}><Copy size={18} /> Sao chép</button>}<button className="mk-detail-delete" onClick={() => setConfirmDelete(true)}><Trash2 size={18} /> Xóa giao dịch</button></div>}</section></div>}{dialog && <DialogSurface kind="form" aria-labelledby="mk-title" onDismiss={close} onSubmit={save} manageFocus={false} busy={saving}><div className="mk-section"><h2 id="mk-title">{formMode === "edit" ? "Chỉnh sửa giao dịch" : formMode === "duplicate" ? "Sao chép giao dịch" : "Thêm giao dịch"}</h2><button ref={transactionClose} type="button" aria-label="Đóng" onClick={close}><X /></button></div><TransactionTypeSelector value={kind} transferDisabled={accountOptions.length < 2} allowed={formMode === 'edit' ? rowKind(editing!) === 'transfer' ? ['transfer'] : ['expense', 'income'] : undefined} onChange={v => {setKind(v);setCategory('');setError('');}} />{accountOptions.length < 2 && <small>Chuyển khoản cần ít nhất 2 tài khoản hoạt động.</small>}<label className="mk-amount-box">Số tiền<div className={'mk-amount-field ' + (kind === 'expense' ? 'redText' : kind === 'income' ? 'greenText' : '')}><AmountInput ref={amountRef} aria-label="Số tiền" digits={amount} onDigitsChange={digits => {
              setAmount(digits);
              setError('');
            }} onFocus={e => e.target.select()} placeholder="0" maxLength={21} /><span>₫</span></div>{error && (!Number.isSafeInteger(Number(amount)) || Number(amount) <= 0) && <small className="redText">Nhập số tiền nguyên lớn hơn 0.</small>}</label><AccountSelector label={kind === 'transfer' ? 'Tài khoản nguồn' : 'Tài khoản'} value={account} options={accountOptions} onChange={v => {
          setAccount(v);
          if (v === target) setTarget(formMode==='duplicate'?'':(accountOptions.find(o=>o.value!==v)?.value??''));
        }} />{kind === 'transfer' ? <><AccountSelector label="Tài khoản đích" value={target} options={accountOptions.filter(o => o.value !== account)} onChange={setTarget} /><label>Phí chuyển tiền (không bắt buộc)<AmountInput placeholder="0 ₫" digits={fee} onDigitsChange={setFee} /></label>{Number(fee) > 0 && <div className="mk-fee-info">{feeItem && !feeReplacement ? <span>Danh mục phí: {feeItem.path}{feeItem.archived ? ' · Đã lưu trữ' : ''}</span> : <CategorySelector label="Danh mục phí" retainedId={formMode === 'edit' ? editing?.feeCategoryId : undefined} value={feeCategory} groups={expenses} onChange={setFeeCategory} />}<b>Tổng tiền trừ nguồn: {money(Number(amount || 0) + Number(fee))}</b></div>}</> : <><CategorySelector retainedId={formMode === 'edit' && editing && rowKind(editing) === kind ? editing.categoryId : undefined} key={kind} value={category} groups={kind === 'income' ? incomes : expenses} onChange={setCategory} />{formMode==='create'&&suggestions.length > 0 && <div className="mk-recent"><div className="mk-recent-label">Sử dụng gần đây</div><div className="mk-recent-grid">{suggestions.map(o => <button key={o.id} type="button" aria-pressed={category === o.id} className={'mk-recent-item ' + (category === o.id ? 'chosen' : '')} onClick={() => setCategory(o.id)}><span className={'mk-select-icon ' + o.tone}><o.Icon size={18} /></span><b>{o.value}</b>{o.path !== o.value && <small>{o.path.split(' / ')[0]}</small>}{category === o.id && <Check size={14} className="mk-recent-check" />}</button>)}</div></div>}</>}{insufficient && <div className="mk-warning" role="status"><Info size={18} /><span>Số dư hiện tại {money(available)}. Giao dịch có thể làm số dư âm, bạn vẫn có thể lưu.</span></div>}<label>Ngày giao dịch<DateInput value={date} onChange={e => setDate(e.target.value)} /></label><div className="mk-quick-date">{[[0, 'Hôm nay'], [-1, 'Hôm qua']].map(([d, l]) => <button type="button" key={l} className={date === localDate(Number(d)) ? 'chosen' : ''} onClick={() => setDate(localDate(Number(d)))}>{l}</button>)}</div><label>Ghi chú (không bắt buộc)<Textarea value={note} onChange={e => setNote(e.target.value)} rows={2} /></label>{error && <Alert>{error}</Alert>}<Button variant="primary" type="submit" loading={saving}>{saving ? "Đang lưu…" : "Lưu giao dịch"}</Button></DialogSurface>}</>}>
{notice&&<div className="mk-message" role="alert"><div>{notice}{writeBlocked&&<><Button loading={busy} onClick={()=>void reconcile()}>Đối chiếu dữ liệu</Button>{reconciled&&<Button disabled={busy} onClick={()=>{if(window.confirm('Đã kiểm tra dữ liệu. Thao tác trước có thể đã được ghi; không gửi lại nếu chưa chắc chắn.'))resumeAfterReview();}}>Đã kiểm tra, mở lại thao tác ghi</Button>}</>}</div></div>}{recurringErrors.length>0&&<div className="mk-message mk-recurring-error" role="alert"><div><b>Chưa xử lý được kỳ định kỳ</b>{recurringErrors.map(e=><small key={e.id}>{ruleName(rules.find(r=>r.id===e.id)!,allHistoryCats)}: {e.message}</small>)}</div><button type="button" disabled={busy||writeBlocked||!mock} onClick={()=>void syncRecurring()}>Thử lại</button></div>}{message && !accountDetailVisible && <div role="status" className={"mk-message " + (message.startsWith("Đã ") ? "mk-neko-success" : "")}>{message.startsWith("Đã ") ? <NekoMascot mood="happy" className="mk-neko-toast" /> : <Info size={18} />}{message}<button aria-label="Đóng thông báo" onClick={() => setMessage('')}><X size={18} /></button></div>}<Outlet context={screens} />
</AppShell></AccountDirectory.Provider></CategoryDirectory.Provider>;
};
