import { useState } from 'react';
import { Button } from '@/shared/ui/Controls';
import { money, prettyDate } from '@/shared/business/money';
import type { ReportBucket, ReportGranularity } from '@/domain/reports';
import styles from './Reports.module.css';

const pageSize=12;
const shortLabel=(b:ReportBucket,g:ReportGranularity)=>g==='day'?prettyDate(b.start).slice(0,5):g==='month'?b.start.slice(5,7)+'/'+b.start.slice(0,4):b.start.slice(0,4);
export const bucketLabel=(b:ReportBucket)=>b.start===b.end?prettyDate(b.start):prettyDate(b.start)+' – '+prettyDate(b.end);
type Props={buckets:ReportBucket[];granularity:ReportGranularity;kind:'flow'|'balance';onSelect:(bucket:ReportBucket)=>void};

export function ReportTrend({buckets,granularity,kind,onSelect}:Props){
  const [page,setPage]=useState(0);
  const lastPage=Math.max(0,Math.ceil(buckets.length/pageSize)-1);
  const index=Math.min(page,lastPage);
  const shown=buckets.slice(index*pageSize,(index+1)*pageSize);
  const maxFlow=buckets.reduce((max,b)=>Math.max(max,b.income,b.expense),1);
  const low=buckets.reduce((min,b)=>Math.min(min,b.openingBalance,b.closingBalance),0);
  const high=buckets.reduce((max,b)=>Math.max(max,b.openingBalance,b.closingBalance),0);
  // Scale endpoints individually to avoid an overflowing integer subtraction.
  const magnitude=Math.max(Math.abs(low),Math.abs(high),1);
  const min=low/magnitude,max=high/magnitude;
  const position=(v:number)=>max===min?50:8+84*(max-v/magnitude)/(max-min);
  const x=(i:number)=>((i+.5)/Math.max(1,shown.length))*1000;
  const points=shown.map((b,i)=>x(i)+','+position(b.closingBalance)).join(' ');
  const flow=kind==='flow';
  return <>
    <div className={styles.chartLegend}>{flow?<><span><i className={styles.incomeKey}/>Thu nhập</span><span><i className={styles.expenseKey}/>Chi tiêu</span></>:<span><i className={styles.balanceKey}/>Số dư cuối mốc</span>}</div>
    <p className={styles.hint}>{flow?'Thang đo: 0 – '+money(maxFlow===1&&buckets.every(b=>!b.income&&!b.expense)?0:maxFlow):'Thang đo: '+money(low)+' – '+money(high)} · Chọn một mốc để xem giao dịch.</p>
    <div className={styles.chartScroll} role="region" aria-label={flow?'Biểu đồ dòng tiền':'Biểu đồ số dư'} tabIndex={0}>
      <div className={styles.chart} style={{minWidth:shown.length*104}}>
        {!flow&&<svg className={styles.line} viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={points} fill="none" stroke="var(--mk-primary)" strokeWidth="2" vectorEffect="non-scaling-stroke"/></svg>}
        <div className={styles.chartColumns} style={{gridTemplateColumns:'repeat('+shown.length+',minmax(0,1fr))'}}>
          {shown.map(b=><Button key={b.start} className={styles.point} data-report-bucket={b.start} onClick={()=>onSelect(b)} aria-label={shortLabel(b,granularity)+' '+money(flow?b.net:b.closingBalance)+' · '+bucketLabel(b)+(flow?' · Chênh lệch thu chi '+money(b.net)+' · Thu nhập '+money(b.income)+' · Chi tiêu '+money(b.expense):' · Số dư cuối mốc '+money(b.closingBalance))}>
            <span className={styles.plot} aria-hidden="true">{flow?<><i className={styles.incomeBar} style={{height:b.income/maxFlow*100+'%'}}/><i className={styles.expenseBar} style={{height:b.expense/maxFlow*100+'%'}}/></>:<i className={styles.dot} style={{top:position(b.closingBalance)+'%'}}/>}</span>
            <span>{shortLabel(b,granularity)}</span>
            <span className={styles.pointValue}>{flow?money(b.net):money(b.closingBalance)}</span>
          </Button>)}
        </div>
      </div>
    </div>
    {lastPage>0&&<div className={styles.pager}><Button disabled={index===0} onClick={()=>setPage(index-1)}>Trước</Button><span>{index+1}/{lastPage+1}</span><Button disabled={index===lastPage} onClick={()=>setPage(index+1)}>Sau</Button></div>}
    {flow&&<p className={styles.hint}>Số dưới mỗi mốc là chênh lệch thu chi.</p>}
  </>;
}
