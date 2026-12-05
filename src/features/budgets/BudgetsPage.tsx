import { useRef, useState } from 'react';
import { Plus, X, ChevronRight } from 'lucide-react';
import { Button, IconButton, Alert } from '@/shared/ui/Controls';
import { DialogSurface } from '@/shared/ui/DialogSurface';
import { BudgetProgress } from '@/shared/business/BudgetProgress';
import { money, prettyDate } from '@/shared/business/money';
import { BudgetForm } from './BudgetForm';
import { useDraftNavigation } from '@/shared/business/draft-navigation';
import { budgetContribution } from '@/domain/budget';
import type { BudgetCommand, LedgerSnapshot } from '@/api/contracts';
import type { BudgetSeries, BudgetPeriodView } from '@/domain/budget-lifecycle';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import type { SessionCommandResult } from '@/api/ledger-session';
import styles from './Budgets.module.css';

export type BudgetView={series:BudgetSeries;periods:BudgetPeriodView[]};
type Props={snapshot:LedgerSnapshot;budgets:BudgetView[];rows:HistoryRow[];blocked:boolean;execute:(c:{type:'budget.action';change:BudgetCommand})=>Promise<SessionCommandResult>;onSelectTransaction:(r:HistoryRow)=>void};
export function BudgetsPage({snapshot,budgets,rows,blocked,execute,onSelectTransaction}:Props){
  const [form,setForm]=useState<string|null>(null);
  const [detail,setDetail]=useState<string|null>(null);
  const [historyStart,setHistoryStart]=useState<string|null>(null);
  const [error,setError]=useState('');
  const [stopping,setStopping]=useState(false);
  const stopLock=useRef(false);
  useDraftNavigation(()=>({dirty:false,busy:stopLock.current}));
  const save=async(change:BudgetCommand)=>{const result=await execute({type:'budget.action',change});return result.ok?'':result.error.message;};
  const show=(id:string)=>{setDetail(id);setHistoryStart(null);setError('');};
  const chosen=budgets.find(b=>b.series.id===detail);
  const period=chosen?.periods.find(p=>p.start===historyStart)??chosen?.periods[chosen.periods.length-1];
  const active=budgets.filter(b=>b.periods[b.periods.length-1]?.phase==='current').sort((a,b)=>(b.periods[b.periods.length-1]?.percent??0)-(a.periods[a.periods.length-1]?.percent??0));
  const other=budgets.filter(b=>b.periods[b.periods.length-1]?.phase!=='current');
  const edited=budgets.find(b=>b.series.id===form)?.series;
  const changeLifecycle=async(action:'stop'|'delete')=>{
    if(!chosen||blocked||stopLock.current)return;
    stopLock.current=true;setStopping(true);setError('');
    try{
      const message=await save({action,id:chosen.series.id});
      if(message)setError(message);
      else if(action==='delete'){setDetail(null);setHistoryStart(null);}
    }finally{stopLock.current=false;setStopping(false);}
  };
  const renderCard=(b:BudgetView)=>{
    const p=b.periods[b.periods.length-1];
    return <section key={b.series.id} className="mk-card" data-budget-id={b.series.id}><BudgetProgress period={p}/><div className={styles.cardFooter}><span>{prettyDate(p.start)} – {prettyDate(p.end)} · {p.phase==='upcoming'?'Sắp tới':p.phase==='ended'?'Đã kết thúc':b.series.stopped?'Đã dừng lặp':b.series.repeating?'Lặp lại':'Một kỳ'}</span><Button onClick={()=>show(b.series.id)}>Chi tiết <ChevronRight size={16}/></Button></div></section>;
  };
  return <section className={styles.page} aria-label="Ngân sách">
    <div className={styles.toolbar}><div><h2>Ngân sách</h2><p className={styles.hint}>Theo dõi giới hạn chi tiêu theo kỳ.</p></div><Button variant="primary" disabled={blocked} onClick={()=>setForm('create')}><Plus size={20}/> Thêm ngân sách</Button></div>
    {!active.length?<section className="mk-card"><h3>Chưa có ngân sách trong kỳ</h3><p className={styles.hint}>Tạo ngân sách để theo dõi chi tiêu theo mục tiêu của bạn.</p></section>:<div className={styles.cards}>{active.map(renderCard)}</div>}
    {other.length>0&&<><h2>Kỳ khác</h2><div className={styles.cards}>{other.map(renderCard)}</div></>}
    {chosen&&period&&form===null&&<DialogSurface aria-label={'Chi tiết ngân sách: '+period.name} onDismiss={()=>{if(!stopping)setDetail(null);}} busy={stopping}>
      <div className="mk-section"><h2>Chi tiết ngân sách</h2><IconButton aria-label="Đóng" onClick={()=>setDetail(null)}><X size={20}/></IconButton></div>
      <BudgetProgress period={period}/><p>{prettyDate(period.start)} – {prettyDate(period.end)}</p>
      <p className={styles.hint}>{chosen.series.stopped?'Đã dừng lặp lại':chosen.series.repeating?'Lặp lại mỗi kỳ':'Không lặp lại'}</p>
      {period.phase!=='ended'&&<Button disabled={blocked} onClick={()=>setForm(chosen.series.id)}>Chỉnh sửa ngân sách</Button>}
      {chosen.series.repeating&&<Button disabled={blocked} onClick={()=>{if(window.confirm('Dừng lặp lại ngân sách? Kỳ hiện tại và lịch sử vẫn được giữ.'))void changeLifecycle('stop');}}>Dừng lặp lại</Button>}
      <Button variant="danger" disabled={blocked} onClick={()=>{if(window.confirm('Xóa ngân sách và toàn bộ lịch sử các kỳ? Giao dịch và số dư không thay đổi. Không thể hoàn tác.'))void changeLifecycle('delete');}}>Xóa ngân sách</Button>
      {error&&<Alert>{error}</Alert>}
      {chosen.periods.length>1&&<div className={styles.history}><h3>Lịch sử các kỳ</h3>{[...chosen.periods].reverse().map(p=><Button key={p.start} aria-pressed={period.start===p.start} onClick={()=>setHistoryStart(p.start)}>{prettyDate(p.start)} – {prettyDate(p.end)} · {money(p.spent)}</Button>)}</div>}
      <h3>Giao dịch liên quan</h3>
      {!period.transactionIds.length?<p className={styles.hint}>Chưa có chi tiêu trong kỳ này.</p>:<div className={styles.history}>{period.transactionIds.map(id=>{
        const tx=snapshot.transactions.find(t=>t.id===id),row=rows.find(t=>t.id===id);
        return tx&&row?<Button key={id} onClick={()=>{setDetail(null);onSelectTransaction(row);}}>{row.name} · {prettyDate(tx.date)} · {money(budgetContribution(tx,period.filter,snapshot.categories))}</Button>:null;
      })}</div>}
    </DialogSurface>}
    {form!==null&&<BudgetForm key={form} snapshot={snapshot} series={edited} blocked={blocked} onClose={()=>setForm(null)} onSave={save}/>}
  </section>;
}
