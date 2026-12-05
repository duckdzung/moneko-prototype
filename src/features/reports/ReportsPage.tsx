import { useMemo, useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { Button, IconButton, Alert } from '@/shared/ui/Controls';
import { DialogSurface } from '@/shared/ui/DialogSurface';
import { money, prettyDate, signedMoney } from '@/shared/business/money';
import { TransactionRow } from '@/features/transactions/TransactionRow';
import { projectReports, reportRange, reportBalanceEffect } from '@/domain/reports';
import type { CategoryGroup, ReportProjection } from '@/domain/reports';
import type { LedgerSnapshot } from '@/api/contracts';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import { ReportFilters } from './ReportFilters';
import type { ReportFilter } from './ReportFilters';
import { ReportTrend, bucketLabel } from './ReportCharts';
import styles from './Reports.module.css';

type Kind='income'|'expense';
type Drill={kind:Kind}|{kind:'category';type:Kind;root:string|null;child?:string|null}|{kind:'flow'|'balance';start:string};
type DrillView={title:string;ids:string[];summary:string;balance:boolean};
function resolveDrill(p:ReportProjection,drill:Drill):DrillView|null{
  if(drill.kind==='income'||drill.kind==='expense')return {title:drill.kind==='income'?'Thu nhập':'Chi tiêu',ids:drill.kind==='income'?p.cashFlow.incomeIds:p.cashFlow.expenseIds,summary:money(p.cashFlow[drill.kind]),balance:false};
  if(drill.kind==='category'){
    const groups=drill.type==='income'?p.incomeCategories:p.expenseCategories;
    const root=groups.find(g=>g.id===drill.root);
    const group=drill.child===undefined?root:root?.children.find(g=>g.id===drill.child);
    return {title:group?.label??'Danh mục',ids:group?.transactionIds??[],summary:money(group?.amount??0),balance:false};
  }
  if(drill.kind==='flow'||drill.kind==='balance'){
    const b=p.buckets.find(x=>x.start===drill.start);
    if(!b)return null;
    return drill.kind==='flow'?{title:'Dòng tiền · '+bucketLabel(b),ids:[...b.incomeIds,...b.expenseIds],summary:'Thu '+money(b.income)+' · Chi '+money(b.expense)+' · Chênh lệch '+money(b.net),balance:false}:{title:'Biến động số dư · '+bucketLabel(b),ids:b.balanceIds,summary:'Đầu mốc '+money(b.openingBalance)+' · Cuối mốc '+money(b.closingBalance),balance:true};
  }
  return null;
}
function GroupRow({group,total,onClick}:{group:CategoryGroup;total:number;onClick:()=>void}){
  return <Button className={styles.categoryRow} onClick={onClick}>
    <span className={styles.categoryLabel}><span>{group.label}{group.archived?' · Đã lưu trữ':''}</span><ChevronRight size={16} aria-hidden="true"/></span>
    <span className={styles.categoryAmount}>{money(group.amount)} · {(total?group.amount/total*100:0).toLocaleString('vi-VN',{maximumFractionDigits:1})}%</span>
    <span className={styles.categoryTrack} aria-hidden="true"><i style={{width:(total?group.amount/total*100:0)+'%'}}/></span>
  </Button>;
}
export function ReportsPage({snapshot,rows,onSelectTransaction}:{snapshot:LedgerSnapshot;rows:HistoryRow[];onSelectTransaction:(r:HistoryRow)=>void}){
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
  const drillView=p&&drill?resolveDrill(p,drill):null;
  const selected=new Set(filter.scope.mode==='all'?snapshot.accounts.map(a=>a.id):filter.scope.ids);
  const rowIds=new Set(drillView?.ids??[]);
  const related=rows.filter(r=>rowIds.has(r.id));
  const txById=new Map(snapshot.transactions.map(t=>[t.id,t]));
  const changeFilter=(next:ReportFilter)=>{setFilter(next);setRootId(null);setDrill(null);};
  const trendKey=p?JSON.stringify([p.range,filter.scope]):'';
  return <section className={styles.page} aria-label="Báo cáo tài chính">
    <div><h2>Báo cáo</h2><p className={styles.hint}>Hiểu thu chi và biến động số dư theo thời gian.</p></div>
    <ReportFilters accounts={snapshot.accounts} filter={filter} range={p?.range} error={result.error} onChange={changeFilter}/>
    {p&&<div className={styles.grid}>
      <section className={'mk-card '+styles.reportCard} aria-label="Thu chi trong kỳ">
        <h3>Thu chi</h3><div className={styles.metrics}>
          <Button className={styles.metric} onClick={()=>setDrill({kind:'income'})}><span>Thu nhập</span><strong className="greenText">{money(p.cashFlow.income)}</strong></Button>
          <Button className={styles.metric} onClick={()=>setDrill({kind:'expense'})}><span>Chi tiêu</span><strong className="redText">{money(p.cashFlow.expense)}</strong></Button>
          <div className={styles.net}><span>Chênh lệch thu chi</span><strong>{signedMoney(p.cashFlow.net)}</strong></div>
        </div>
        {!p.cashFlow.incomeIds.length&&!p.cashFlow.expenseIds.length&&<p className={styles.hint}>Chưa có thu chi trong kỳ.</p>}
        <p className={styles.hint}>Chi tiêu bao gồm phí chuyển tiền, không bao gồm khoản điều chỉnh số dư.</p>
      </section>
      <section className={'mk-card '+styles.reportCard} aria-label="Cơ cấu danh mục">
        <h3>Cơ cấu danh mục</h3>
        <div className={styles.tabs} role="group" aria-label="Loại cơ cấu">{(['expense','income'] as const).map(kind=><Button key={kind} className={categoryType===kind?'active':undefined} aria-pressed={categoryType===kind} onClick={()=>{setCategoryType(kind);setRootId(null);}}>{kind==='expense'?'Chi tiêu':'Thu nhập'}</Button>)}</div>
        {root&&<><Button onClick={()=>setRootId(null)}>← Tất cả danh mục</Button><h4>{root.label}</h4><Button onClick={()=>setDrill({kind:'category',type:categoryType,root:root.id})}>Xem giao dịch · {money(root.amount)}</Button></>}
        {!groupList.length?<p className={styles.hint}>Chưa có dữ liệu danh mục trong kỳ.</p>:<div className={styles.groupList}>
          {(root?root.children:groupList).map(g=><GroupRow key={g.id??'uncategorized'} group={g} total={root?.amount??p.cashFlow[categoryType]} onClick={()=>{
            if(!root&&g.children.some(c=>c.id!==g.id))setRootId({id:g.id});
            else setDrill({kind:'category',type:categoryType,root:root?.id??g.id,...(root?{child:g.id}:{})});
          }}/>)}
        </div>}
      </section>
      <section className={'mk-card '+styles.reportCard} aria-label="Dòng tiền theo thời gian"><h3>Dòng tiền</h3><ReportTrend key={trendKey} buckets={p.buckets} granularity={p.granularity} kind="flow" onSelect={b=>setDrill({kind:'flow',start:b.start})}/></section>
      <section className={'mk-card '+styles.reportCard} aria-label="Biến động số dư"><h3>Biến động số dư</h3>
        <div className={styles.balanceValues}>
          <div><span>Đầu kỳ</span><strong>{money(p.openingBalance)}</strong></div><div><span>Cuối kỳ</span><strong>{money(p.closingBalance)}</strong></div>
          <div><span>Số dư theo ngày {prettyDate(snapshot.businessDay)}</span><strong>{money(p.balanceToday)}</strong></div><div><span>Số dư hiện tại</span><strong>{money(p.currentBalance)}</strong></div>
        </div>
        <p className={styles.hint}>Số dư hiện tại gồm cả giao dịch tương lai đã ghi nhận. Số dư theo ngày chỉ tính đến hết ngày đó. Số dư ban đầu và điều chỉnh được tính vào báo cáo này.</p>
        <ReportTrend key={trendKey} buckets={p.buckets} granularity={p.granularity} kind="balance" onSelect={b=>setDrill({kind:'balance',start:b.start})}/>
      </section>
    </div>}
    {drillView&&p&&<DialogSurface aria-label="Giao dịch báo cáo" onDismiss={()=>setDrill(null)}>
      <div className="mk-section"><h2>{drillView.title}</h2><IconButton aria-label="Đóng" onClick={()=>setDrill(null)}><X size={20}/></IconButton></div>
      <strong>{drillView.summary}</strong><p className={styles.hint}>{prettyDate(p.range.start)} – {prettyDate(p.range.end)} · {filter.scope.mode==='all'?'Tất cả tài khoản':filter.scope.ids.length+' tài khoản đã chọn'}</p>
      {!related.length?<p>Không có giao dịch tương ứng.</p>:related.map(row=>{
        const tx=txById.get(row.id);
        return <div key={row.id} className={styles.drillRow}>
          {tx&&drillView.balance&&<small>Biến động trong phạm vi: {signedMoney(reportBalanceEffect(tx,selected))}</small>}
          {tx&&!drillView.balance&&tx.kind==='transfer'&&<small>Chỉ tính phí: {money(tx.fee??0)}</small>}
          <TransactionRow r={row} showDate onSelect={r=>{setDrill(null);onSelectTransaction(r);}}/>
        </div>;
      })}
      {related.length!==rowIds.size&&<Alert>Một số giao dịch không còn trong dữ liệu hiện tại.</Alert>}
    </DialogSurface>}
  </section>;
}
