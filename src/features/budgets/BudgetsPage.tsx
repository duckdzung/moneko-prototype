import { useRef, useState } from 'react';
import { Plus, X, ChevronRight } from 'lucide-react';
import { Button, IconButton, Alert } from '@/shared/ui/Controls';
import { DialogSurface } from '@/shared/ui/DialogSurface';
import { BudgetProgress } from '@/shared/business/BudgetProgress';
import { budgetProgressCopy } from '@/shared/business/budget-progress-copy';
import { money, prettyDate } from '@/shared/business/money';
import { BudgetForm } from './BudgetForm';
import { budgetCopy, budgetErrorMessage } from './budget-copy';
import type { BudgetCommandError } from './budget-copy';
import { useDraftNavigation } from '@/shared/business/draft-navigation';
import { useLocale } from '@/shared/i18n/locale';
import { budgetContribution } from '@/domain/budget';
import type { BudgetCommand, LedgerSnapshot } from '@/api/contracts';
import type { BudgetSeries, BudgetPeriodView } from '@/domain/budget-lifecycle';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import type { SessionCommandResult } from '@/api/ledger-session';
import styles from './Budgets.module.css';

export type BudgetView={series:BudgetSeries;periods:BudgetPeriodView[]};
type Props={snapshot:LedgerSnapshot;budgets:BudgetView[];rows:HistoryRow[];blocked:boolean;execute:(c:{type:'budget.action';change:BudgetCommand})=>Promise<SessionCommandResult>;onSelectTransaction:(r:HistoryRow)=>void};
export function BudgetsPage({snapshot,budgets,rows,blocked,execute,onSelectTransaction}:Props){
  const locale=useLocale();
  const copy=budgetCopy[locale];
  const progressCopy=budgetProgressCopy[locale];
  const [form,setForm]=useState<string|null>(null);
  const [detail,setDetail]=useState<string|null>(null);
  const [historyStart,setHistoryStart]=useState<string|null>(null);
  const [error,setError]=useState<{action:'stop'|'delete';error:BudgetCommandError}|null>(null);
  const [stopping,setStopping]=useState(false);
  const stopLock=useRef(false);
  useDraftNavigation(()=>({dirty:false,busy:stopLock.current}));
  const save=async(change:BudgetCommand)=>{const result=await execute({type:'budget.action',change});return result.ok?null:result.error;};
  const show=(id:string)=>{setDetail(id);setHistoryStart(null);setError(null);};
  const chosen=budgets.find(b=>b.series.id===detail);
  const period=chosen?.periods.find(p=>p.start===historyStart)??chosen?.periods[chosen.periods.length-1];
  const active=budgets.filter(b=>b.periods[b.periods.length-1]?.phase==='current').sort((a,b)=>(b.periods[b.periods.length-1]?.percent??0)-(a.periods[a.periods.length-1]?.percent??0));
  const other=budgets.filter(b=>b.periods[b.periods.length-1]?.phase!=='current');
  const edited=budgets.find(b=>b.series.id===form)?.series;
  const changeLifecycle=async(action:'stop'|'delete')=>{
    if(!chosen||blocked||stopLock.current)return;
    stopLock.current=true;setStopping(true);setError(null);
    try{
      const failure=await save({action,id:chosen.series.id});
      if(failure)setError({action,error:failure});
      else if(action==='delete'){setDetail(null);setHistoryStart(null);}
    }finally{stopLock.current=false;setStopping(false);}
  };
  const renderCard=(b:BudgetView)=>{
    const p=b.periods[b.periods.length-1];
    const state=p.phase!=='current'?p.phase:b.series.stopped?'stopped':b.series.repeating?'repeating':'once';
    return <section key={b.series.id} className="mk-card" data-budget-id={b.series.id}><BudgetProgress period={p} copy={progressCopy}/><div className={styles.cardFooter}><span>{prettyDate(p.start)} – {prettyDate(p.end)} · {copy.cardState[state]}</span><Button onClick={()=>show(b.series.id)}>{copy.details} <ChevronRight size={16}/></Button></div></section>;
  };
  return <section className={styles.page} lang={locale} aria-label={copy.title}>
    <div className={styles.toolbar}><div><h2>{copy.title}</h2><p className={styles.hint}>{copy.pageHint}</p></div><Button variant="primary" disabled={blocked} onClick={()=>setForm('create')}><Plus size={20}/> {copy.add}</Button></div>
    {!active.length?<section className="mk-card"><h3>{copy.empty}</h3><p className={styles.hint}>{copy.emptyHint}</p></section>:<div className={styles.cards}>{active.map(renderCard)}</div>}
    {other.length>0&&<><h2>{copy.otherPeriods}</h2><div className={styles.cards}>{other.map(renderCard)}</div></>}
    {chosen&&period&&form===null&&<DialogSurface lang={locale} aria-label={copy.detailName(period.name)} onDismiss={()=>{if(!stopping)setDetail(null);}} busy={stopping}>
      <div className="mk-section"><h2>{copy.detailTitle}</h2><IconButton aria-label={copy.close} onClick={()=>setDetail(null)}><X size={20}/></IconButton></div>
      <BudgetProgress period={period} copy={progressCopy}/><p>{prettyDate(period.start)} – {prettyDate(period.end)}</p>
      <p className={styles.hint}>{copy.repeatState[chosen.series.stopped?'stopped':chosen.series.repeating?'repeating':'once']}</p>
      {period.phase!=='ended'&&<Button disabled={blocked} onClick={()=>setForm(chosen.series.id)}>{copy.edit}</Button>}
      {chosen.series.repeating&&<Button disabled={blocked} onClick={()=>{if(window.confirm(copy.stopConfirm))void changeLifecycle('stop');}}>{copy.stop}</Button>}
      <Button variant="danger" disabled={blocked} onClick={()=>{if(window.confirm(copy.deleteConfirm))void changeLifecycle('delete');}}>{copy.delete}</Button>
      {error&&<Alert>{budgetErrorMessage(locale,error.action,error.error)}</Alert>}
      {chosen.periods.length>1&&<div className={styles.history}><h3>{copy.history}</h3>{[...chosen.periods].reverse().map(p=><Button key={p.start} aria-pressed={period.start===p.start} onClick={()=>setHistoryStart(p.start)}>{prettyDate(p.start)} – {prettyDate(p.end)} · {money(p.spent)}</Button>)}</div>}
      <h3>{copy.relatedTransactions}</h3>
      {!period.transactionIds.length?<p className={styles.hint}>{copy.noSpending}</p>:<div className={styles.history}>{period.transactionIds.map(id=>{
        const tx=snapshot.transactions.find(t=>t.id===id),row=rows.find(t=>t.id===id);
        return tx&&row?<Button key={id} onClick={()=>{setDetail(null);onSelectTransaction(row);}}>{row.name} · {prettyDate(tx.date)} · {money(budgetContribution(tx,period.filter,snapshot.categories))}</Button>:null;
      })}</div>}
    </DialogSurface>}
    {form!==null&&<BudgetForm key={form} snapshot={snapshot} series={edited} blocked={blocked} onClose={()=>setForm(null)} onSave={save}/>}
  </section>;
}
