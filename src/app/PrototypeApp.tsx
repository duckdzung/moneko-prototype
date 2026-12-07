import { useState, useRef, useEffect, useLayoutEffect, useMemo, useCallback } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { normalizePath, recurringPath, reportsPath, routes, viewForPath } from './routes';
import type { RouteId, Screens } from './routes';
import { shellCopy } from './shell-copy';
import { Button } from '@/shared/ui/Controls';
import { useLocale, useSetLocale } from '@/shared/i18n/locale';
import type { Locale } from '@/shared/i18n/locale';
import { X, Info } from 'lucide-react';
import { SettingsEntry, CategoryManagement } from '@/components/categories/CategoryManagement';
import { AccountForm, AdjustmentForm, AccountActionDialog } from '@/components/accounts/AccountForms';
import type { PrototypeAccount, AccountInput } from '@/components/accounts/AccountForms';
import { accountNoticeMessage } from '@/components/accounts/account-copy';
import type { AccountNotice, AccountSaveError } from '@/components/accounts/account-copy';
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
import { occurrenceErrorNotice } from '@/features/recurring/recurring-copy';
import type { RecurringError } from '@/features/recurring/recurring-copy';

import { useTransactionController, newTransactionId } from '@/features/transactions/useTransactionController';
import { TransactionForm } from '@/features/transactions/TransactionForm';
import { transactionDeleteMessage, transactionSaveMessages } from '@/features/transactions/transaction-copy';
import type { TransactionDeleteFeedback, TransactionSaveOutcome } from '@/features/transactions/transaction-copy';
type AdjustmentDraft = { accountId: string; original?: HistoryRow };
type AppMessage = { kind: 'no-active-accounts' | 'transfer-needs-accounts' } | { kind: 'transaction-save'; outcome: TransactionSaveOutcome } | TransactionDeleteFeedback | AccountNotice;

