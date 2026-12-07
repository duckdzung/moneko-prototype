import { NekoMascot } from '@/shared/brand/Brand';
import React, { useState, useRef, useEffect } from 'react';
import { Button, Input, Textarea, Checkbox, Alert } from '@/shared/ui/Controls';
import { DialogSurface } from '@/shared/ui/DialogSurface';
import { trapDialogTab } from '@/shared/ui/modal-focus';
import { Plus, ChevronRight, X, Info, Calendar, Pencil, Trash2 } from 'lucide-react';
import { canUseCategory, resolveFeeCategory } from '@/components/categories/category-utils';
import { CategoryDirectory } from '@/components/categories/category-directory';
import { AccountSelector, CategorySelector } from '@/shared/business/Selectors';
import { AmountInput } from '@/shared/business/AmountInput';
import { DateInput } from '@/shared/business/DateInput';
import { TransactionTypeSelector } from '@/shared/business/TransactionTypeSelector';
import { englishMoney, money } from '@/shared/business/money';
import { allowDiscard } from '@/shared/business/discard';
import { useDraftNavigation } from '@/shared/business/draft-navigation';
import { useLocale } from '@/shared/i18n/locale';
import { businessDate as localDate } from '@/components/transactions/transaction-utils';
import { validateRule, planCreation } from '@/components/recurring/recurring-utils';
import type { Rule, RecurringAction } from '@/components/recurring/recurring-utils';
import { AccountDirectory, useAccountDirectory } from '@/components/accounts/account-directory';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import { units, statusFilters, blankRule, ruleName, ruleFrequency, ruleDisplayDate, ruleArchivedName, ruleAccountLabel } from './rule-presentation';
import { fillRecurringMessage, recurringCopy, recurringErrorMessage } from './recurring-copy';
import type { RecurringError } from './recurring-copy';

