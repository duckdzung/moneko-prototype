import { useState, useRef, useEffect, useLayoutEffect, useMemo } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { normalizePath, pathForView, recurringPath, reportsPath, viewForPath } from './routes';
import type { Screens } from './routes';
import { Button } from '@/shared/ui/Controls';
import { X, Info } from 'lucide-react';
import { SettingsEntry, CategoryManagement } from '@/components/categories/CategoryManagement';
import { AccountForm, AdjustmentForm, AccountActionDialog } from '@/components/accounts/AccountForms';
import type { PrototypeAccount, AccountInput } from '@/components/accounts/AccountForms';
import { getAccountDirectory, summarizeRows, hasAccountTransactions, isActiveAccount as accountIsActive, rowAccountsActive as transactionAccountsActive, accountActionReason } from '@/components/accounts/account-utils';
import type { AccountAction } from '@/components/accounts/account-utils';
import { categoryReferences } from '@/components/categories/category-utils';
import { budgetCategoryReferences, budgetAccountDeleteReason, projectBudgetSeries } from '@/domain/budget-lifecycle';
import type { CategoryChange } from '@/components/categories/category-utils';
import { CategoryDirectory, getCategoryDirectory } from '@/components/categories/category-directory';
import { isoDate } from '@/components/transactions/transaction-utils';
import type { RecurringAction } from '@/components/recurring/recurring-utils';
import { AccountDirectory } from '@/components/accounts/account-directory';
import { useLedgerSession } from './useLedgerSession';
import { accountDraft, ruleCommand } from './ledger-presentation';
import { ledgerCommandSchema } from '@/api/validation';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import { NekoMascot } from '@/shared/brand/Brand';
import { AppShell } from '@/app/AppShell';
import { OverviewPage } from '@/features/overview/OverviewPage';
import { BudgetsPage } from '@/features/budgets/BudgetsPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { InsightsTabs } from '@/features/reports/InsightsTabs';
import { History } from '@/features/transactions/History';
import { TransactionDetail } from '@/features/transactions/TransactionDetail';
import { AccountsList } from '@/features/accounts/AccountsList';
import { AccountDetail } from '@/features/accounts/AccountDetail';
import { ruleName } from '@/features/recurring/rule-presentation';

