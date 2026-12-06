import { useState } from 'react';
import { Button } from '@/shared/ui/Controls';
import { useLocale } from '@/shared/i18n/locale';
import type { ReportBucket, ReportGranularity } from '@/domain/reports';
import { reportCopy, reportFormats } from './report-copy';
import type { ReportFormats } from './report-copy';
import styles from './Reports.module.css';

const pageSize=12;
export const bucketLabel=(b:ReportBucket,date:ReportFormats['date'])=>b.start===b.end?date(b.start):date(b.start)+' – '+date(b.end);
type Props={buckets:ReportBucket[];granularity:ReportGranularity;kind:'flow'|'balance';onSelect:(bucket:ReportBucket)=>void};

export function ReportTrend({buckets,granularity,kind,onSelect}:Props){
  const locale = useLocale();
  const copy = reportCopy[locale];
  const { date, shortDate, money } = reportFormats[locale];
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
  const scaleMin=flow?'0':money(low);
  const scaleMax=money(flow?(maxFlow===1&&buckets.every(b=>!b.income&&!b.expense)?0:maxFlow):high);
  return <>
    <div className={styles.chartLegend}>{flow?<><span><i className={styles.incomeKey}/>{copy.income}</span><span><i className={styles.expenseKey}/>{copy.expense}</span></>:<span><i className={styles.balanceKey}/>{copy.bucketClosingBalance}</span>}</div>
    <p className={styles.hint}>{copy.chartScale} {scaleMin} – {scaleMax} · {copy.chartHint}</p>
    <div className={styles.chartScroll} role="region" aria-label={flow?copy.flowChart:copy.balanceChart} tabIndex={0}>
      <div className={styles.chart} style={{minWidth:shown.length*104}}>
        {!flow&&<svg className={styles.line} viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={points} fill="none" stroke="var(--mk-primary)" strokeWidth="2" vectorEffect="non-scaling-stroke"/></svg>}
        <div className={styles.chartColumns} style={{gridTemplateColumns:'repeat('+shown.length+',minmax(0,1fr))'}}>
          {shown.map(b=><Button key={b.start} className={styles.point} data-report-bucket={b.start} onClick={()=>onSelect(b)}>
            <span className={styles.plot} aria-hidden="true">{flow?<><i className={styles.incomeBar} style={{height:b.income/maxFlow*100+'%'}}/><i className={styles.expenseBar} style={{height:b.expense/maxFlow*100+'%'}}/></>:<i className={styles.dot} style={{top:position(b.closingBalance)+'%'}}/>}</span>
            <span>{shortDate(b.start,granularity)}</span>
            <span className={styles.pointValue}>{flow?money(b.net):money(b.closingBalance)}</span>
            <span className="sr-only">{` · ${bucketLabel(b,date)}${flow
              ? ` · ${copy.net} ${money(b.net)} · ${copy.income} ${money(b.income)} · ${copy.expense} ${money(b.expense)}`
              : ` · ${copy.bucketClosingBalance} ${money(b.closingBalance)}`}`}</span>
          </Button>)}
        </div>
      </div>
    </div>
    {lastPage>0&&<div className={styles.pager}><Button disabled={index===0} onClick={()=>setPage(index-1)}>{copy.prev}</Button><span>{index+1}/{lastPage+1}</span><Button disabled={index===lastPage} onClick={()=>setPage(index+1)}>{copy.next}</Button></div>}
    {flow&&<p className={styles.hint}>{copy.pointHint}</p>}
  </>;
}