export const PrototypeApp = () => {
  const locale = useLocale();
  const setLocale = useSetLocale();
  const copy = shellCopy[locale];
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = normalizePath(location.pathname);
  const view = viewForPath(pathname);
  const previousPath = useRef(pathname);
  const {snapshot,execute,accounts,rows,rules,mock,busy,writeBlocked,reconciled,notice,reconcile,resumeAfterReview,syncRecurring,isBusy}=useLedgerSession();
  const {categories,businessDay,recurringErrors,balances}=snapshot;
  const categoryDirectory = getCategoryDirectory(categories);
  const { allHistoryCats } = categoryDirectory;
  const { accountOptions } = getAccountDirectory(accounts);
  const totalBalance = Object.values(balances).reduce((sum, value) => sum + value, 0);
  const categoryRefs = categoryReferences(rows, rules, budgetCategoryReferences(snapshot.budgets,businessDay));
  const budgetViews=useMemo(()=>snapshot.budgets.map(series=>({series,periods:projectBudgetSeries(series,snapshot.businessDay,snapshot.transactions,snapshot.categories)})),[snapshot]);
  const overviewBudgets=budgetViews.flatMap(b=>b.periods.filter(p=>p.phase==='current')).sort((a,b)=>b.percent-a.percent).slice(0,3);
  const changeCategory = async (change: CategoryChange) => {
    const result=await execute({type:'category.change',change});
    return result.ok ? null : result.error;
  };
  const currentMonth = businessDay.slice(0, 7);
  const monthlySummary = summarizeRows(rows.filter(r => isoDate(r.date).startsWith(currentMonth)));
  const [currentYear, currentMonthNumber] = currentMonth.split('-');
  const [message, setAppMessage] = useState<AppMessage | null>(null);
  const onTransactionSaved = useCallback((outcome: TransactionSaveOutcome) => {
    setAppMessage({ kind: 'transaction-save', outcome });
  }, []);
  const success = message?.kind === 'transaction-save' || message?.kind === 'transaction-deleted'
    || message?.kind === 'account-success';
  const statusText = message?.kind === 'transaction-save' ? transactionSaveMessages[locale][message.outcome]
    : message?.kind === 'transaction-deleted' || message?.kind === 'transaction-delete-error' ? transactionDeleteMessage(locale, message)
    : message?.kind === 'account-success' || message?.kind === 'account-action-error' ? accountNoticeMessage(locale, message)
    : message?.kind === 'no-active-accounts' ? copy.noActiveAccounts
    : message?.kind === 'transfer-needs-accounts' ? copy.transferNeedsAccounts : undefined;
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const selectedAccount = accounts.find(a => a.value === selectedAccountId);
  const [accountForm, setAccountForm] = useState<'create' | 'edit' | null>(null);
  const [adjustment, setAdjustment] = useState<AdjustmentDraft | null>(null);
  const adjustmentAccount = accounts.find(a => a.value === adjustment?.accountId);
  const [accountAction, setAccountAction] = useState<AccountAction | null>(null);
  const isActiveAccount = (id?: string) => accountIsActive(accounts, id);
  const rowAccountsActive = (r: HistoryRow) => transactionAccountsActive(r, accounts);
  const show = (route: RouteId, notice?: 'no-active-accounts') => {
    const path = routes[route];
    if (path === pathname) {
      setAppMessage(notice === 'no-active-accounts' ? { kind: notice } : null);
      return;
    }
    void navigate(path, { state: notice ? { notice } : null });
  };
  const {form,dialog,detail,setDetail,detailClose,confirmDelete,setConfirmDelete,selectTransaction,open,openAccountTransfer,populate,removeDetail,reset:resetTransaction,feePreference,setFeePreference}=useTransactionController({
    accounts,accountOptions,categories,balances,categoryDirectory,execute,isBusy,adjustmentOpen:!!adjustment,
    onTransferNeedsAccounts:()=>setAppMessage({ kind: 'transfer-needs-accounts' }),
    onNoActiveAccounts:()=>show('accounts','no-active-accounts'),
    onSaved:onTransactionSaved,
    onDeleteFeedback:setAppMessage,
  });
  const actionReason = (action: AccountAction, a: PrototypeAccount) => accountActionReason(action, a.value, balances[a.value] ?? 0, rows, rules)||(action==='delete'?budgetAccountDeleteReason(snapshot.budgets,a.value):'');
  const confirmAccountAction = async () => {
    if (isBusy() || !accountAction || !selectedAccount || actionReason(accountAction, selectedAccount)) return;
    const id = selectedAccount.value;
    const result=await execute({type:'account.action',id,action:accountAction});
    if (!result.ok) {
      setAppMessage({ kind: 'account-action-error', error: result.error });
      return;
    }
    if (accountAction === 'delete') {
      setSelectedAccountId(null);
      setAppMessage({ kind: 'account-success', outcome: 'deleted' });
    } else {
      if (accountAction === 'archive') setSelectedAccountId(null);
      setAppMessage({ kind: 'account-success', outcome: accountAction === 'archive' ? 'archived' : 'restored' });
    }
    setAccountAction(null);
  };
  const accountDetailVisible = view === 'accounts' && !!selectedAccount && !detail && !dialog && !accountForm && !adjustment && !accountAction;
  const accountDetailSuccess: { text: string; lang: Locale } | undefined = success && statusText ? {
    text: statusText,
    lang: locale,
  } : undefined;
  const openAdjustment = (id: string, original?: HistoryRow) => {
    if (!isActiveAccount(id)) return;
    setAppMessage(null);
    setConfirmDelete(false);
    setDetail(null);
    setAdjustment({ accountId: id, original });
  };
  const saveAdjustment = async (delta: number, reason: string): Promise<AccountSaveError | undefined> => {
    if (!adjustment || !adjustmentAccount || adjustmentAccount.archived || !Number.isSafeInteger(delta) || delta === 0) return { key: 'invalidAdjustment' };
    const original = adjustment.original;
    const result=await execute({type:'adjustment.save',id:original?.id??newTransactionId(),originalId:original?.id,account:adjustmentAccount.value,delta,note:reason});
    if(!result.ok)return result.error;
    setAdjustment(null);
    setAppMessage({ kind: 'account-success', outcome: original ? 'adjustment-updated' : 'adjusted' });
  };
  const openAddAccount = () => { setSelectedAccountId(null); setAppMessage(null); setAccountForm('create'); };
  const saveAccount = async (input: AccountInput): Promise<AccountSaveError | undefined> => {
    if (accountForm === 'edit' && selectedAccount && !selectedAccount.archived) {
      const id=selectedAccount.value;
      const draft=accountDraft(input);
      // Keep the existing locked opening balance contract.
      if(hasAccountTransactions(rows,id))draft.openingBalance=selectedAccount.openingBalance;
      const result=await execute({type:'account.save',id,draft});
      if(!result.ok)return result.error;
      setAppMessage({ kind: 'account-success', outcome: 'updated' });
    } else if (accountForm === 'create') {
      const result=await execute({type:'account.save',draft:accountDraft(input)});
      if(!result.ok)return result.error;
      setSelectedAccountId(result.accountId??null);
      setAppMessage({ kind: 'account-success', outcome: 'created' });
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
    setAppMessage(location.state?.notice === 'no-active-accounts' && !accountOptions.length
      ? { kind: 'no-active-accounts' }
      : null);
  }, [pathname, location.state, accountOptions.length, resetTransaction]);
  useEffect(()=>{
    if(!mock)return;
    const sync=()=>{void syncRecurring();};
    const timer=window.setInterval(sync,30000);
    const foreground=()=>{if(document.visibilityState==='visible')sync();};
    window.addEventListener('focus',sync);document.addEventListener('visibilitychange',foreground);
    return ()=>{window.clearInterval(timer);window.removeEventListener('focus',sync);document.removeEventListener('visibilitychange',foreground);};
  },[syncRecurring,mock]);
  const ruleAction=async (action:RecurringAction):Promise<RecurringError | null>=>{
    const command={type:'rule.action' as const,action:ruleCommand(action)};
    if(!ledgerCommandSchema.safeParse(command).success)return {key:'invalidDraft'};
    const result=await execute(command);
    return result.ok?null:result.error;
  };
  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setAppMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [message, success]);
  // Preserve existing diagnostics in Vietnamese without assigning them a language.
  // English uses a safe summary rather than translating unknown text.
  const sessionNotice = notice && ('diagnostic' in notice
    ? locale === 'vi' && notice.diagnostic ? <span lang="">{notice.diagnostic}</span> : copy.sessionNotice[notice.kind]
    : copy.recovery[notice.kind]);
  const nextLocale = locale === 'vi' ? 'en' : 'vi';
  const screens: Screens = {
    overview: <OverviewPage totalBalance={totalBalance} accountCount={accountOptions.length} monthlySummary={monthlySummary} rows={rows} budgets={overviewBudgets} openAccounts={() => show('accounts')} openBudgets={() => show('insights')} openTransactions={() => show('transactions')} openReports={()=>void navigate(reportsPath)} selectTransaction={selectTransaction} />,
    insights: <><InsightsTabs active="budgets" onChange={tab=>{if(tab==='reports')void navigate(reportsPath);}}/><BudgetsPage snapshot={snapshot} budgets={budgetViews} rows={rows} blocked={busy||writeBlocked} execute={execute} onSelectTransaction={selectTransaction} /></>,
    reports: <><InsightsTabs active="reports" onChange={tab=>{if(tab==='budgets')void navigate(routes.insights);}}/><ReportsPage snapshot={snapshot} rows={rows} onSelectTransaction={selectTransaction}/></>,
    history: <History rows={rows} onAdd={open} onSelect={selectTransaction} rules={rules} onRuleAction={ruleAction} feePreference={feePreference} onFeePreference={setFeePreference} tab={pathname === recurringPath ? 'recurring' : 'history'} onTabChange={tab => { const next = tab === 'recurring' ? recurringPath : routes.transactions; if (next !== pathname) void navigate(next); }} />,
    accounts: <AccountsList balances={balances} total={totalBalance} onSelect={setSelectedAccountId} onAdd={openAddAccount} />,
    settings: <>
      <SettingsEntry onCategories={() => show('categories')} />
      <Button lang={nextLocale} onClick={() => setLocale(nextLocale)}>{copy.nextLocaleLabel}</Button>
    </>,
    categories: <CategoryManagement onBack={() => show('settings')} refs={categoryRefs} onChange={changeCategory} />,
    notFound: <section className="mk-card"><h2>{copy.notFound.title}</h2><p>{copy.notFound.description}</p><Button variant="primary" onClick={() => show('overview')}>{copy.notFound.back}</Button></section>,
  };

  return <CategoryDirectory.Provider value={categoryDirectory}><AccountDirectory.Provider value={accounts}>
    <AppShell view={view} show={show} open={open} currentMonthNumber={currentMonthNumber} currentYear={currentYear} contentLang={locale} overlays={<>
      {(accountDetailVisible || accountForm || accountAction || adjustment) && <div lang={locale}>
        {accountDetailVisible && selectedAccount && <AccountDetail account={selectedAccount} balance={balances[selectedAccount.value] ?? 0} rows={rows} successMessage={accountDetailSuccess} onClose={() => setSelectedAccountId(null)} onSelectTransaction={selectTransaction} onTransfer={openAccountTransfer} onAdjust={openAdjustment} onAction={setAccountAction} onEdit={() => { setAppMessage(null); setAccountForm('edit'); }} />}
        {accountForm && <AccountForm existing={accountForm === 'edit' ? selectedAccount : undefined} openingLocked={accountForm === 'edit' && !!selectedAccount && hasAccountTransactions(rows, selectedAccount.value)} onClose={() => {if(!isBusy())setAccountForm(null);}} onSave={saveAccount} />}
        {accountAction && selectedAccount && <AccountActionDialog action={accountAction} account={selectedAccount} reason={actionReason(accountAction, selectedAccount)} balance={balances[selectedAccount.value] ?? 0} total={totalBalance} busy={busy} onClose={() => {if(!isBusy())setAccountAction(null);}} onConfirm={confirmAccountAction} />}
        {adjustment && adjustmentAccount && <AdjustmentForm account={adjustmentAccount} balance={balances[adjustmentAccount.value] ?? 0} original={adjustment.original} onClose={() => { if(isBusy())return;setAdjustment(null); if (adjustment.original) setDetail(adjustment.original); }} onSave={saveAdjustment} />}
      </div>}
      {detail && <TransactionDetail detail={detail} detailClose={detailClose} isBusy={isBusy} busy={busy} confirmDelete={confirmDelete} setConfirmDelete={setConfirmDelete} setDetail={setDetail} allHistoryCats={allHistoryCats} activeAccountCount={accountOptions.length} rowAccountsActive={rowAccountsActive} populate={populate} openAdjustment={openAdjustment} removeDetail={removeDetail} />}
      {dialog && <TransactionForm {...form} />}
    </>}>
      {sessionNotice && <div className="mk-message" lang={locale} role="alert"><div>
        {sessionNotice}
        {writeBlocked && <>
          <Button loading={busy} onClick={() => void reconcile()}>{copy.recovery.reconcile}</Button>
          {reconciled && <Button disabled={busy} onClick={() => {
            if (window.confirm(copy.recovery.confirmResume)) resumeAfterReview();
          }}>{copy.recovery.resume}</Button>}
        </>}
      </div></div>}
      {recurringErrors.length > 0 && <div className="mk-message mk-recurring-error" lang={locale} role="alert">
        <div><b>{copy.recurringError}</b>{recurringErrors.map(e => <small key={e.id}>{occurrenceErrorNotice(locale, ruleName(rules.find(r => r.id === e.id), allHistoryCats, locale), e.message)}</small>)}</div>
        <button type="button" disabled={busy || writeBlocked || !mock} onClick={() => void syncRecurring()}>{copy.retry}</button>
      </div>}
      {statusText && !accountDetailVisible && <div role="status" lang={locale} className={'mk-message ' + (success ? 'mk-neko-success' : '')}>
        {success ? <NekoMascot mood="happy" className="mk-neko-toast" /> : <Info size={18} />}
        {statusText}
        <button aria-label={copy.dismissNotice} onClick={() => setAppMessage(null)}><X size={18} /></button>
      </div>}
      <Outlet context={screens} />
    </AppShell>
  </AccountDirectory.Provider></CategoryDirectory.Provider>;
};