import { useTransactionController, newTransactionId } from '@/features/transactions/useTransactionController';
import { TransactionForm } from '@/features/transactions/TransactionForm';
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
  const { allHistoryCats } = categoryDirectory;
  const { accountOptions, accountLabel } = getAccountDirectory(accounts);
  const totalBalance = Object.values(balances).reduce((sum, value) => sum + value, 0);
  const categoryRefs = categoryReferences(rows, rules, budgetCategoryReferences(snapshot.budgets,businessDay));
  const budgetViews=useMemo(()=>snapshot.budgets.map(series=>({series,periods:projectBudgetSeries(series,snapshot.businessDay,snapshot.transactions,snapshot.categories)})),[snapshot]);
  const overviewBudgets=budgetViews.flatMap(b=>b.periods.filter(p=>p.phase==='current')).sort((a,b)=>b.percent-a.percent).slice(0,3);
  const changeCategory = async (change: CategoryChange) => {
    const result=await execute({type:'category.change',change});
    return result.ok?'':result.error.message;
  };
  const currentMonth = businessDay.slice(0, 7);
  const monthlySummary = summarizeRows(rows.filter(r => isoDate(r.date).startsWith(currentMonth)));
  const [currentYear, currentMonthNumber] = currentMonth.split('-');
  const [message, setMessage] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const selectedAccount = accounts.find(a => a.value === selectedAccountId);
  const [accountForm, setAccountForm] = useState<'create' | 'edit' | null>(null);
  const [adjustment, setAdjustment] = useState<AdjustmentDraft | null>(null);
  const adjustmentAccount = accounts.find(a => a.value === adjustment?.accountId);
  const [accountAction, setAccountAction] = useState<AccountAction | null>(null);
  const isActiveAccount = (id?: string) => accountIsActive(accounts, id);
  const rowAccountsActive = (r: HistoryRow) => transactionAccountsActive(r, accounts);
  const show = (v: string, notice?: 'no-active-accounts') => {
    const path = pathForView(v);
    if (!path) return;
    if (path === pathname) {
      setMessage(notice === 'no-active-accounts' ? 'Thêm hoặc khôi phục tài khoản trước khi tạo giao dịch.' : '');
      return;
    }
    void navigate(path, { state: notice ? { notice } : null });
  };
  const {form,dialog,detail,setDetail,detailClose,confirmDelete,setConfirmDelete,selectTransaction,open,openAccountTransfer,populate,removeDetail,reset:resetTransaction,feePreference,setFeePreference}=useTransactionController({
    accounts,accountOptions,categories,balances,categoryDirectory,execute,isBusy,adjustmentOpen:!!adjustment,setMessage,
    onNoActiveAccounts:()=>show('Tài khoản','no-active-accounts'),
  });
  const actionReason = (action: AccountAction, a: PrototypeAccount) => accountActionReason(action, a.value, balances[a.value] ?? 0, rows, rules)||(action==='delete'?budgetAccountDeleteReason(snapshot.budgets,a.value):'');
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
    resetTransaction();
    setMessage(location.state?.notice === 'no-active-accounts' && !accountOptions.length
      ? 'Thêm hoặc khôi phục tài khoản trước khi tạo giao dịch.'
      : '');
  }, [pathname, view, location.state, accountOptions.length, resetTransaction]);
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
  useEffect(() => {
    if (!message.startsWith('Đã ')) return;
    const timer = setTimeout(() => setMessage(''), 3000);
    return () => clearTimeout(timer);
  }, [message]);
  const screens: Screens = {
    overview: <OverviewPage totalBalance={totalBalance} accountCount={accountOptions.length} monthlySummary={monthlySummary} rows={rows} budgets={overviewBudgets} show={show} openReports={()=>void navigate(reportsPath)} selectTransaction={selectTransaction} />,
    insights: <><InsightsTabs active="budgets" onChange={tab=>{if(tab==='reports')void navigate(reportsPath);}}/><BudgetsPage snapshot={snapshot} budgets={budgetViews} rows={rows} blocked={busy||writeBlocked} execute={execute} onSelectTransaction={selectTransaction} /></>,
    reports: <><InsightsTabs active="reports" onChange={tab=>{if(tab==='budgets')void navigate('/insights');}}/><ReportsPage snapshot={snapshot} rows={rows} onSelectTransaction={selectTransaction}/></>,
    history: <History rows={rows} onAdd={open} onSelect={selectTransaction} rules={rules} onRuleAction={ruleAction} feePreference={feePreference} onFeePreference={setFeePreference} tab={pathname === recurringPath ? 'recurring' : 'history'} onTabChange={tab => { const next = tab === 'recurring' ? recurringPath : '/transactions'; if (next !== pathname) void navigate(next); }} />,
    accounts: <AccountsList balances={balances} total={totalBalance} onSelect={setSelectedAccountId} onAdd={openAddAccount} />,
    settings: <SettingsEntry onCategories={() => show('Danh mục')} />,
    categories: <CategoryManagement onBack={() => show('Cài đặt')} refs={categoryRefs} onChange={changeCategory} />,
    notFound: <section className="mk-card"><h2>Trang không tồn tại</h2><p>Kiểm tra đường dẫn hoặc quay về tổng quan.</p><Button variant="primary" onClick={() => show('Tổng quan')}>Về tổng quan</Button></section>,
  };

  return <CategoryDirectory.Provider value={categoryDirectory}><AccountDirectory.Provider value={accounts}><AppShell view={view} show={show} open={open} currentMonthNumber={currentMonthNumber} currentYear={currentYear} overlays={<>
{accountDetailVisible && selectedAccount && <AccountDetail account={selectedAccount} balance={balances[selectedAccount.value] ?? 0} rows={rows} message={message} onClose={() => setSelectedAccountId(null)} onSelectTransaction={selectTransaction} onTransfer={openAccountTransfer} onAdjust={openAdjustment} onAction={setAccountAction} onEdit={() => { setMessage(''); setAccountForm('edit'); }} />}{accountForm && <AccountForm existing={accountForm === 'edit' ? selectedAccount : undefined} openingLocked={accountForm === 'edit' && !!selectedAccount && hasAccountTransactions(rows, selectedAccount.value)} onClose={() => {if(!isBusy())setAccountForm(null);}} onSave={saveAccount} />}{accountAction && selectedAccount && <AccountActionDialog action={accountAction} account={selectedAccount} reason={actionReason(accountAction, selectedAccount)} balance={balances[selectedAccount.value] ?? 0} total={totalBalance} busy={busy} onClose={() => {if(!isBusy())setAccountAction(null);}} onConfirm={confirmAccountAction} />}{adjustment && adjustmentAccount && <AdjustmentForm accountLabel={accountLabel} account={adjustmentAccount} balance={balances[adjustmentAccount.value] ?? 0} original={adjustment.original} onClose={() => { if(isBusy())return;setAdjustment(null); if (adjustment.original) setDetail(adjustment.original); }} onSave={saveAdjustment} />}{detail && <TransactionDetail detail={detail} detailClose={detailClose} isBusy={isBusy} busy={busy} confirmDelete={confirmDelete} setConfirmDelete={setConfirmDelete} setDetail={setDetail} allHistoryCats={allHistoryCats} accountLabel={accountLabel} activeAccountCount={accountOptions.length} rowAccountsActive={rowAccountsActive} populate={populate} openAdjustment={openAdjustment} removeDetail={removeDetail} />}{dialog && <TransactionForm {...form} />}</>}>
{notice&&<div className="mk-message" role="alert"><div>{notice}{writeBlocked&&<><Button loading={busy} onClick={()=>void reconcile()}>Đối chiếu dữ liệu</Button>{reconciled&&<Button disabled={busy} onClick={()=>{if(window.confirm('Đã kiểm tra dữ liệu. Thao tác trước có thể đã được ghi; không gửi lại nếu chưa chắc chắn.'))resumeAfterReview();}}>Đã kiểm tra, mở lại thao tác ghi</Button>}</>}</div></div>}{recurringErrors.length>0&&<div className="mk-message mk-recurring-error" role="alert"><div><b>Chưa xử lý được kỳ định kỳ</b>{recurringErrors.map(e=><small key={e.id}>{ruleName(rules.find(r=>r.id===e.id)!,allHistoryCats)}: {e.message}</small>)}</div><button type="button" disabled={busy||writeBlocked||!mock} onClick={()=>void syncRecurring()}>Thử lại</button></div>}{message && !accountDetailVisible && <div role="status" className={"mk-message " + (message.startsWith("Đã ") ? "mk-neko-success" : "")}>{message.startsWith("Đã ") ? <NekoMascot mood="happy" className="mk-neko-toast" /> : <Info size={18} />}{message}<button aria-label="Đóng thông báo" onClick={() => setMessage('')}><X size={18} /></button></div>}<Outlet context={screens} />
</AppShell></AccountDirectory.Provider></CategoryDirectory.Provider>;
};
