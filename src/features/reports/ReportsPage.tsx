import { useMemo, useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { Button, IconButton, Alert } from '@/shared/ui/Controls';
import { DialogSurface } from '@/shared/ui/DialogSurface';
import { TransactionRow } from '@/features/transactions/TransactionRow';
import { projectReports, reportRange, reportBalanceEffect } from '@/domain/reports';
import type { CategoryGroup, ReportProjection } from '@/domain/reports';
import type { LedgerSnapshot, TransactionDto } from '@/api/contracts';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import { useLocale } from '@/shared/i18n/locale';
import { ReportFilters } from './ReportFilters';
import type { ReportFilter } from './ReportFilters';
import { ReportTrend, bucketLabel } from './ReportCharts';
import { reportAccounts, reportCopy, reportFormats } from './report-copy';
import type { ReportCopy, ReportFormats } from './report-copy';
import styles from './Reports.module.css';

type Kind='income'|'expense';
type Drill={kind:Kind}|{kind:'category';type:Kind;root:string|null;child?:string|null}|{kind:'flow'|'balance';start:string};
type DrillView={title:string;ids:string[];summary:string;balance:boolean};
// Null IDs are the projection's uncategorized group; a same-ID child is
// the direct-to-parent bucket. Neither depends on the spelling of user data.
function categoryLabel(group:CategoryGroup,copy:ReportCopy,parent?:CategoryGroup){
  if(group.id===null)return copy.uncategorized;
  return parent?.id===group.id?`${copy.direct} · ${parent.label}`:group.label;
}
function resolveDrill(p:ReportProjection,drill:Drill,copy:ReportCopy,formats:ReportFormats):DrillView|null{
  const { date, money } = formats;
  if(drill.kind==='income'||drill.kind==='expense')return {title:copy[drill.kind],ids:drill.kind==='income'?p.cashFlow.incomeIds:p.cashFlow.expenseIds,summary:money(p.cashFlow[drill.kind]),balance:false};
  if(drill.kind==='category'){
    const groups=drill.type==='income'?p.incomeCategories:p.expenseCategories;
    const root=groups.find(g=>g.id===drill.root);
    const group=drill.child===undefined?root:root?.children.find(g=>g.id===drill.child);
    return {title:group?categoryLabel(group,copy,drill.child===undefined?undefined:root):copy.category,ids:group?.transactionIds??[],summary:money(group?.amount??0),balance:false};
  }
  if(drill.kind==='flow'||drill.kind==='balance'){
    const b=p.buckets.find(x=>x.start===drill.start);
    if(!b)return null;
    return drill.kind==='flow'?{
      title:`${copy.cashFlow} · ${bucketLabel(b,date)}`,
      ids:[...b.incomeIds,...b.expenseIds],
      summary:`${copy.drillIncome} ${money(b.income)} · ${copy.drillExpense} ${money(b.expense)} · ${copy.drillNet} ${money(b.net)}`,
      balance:false,
    }:{
      title:`${copy.balanceTrends} · ${bucketLabel(b,date)}`,
      ids:b.balanceIds,
      summary:`${copy.bucketOpen} ${money(b.openingBalance)} · ${copy.bucketClose} ${money(b.closingBalance)}`,
      balance:true,
    };
  }
  return null;
}
function GroupRow({group,parent,total,copy,formats,onClick}:{group:CategoryGroup;parent?:CategoryGroup;total:number;copy:ReportCopy;formats:ReportFormats;onClick:()=>void}){
  const ratio=total?group.amount/total:0;
  return <Button className={styles.categoryRow} onClick={onClick}>
    <span className={styles.categoryLabel}><span>{categoryLabel(group,copy,parent)}{group.archived?' · '+copy.archived:''}</span><ChevronRight size={16} aria-hidden="true"/></span>
    <span className={styles.categoryAmount}>{formats.money(group.amount)} · {formats.percent(ratio)}</span>
    <span className={styles.categoryTrack} aria-hidden="true"><i style={{width:ratio*100+'%'}}/></span>
  </Button>;
}

function drillRowDisplay(row:HistoryRow,tx:TransactionDto,accountLabel:(id?:string)=>string){
  const copy=reportCopy.en;
  const { money, shortDate }=reportFormats.en;
  const legacy=reportCopy.vi.row;
  // Current category labels take precedence in TransactionRow. For historical
  // fallbacks, only translate the known system labels in their matching context.
  const fallbackName=row.kind==='transfer'&&row.name===legacy.transfer?copy.row.transfer
    :row.kind==='adjustment'&&row.name===legacy.balanceAdjustment?copy.row.balanceAdjustment
    :!row.categoryId&&row.name===legacy.transaction?copy.row.transaction:undefined;
  return {
    ...copy.row,
    fallbackName,
    formatAmount:money,
    describe:(categoryArchived:boolean)=>{
      const accounts=row.kind==='transfer'
        ? [accountLabel(row.source)+' → '+accountLabel(row.target), ...(row.fee?[`${copy.row.fee} ${money(row.fee)}`]:[])]
        : [accountLabel(row.account)];
      return [
        ...(categoryArchived?[copy.row.archivedCategory]:[]),
        ...accounts,
        ...(row.note?[row.note]:[]),
        shortDate(tx.date,'day'),
      ].join(' · ');
    },
  };
}

export function ReportsPage({snapshot,rows,onSelectTransaction}:{snapshot:LedgerSnapshot;rows:HistoryRow[];onSelectTransaction:(r:HistoryRow)=>void}){
  const locale=useLocale();
  const copy=reportCopy[locale],formats=reportFormats[locale];
  const {date,money,signedMoney}=formats;
  const [filter,setFilter]=useState<ReportFilter>(()=>({period:'month',custom:reportRange('month',snapshot.businessDay),scope:{mode:'all'}}));
  const [categoryType,setCategoryType]=useState<Kind>('expense');
  const [rootId,setRootId]=useState<{id:string|null}|null>(null);
  const [drill,setDrill]=useState<Drill|null>(null);
  const result=useMemo(()=>{
    try{return {projection:projectReports(snapshot.accounts,snapshot.transactions,snapshot.categories,filter.scope,filter.period,snapshot.businessDay,filter.period==='custom'?filter.custom:undefined),error:''};}
    catch(e){if(e instanceof RangeError)return {projection:null,error:e.message};throw e;}
  },[snapshot,filter]);
  const p=result.projection;
  const groupList=p?(categoryType==='expense'?p.expenseCategories:p.incomeCategories):[];
  const root=rootId===null?undefined:groupList.find(g=>g.id===rootId.id);
  const drillView=p&&drill?resolveDrill(p,drill,copy,formats):null;
  const accountDirectory=useMemo(()=>reportAccounts(snapshot.accounts,locale),[snapshot.accounts,locale]);
  const selected=new Set(filter.scope.mode==='all'?snapshot.accounts.map(a=>a.id):filter.scope.ids);
  const rowIds=new Set(drillView?.ids??[]);
  const related=rows.filter(r=>rowIds.has(r.id));
  const txById=new Map(snapshot.transactions.map(t=>[t.id,t]));
  const changeFilter=(next:ReportFilter)=>{setFilter(next);setRootId(null);setDrill(null);};
  const trendKey=p?JSON.stringify([p.range,filter.scope]):'';
  return <section className={styles.page} lang={locale} aria-label={copy.reportName}>
    <div><h2>{copy.reports}</h2><p className={styles.hint}>{copy.intro}</p></div>
    <ReportFilters accounts={accountDirectory.options} filter={filter} range={p?.range} error={result.error} onChange={changeFilter}/>
    {p&&<div className={styles.grid}>
      <section className={'mk-card '+styles.reportCard} aria-label={copy.cashFlowPeriod}>
        <h3>{copy.cashFlowSummary}</h3><div className={styles.metrics}>
          <Button className={styles.metric} onClick={()=>setDrill({kind:'income'})}><span>{copy.income}</span><strong className="greenText">{money(p.cashFlow.income)}</strong></Button>
          <Button className={styles.metric} onClick={()=>setDrill({kind:'expense'})}><span>{copy.expense}</span><strong className="redText">{money(p.cashFlow.expense)}</strong></Button>
          <div className={styles.net}><span>{copy.net}</span><strong>{signedMoney(p.cashFlow.net)}</strong></div>
        </div>
        {!p.cashFlow.incomeIds.length&&!p.cashFlow.expenseIds.length&&<p className={styles.hint}>{copy.cashFlowEmpty}</p>}
        <p className={styles.hint}>{copy.cashFlowHint}</p>
      </section>
      <section className={'mk-card '+styles.reportCard} aria-label={copy.categoryBreakdown}>
        <h3>{copy.categoryBreakdown}</h3>
        <div className={styles.tabs} role="group" aria-label={copy.breakdownType}>{(['expense','income'] as const).map(kind=><Button key={kind} variant={categoryType===kind?'primary':'plain'} aria-pressed={categoryType===kind} onClick={()=>{setCategoryType(kind);setRootId(null);}}>{copy[kind]}</Button>)}</div>
        {root&&<><Button onClick={()=>setRootId(null)}>← {copy.allCategories}</Button><h4>{categoryLabel(root,copy)}</h4><Button onClick={()=>setDrill({kind:'category',type:categoryType,root:root.id})}>{copy.viewTransactions} · {money(root.amount)}</Button></>}
        {!groupList.length?<p className={styles.hint}>{copy.categoriesEmpty}</p>:<div className={styles.groupList}>
          {(root?root.children:groupList).map(g=><GroupRow key={g.id??'uncategorized'} group={g} parent={root} total={root?.amount??p.cashFlow[categoryType]} copy={copy} formats={formats} onClick={()=>{
            if(!root&&g.children.some(c=>c.id!==g.id))setRootId({id:g.id});
            else setDrill({kind:'category',type:categoryType,root:root?.id??g.id,...(root?{child:g.id}:{})});
          }}/>)}
        </div>}
      </section>
      <section className={'mk-card '+styles.reportCard} aria-label={copy.cashFlowOverTime}><h3>{copy.cashFlow}</h3><ReportTrend key={trendKey} buckets={p.buckets} granularity={p.granularity} kind="flow" onSelect={b=>setDrill({kind:'flow',start:b.start})}/></section>
      <section className={'mk-card '+styles.reportCard} aria-label={copy.balanceTrends}><h3>{copy.balanceTrends}</h3>
        <div className={styles.balanceValues}>
          <div><span>{copy.periodStart}</span><strong>{money(p.openingBalance)}</strong></div><div><span>{copy.periodEnd}</span><strong>{money(p.closingBalance)}</strong></div>
          <div><span>{copy.balanceOnDay(date(snapshot.businessDay))}</span><strong>{money(p.balanceToday)}</strong></div><div><span>{copy.currentBalance}</span><strong>{money(p.currentBalance)}</strong></div>
        </div>
        <p className={styles.hint}>{copy.balanceHint}</p>
        <ReportTrend key={trendKey} buckets={p.buckets} granularity={p.granularity} kind="balance" onSelect={b=>setDrill({kind:'balance',start:b.start})}/>
      </section>
    </div>}
    {drillView&&p&&<DialogSurface aria-label={copy.drillName} lang={locale} onDismiss={()=>setDrill(null)}>
      <div className="mk-section"><h2>{drillView.title}</h2><IconButton aria-label={copy.close} onClick={()=>setDrill(null)}><X size={20}/></IconButton></div>
      <strong>{drillView.summary}</strong><p className={styles.hint}>{date(p.range.start)} – {date(p.range.end)} · {filter.scope.mode==='all'?copy.allAccounts:copy.selectedAccounts(filter.scope.ids.length)}</p>
      {!related.length?<p>{copy.noTransactions}</p>:related.map(row=>{
        const tx=txById.get(row.id);
        return <div key={row.id} className={styles.drillRow}>
          {tx&&drillView.balance&&<small>{copy.scopedChange} {signedMoney(reportBalanceEffect(tx,selected))}</small>}
          {tx&&!drillView.balance&&tx.kind==='transfer'&&<small>{copy.feeOnly} {money(tx.fee??0)}</small>}
          <TransactionRow r={row} showDate display={locale==='en'&&tx?drillRowDisplay(row,tx,accountDirectory.label):undefined} onSelect={r=>{setDrill(null);onSelectTransaction(r);}}/>
        </div>;
      })}
      {related.length!==rowIds.size&&<Alert>{copy.unavailableTransactions}</Alert>}
    </DialogSurface>}
  </section>;
}