export function Recurring({
  rules, rows, onAction, onSelect, feePreference, onFeePreference
}: {
  feePreference:string; onFeePreference:(id:string)=>void;
  rules:Rule[]; rows:HistoryRow[];
  onAction:(action:RecurringAction)=>Promise<RecurringError | null>;
  onSelect:(row:HistoryRow)=>void;
}) {
  const locale = useLocale();
  const copy = recurringCopy[locale];
  const formatMoney = locale === 'en' ? englishMoney : money;
  const groupSeparator = locale === 'en' ? ',' : '.';
  const displayDate = (date: string) => ruleDisplayDate(date, locale);
  const accountPickerCopy = { placeholder: copy.form.accountPlaceholder, emptyLabel: copy.form.noSuitableAccount };
  const { accountOptions, accountLabel: viAccountLabel } = useAccountDirectory();
  const allAccounts=React.useContext(AccountDirectory);
  const accountLabel = locale === 'vi' ? viAccountLabel : ruleAccountLabel(allAccounts, locale);
  const { categories, expenses, incomes, allHistoryCats } = React.useContext(CategoryDirectory);
  const ruleCategoriesActive = (r: Rule) => r.kind === 'transfer' ? Number(r.fee) <= 0 || !!resolveFeeCategory(categories,r.feeCategory) : canUseCategory(categories,r.category,r.kind === 'income' ? 'income' : 'expense');
  const ruleAccountsActive = (r: Rule) => accountOptions.some(a => a.value === r.account) && (r.kind !== 'transfer' || accountOptions.some(a => a.value === r.target) && r.account !== r.target);
  const [form, setForm] = useState<Rule | null>(null),
    [detailId, setDetailId] = useState<string | null>(null),
    [status, setStatus] = useState<typeof statusFilters[number]>('all'),
    [error, setError] = useState<RecurringError | null>(null),
    [backfill, setBackfill] = useState<string[] | null>(null),
    [selected, setSelected] = useState<string[]>([]),
    [del, setDel] = useState(false);
  const detail=rules.find(r=>r.id===detailId)??null;
  const baseline = useRef('');
  const previewDay=useRef('');
  const submitting=useRef(false),[pending,setPending]=useState(false);
  useDraftNavigation(() => ({ dirty: !!form && JSON.stringify(form) !== baseline.current, busy: submitting.current }));
  const closeRef=useRef<HTMLButtonElement>(null);
  const detailCloseRef=useRef<HTMLButtonElement>(null);
  const returnFocus=useRef<HTMLElement|null>(null);
  const openForm=!!form,openDetail=!!detail;
  useEffect(()=>{
    if(openForm)closeRef.current?.focus();
    else if(openDetail)detailCloseRef.current?.focus();
    else if(returnFocus.current){const el=returnFocus.current;returnFocus.current=null;if(el.isConnected)el.focus({preventScroll:true});}
  },[openForm,openDetail]);
  const closeDetail=()=>{if(submitting.current)return;setDetailId(null);setError(null);setDel(false);};
  const [feeReplacement, setFeeReplacement] = useState(false);
  const update = (patch: Partial<Rule>) => setForm(old => old ? {
    ...old,
    ...patch
  } : old);
  const startForm = (r?: Rule) => {
    if (submitting.current||!accountOptions.length) return;
    const v = r ? {
      ...r
    } : { ...blankRule(), feeCategory: resolveFeeCategory(categories,feePreference) ?? '', account: accountOptions[0]?.value ?? '', target: accountOptions[1]?.value ?? '' };
    baseline.current = JSON.stringify(v);
    submitting.current=false;
    if(!returnFocus.current)returnFocus.current=document.activeElement as HTMLElement;
    setFeeReplacement(!resolveFeeCategory(categories,v.feeCategory));
    setForm(v);
    setDetailId(null);
    setError(null);
    setBackfill(null);
  };
  const close = () => {
    if(submitting.current)return;
    if (form && !allowDiscard(JSON.stringify(form), baseline.current, () => window.confirm(copy.form.discard))) return;
    setForm(null);
    setBackfill(null);
    setError(null);
  };
  const commit=async(r:Rule,selectedDates:string[])=>{
    if(submitting.current)return;
    const today=localDate();
    if(!r.id&&backfill&&previewDay.current!==today){
      const plan=planCreation(r,today);
      if(plan.error){setBackfill(null);setError({message:plan.error});return;}
      previewDay.current=today;setBackfill(plan.past);setSelected(old=>old.filter(d=>plan.past.includes(d)));
      setError({key:'dayChanged'});return;
    }
    const action:RecurringAction=r.id?{type:'edit',rule:r}:{type:'create',rule:{...r,id:'rule-'+crypto.randomUUID()},selected:selectedDates};
    submitting.current=true;setPending(true);
    const failure=await onAction(action);
    submitting.current=false;setPending(false);
    if(failure){setError(failure);return;}
    if(r.kind==='transfer'&&Number(r.fee)>0&&feeReplacement)onFeePreference(r.feeCategory);
    setForm(null);setBackfill(null);setDetailId(null);setError(null);
  };
  const submit=(e:React.FormEvent)=>{
    e.preventDefault();
    if(!form||submitting.current)return;
    const reason=validateRule(form,allAccounts,categories);
    if(reason){setError({message:reason});return;}
    if(!form.id){
      const today=localDate(),plan=planCreation(form,today);
      if(plan.error){setError({message:plan.error});return;}
      if(plan.past.length){previewDay.current=today;setBackfill(plan.past);setSelected([]);setError(null);return;}
    }
    commit(form,[]);
  };
  const changeStatus=async(r:Rule)=>{
    if(submitting.current)return;
    if(r.status==='paused'&&(!ruleAccountsActive(r)||!ruleCategoriesActive(r)))return;
    submitting.current=true;setPending(true);
    const failure=await onAction({type:r.status==='active'?'pause':'resume',id:r.id});
    submitting.current=false;setPending(false);
    setError(failure);
  };
  const visible = rules.filter(r => status === 'all' || r.status === status).sort((a, b) => (a.status === 'active' ? 0 : a.status === 'paused' ? 1 : 2) - (b.status === 'active' ? 0 : b.status === 'paused' ? 1 : 2) || (a.next || '9999').localeCompare(b.next || '9999'));
  const displayCategory = (id: string, fallback = '') => {
    const category = allHistoryCats.find(c => c.id === id);
    return category?.archived ? ruleArchivedName(category.path, locale) : category?.path ?? fallback;
  };
  const errorMessage = error && recurringErrorMessage(locale, error);
  return <div className="mk-recurring" lang={locale}>
    <div className="mk-recurring-top"><div><h2>{copy.list.title}</h2><small>{copy.list.subtitle}</small></div><Button variant="primary" disabled={!accountOptions.length} onClick={() => startForm()}><Plus size={18} />{copy.list.add}</Button></div>
    {!accountOptions.length && <p className="mk-warning"><Info size={18} />{copy.list.noAccounts}</p>}
    <div className="mk-recurring-tabs">{statusFilters.map(v => <button key={v} aria-pressed={status === v} className={status === v ? 'chosen' : ''} onClick={() => setStatus(v)}>{copy.list.filters[v]}</button>)}</div>
    <div className="mk-recurring-scroll" role="region" tabIndex={0} aria-label={copy.list.region}>{visible.length ? visible.map(r => {
      const categoryId = r.kind === 'transfer' ? (Number(r.fee) > 0 ? r.feeCategory : '') : r.category;
      const archived = allHistoryCats.find(c => c.id === categoryId)?.archived;
      const account = r.kind === 'transfer'
        ? fillRecurringMessage(copy.list.transferAccounts, { source: accountLabel(r.account), target: accountLabel(r.target) })
        : accountLabel(r.account);
      const summary = fillRecurringMessage(archived ? copy.list.archivedSummary : copy.list.summary, { account, frequency: ruleFrequency(r, locale) });
      return <button className="mk-card mk-rule-card" key={r.id} onClick={() => {
        returnFocus.current=document.activeElement as HTMLElement;
        setDetailId(r.id);
        setError(null);setDel(false);
      }}><div className="mk-rule-top"><span className={'mk-icon ' + (allHistoryCats.find(c => c.id === r.category)?.tone ?? 'oat')}><Calendar size={20} /></span><div><b>{ruleName(r, allHistoryCats, locale)}</b><small>{summary}</small></div><strong className={r.kind === 'expense' ? 'redText' : r.kind === 'income' ? 'greenText' : ''}>{r.kind === 'expense' ? '−' : r.kind === 'income' ? '+' : ''}{formatMoney(Number(r.amount))}</strong></div>
      <div className="mk-rule-bottom"><span className={'mk-rule-status ' + r.status}>{copy.rule.status[r.status]}</span><small>{r.status === 'active' ? fillRecurringMessage(copy.list.next, { date: displayDate(r.next) }) : copy.list[r.status]}</small><ChevronRight size={16} /></div></button>;
    }) : <div className="mk-card mk-history-empty"><NekoMascot mood="curious" className="mk-neko-empty" /><h2>{copy.list.emptyTitle}</h2><p>{copy.list.emptyHint}</p><Button variant="primary" disabled={!accountOptions.length} onClick={() => startForm()}>{copy.form.add}</Button></div>}</div>
 {detail && <div className="mk-overlay mk-detail-overlay" onClick={closeDetail}><section className="mk-detail-panel" role="dialog" aria-modal="true" aria-label={copy.detail.title} onClick={e=>e.stopPropagation()} onKeyDown={e=>{trapDialogTab(e);if(e.key==='Escape'){if(del)setDel(false);else closeDetail();}}}>
  <div className="mk-section"><h2>{copy.detail.title}</h2><button ref={detailCloseRef} aria-label={copy.form.close} onClick={closeDetail}><X /></button></div>
  <div className="mk-detail-hero"><Calendar size={28} /><span>{ruleName(detail, allHistoryCats, locale)}</span><strong>{formatMoney(Number(detail.amount))}</strong><span className={'mk-rule-status ' + detail.status}>{copy.rule.status[detail.status]}</span></div>
  <dl className="mk-detail-fields"><dt>{copy.detail.frequency}</dt><dd>{ruleFrequency(detail, locale)}</dd><dt>{copy.form.account}</dt><dd>{accountLabel(detail.account)}</dd>
    {detail.kind === 'transfer' ? <><dt>{copy.form.target}</dt><dd>{accountLabel(detail.target)}</dd><dt>{copy.detail.fee}</dt><dd>{formatMoney(Number(detail.fee || 0))}</dd>{Number(detail.fee)>0 && <><dt>{copy.form.feeCategory}</dt><dd>{displayCategory(detail.feeCategory, '—')}</dd></>}</> : <><dt>{copy.form.category.label}</dt><dd>{displayCategory(detail.category)}</dd></>}
    <dt>{copy.detail.start}</dt><dd>{displayDate(detail.start)}</dd><dt>{copy.detail.end}</dt><dd>{detail.end ? displayDate(detail.end) : copy.detail.noEnd}</dd><dt>{copy.detail.next}</dt><dd>{detail.status === 'active' ? displayDate(detail.next) : '—'}</dd><dt>{copy.detail.note}</dt><dd>{detail.note || '—'}</dd>
  </dl>
  <div className="mk-occurrence-history"><h3>{copy.detail.history}</h3>{detail.generated.length?detail.generated.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(item=>{
    const row=rows.find(r=>r.id===item.transactionId);
    const date = displayDate(item.date);
    return row?<button type="button" key={item.date} className="mk-occurrence-link" onClick={()=>{const trigger=returnFocus.current;closeDetail();returnFocus.current=null;trigger?.focus({preventScroll:true});onSelect(row);}}><span>{fillRecurringMessage(copy.detail.recorded, { date })}</span><ChevronRight size={18}/></button>:<p key={item.date}>{fillRecurringMessage(copy.detail.deleted, { date })}</p>;
  }):<p>{copy.detail.historyEmpty}</p>}</div>
  {errorMessage&&<p role="alert" className="redText">{errorMessage}</p>}
  {del ? <div className="mk-delete-confirm"><h3>{copy.detail.deleteTitle}</h3><p>{copy.detail.deleteHint}</p><div className="mk-detail-actions"><button onClick={() => setDel(false)}>{copy.detail.cancel}</button><Button variant="danger" loading={pending} onClick={async () => {
              if(submitting.current)return;submitting.current=true;setPending(true);
              const failure=await onAction({type:'delete',id:detail.id});
              submitting.current=false;setPending(false);
              if(failure)setError(failure);else closeDetail();
            }}>{copy.detail.confirmDelete}</Button></div></div> : <div className="mk-detail-actions">{detail.status !== 'ended' && <><Button variant="primary" disabled={!accountOptions.length} onClick={() => startForm(detail)}><Pencil size={18} /> {copy.detail.edit}</Button><button disabled={pending||detail.status === 'paused' && (!ruleAccountsActive(detail) || !ruleCategoriesActive(detail))} onClick={() => changeStatus(detail)}>{detail.status === 'active' ? copy.detail.pause : copy.detail.resume}</button>{detail.status === 'paused' && !ruleAccountsActive(detail) && <p className="mk-warning">{copy.detail.restoreAccount}</p>}{detail.status === 'paused' && !ruleCategoriesActive(detail) && <p className="mk-warning">{copy.detail.restoreCategory}</p>}</>}<button className="mk-detail-delete" onClick={() => setDel(true)}><Trash2 size={18} /> {copy.detail.delete}</button></div>}</section></div>}
 {form && <DialogSurface kind="form" className="mk-recurring-form" aria-label={copy.form.dialog} onDismiss={close} onSubmit={submit} manageFocus={false} busy={pending}>
  <div className="mk-section"><h2>{form.id ? copy.form.edit : copy.form.add}</h2><button ref={closeRef} type="button" aria-label={copy.form.close} onClick={close}><X /></button></div>
  {backfill ? <><h3>{copy.backfill.title}</h3><p>{copy.backfill.hint}</p>
    <div className="mk-backfill"><button type="button" onClick={() => setSelected(selected.length === backfill.length ? [] : backfill)}>{selected.length === backfill.length ? copy.backfill.deselectAll : copy.backfill.selectAll}</button>{backfill.map(d => <label key={d}><Checkbox checked={selected.includes(d)} onChange={e => setSelected(old => e.target.checked ? [...old, d] : old.filter(v => v !== d))} />{fillRecurringMessage(copy.backfill.occurrence, { date: displayDate(d), amount: formatMoney(Number(form.amount)) })}</label>)}</div>
    <Button type="button" variant="primary" loading={pending} onClick={()=>commit(form,selected)}>{fillRecurringMessage(copy.backfill.confirm[selected.length === 1 ? 'one' : 'other'], { count: String(selected.length) })}</Button><button type="button" onClick={()=>{setBackfill(null);setError(null);}}>{copy.backfill.back}</button>{errorMessage&&<Alert>{errorMessage}</Alert>}
  </> : <><TransactionTypeSelector label={copy.form.type} labels={copy.form.types} value={form.kind} transferDisabled={accountOptions.length < 2} onChange={kind => update({kind,category:''})} />{accountOptions.length < 2 && <small>{copy.form.transferNeedsAccounts}</small>}
    <label className="mk-amount-box">{copy.form.amount}<div className="mk-amount-field"><AmountInput aria-label={copy.form.amount} digits={form.amount} groupSeparator={groupSeparator} placeholder="0" onDigitsChange={amount => update({ amount })} /><span>{locale === 'en' ? 'VND' : '₫'}</span></div></label>
    <AccountSelector {...accountPickerCopy} label={form.kind === 'transfer' ? copy.form.source : copy.form.account} value={form.account} options={accountOptions} onChange={v => update({
            account: v,
            target: v === form.target ? (accountOptions.find(a => a.value !== v)?.value ?? '') : form.target
          })} />{form.kind === 'transfer' ? <><AccountSelector {...accountPickerCopy} label={copy.form.target} value={form.target} options={accountOptions.filter(a => a.value !== form.account)} onChange={v => update({
              target: v
            })} /><label>{copy.form.fee}<AmountInput digits={form.fee} groupSeparator={groupSeparator} onDigitsChange={fee => update({ fee })} /></label>{Number(form.fee) > 0 && (!feeReplacement && resolveFeeCategory(categories,form.feeCategory) ? <small>{fillRecurringMessage(copy.form.feeCategorySummary, { name: allHistoryCats.find(c => c.id === form.feeCategory)?.path ?? '' })}</small> : <CategorySelector copy={copy.categoryPicker} label={copy.form.feeCategory} value={form.feeCategory} groups={expenses} onChange={v=>update({feeCategory:v})}/>)}</> : <CategorySelector copy={copy.categoryPicker} key={form.kind} value={form.category} groups={form.kind === 'income' ? incomes : expenses} onChange={v => update({
            category: v
          })} />}
    <label>{copy.form.note}<Textarea rows={2} value={form.note} onChange={e => update({
              note: e.target.value
            })} /></label>
    <div className="mk-recurring-schedule"><h3><Calendar size={18} /> {copy.form.schedule}</h3><div className="mk-cycle"><label>{copy.form.interval}<Input inputMode="numeric" value={form.interval} onChange={e => update({
                  interval: e.target.value.replace(/\D/g, '')
                })} /></label><span className="mk-cycle-text">{ruleFrequency(form, locale)}</span></div><div className="mk-cycle-units">{units.map(u => <button type="button" key={u} aria-pressed={form.unit === u} className={form.unit === u ? 'chosen' : ''} onClick={() => update({
                unit: u
              })}>{copy.form.units[u]}</button>)}</div>
    <label>{copy.form.start}<DateInput value={form.start} onChange={e => update({
                start: e.target.value
              })} /></label><label>{copy.form.end}<DateInput min={form.start} value={form.end} onChange={e => update({
                end: e.target.value
              })} /></label><small>{form.id ? copy.form.editHint : copy.form.createHint}</small></div>
    {errorMessage && <Alert>{errorMessage}</Alert>}<Button variant="primary" type="submit" loading={pending}>{copy.form.save}</Button>
  </>}</DialogSurface>}</div>;
}
