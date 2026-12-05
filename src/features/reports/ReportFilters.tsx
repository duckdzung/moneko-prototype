import { useId } from 'react';
import { Checkbox, Alert } from '@/shared/ui/Controls';
import { DateInput } from '@/shared/business/DateInput';
import { prettyDate } from '@/shared/business/money';
import { getAccountDirectory } from '@/components/accounts/account-utils';
import type { AccountDto } from '@/api/contracts';
import type { ReportPeriod, ReportRange, ReportAccountScope } from '@/domain/reports';
import styles from './Reports.module.css';

export type ReportFilter={period:ReportPeriod;custom:ReportRange;scope:ReportAccountScope};
type Props={accounts:AccountDto[];filter:ReportFilter;range?:ReportRange;error:string;onChange:(value:ReportFilter)=>void};
export function ReportFilters({accounts,filter,range,error,onChange}:Props){
  const periodId=useId(),scopeId=useId();
  const selected=filter.scope.mode==='selected'?filter.scope.ids:[];
  const directory=getAccountDirectory(accounts.map(a=>({...a,value:a.id})));
  const update=(patch:Partial<ReportFilter>)=>onChange({...filter,...patch});
  return <section className={'mk-card '+styles.filters} aria-label="Bộ lọc báo cáo">
    <div className={styles.filterTop}>
      <label className={styles.field}><span id={periodId}>Thời gian</span><select aria-labelledby={periodId} value={filter.period} onChange={e=>update({period:e.target.value as ReportPeriod})}>
        <option value="week">Tuần này</option><option value="month">Tháng này</option><option value="year">Năm nay</option><option value="custom">Tùy chỉnh</option>
      </select></label>
      <fieldset className={styles.scope}><legend>Tài khoản</legend>
        <label className={styles.choice}><input type="radio" name={scopeId} checked={filter.scope.mode==='all'} onChange={()=>update({scope:{mode:'all'}})}/> Tất cả tài khoản</label>
        <label className={styles.choice}><input type="radio" name={scopeId} checked={filter.scope.mode==='selected'} onChange={()=>update({scope:{mode:'selected',ids:[]}})}/> Chọn tài khoản</label>
      </fieldset>
    </div>
    {filter.period==='custom'&&<div className={styles.dates}>
      <label className={styles.field}>Từ ngày<DateInput value={filter.custom.start} onChange={e=>update({custom:{...filter.custom,start:e.target.value}})}/></label>
      <label className={styles.field}>Đến ngày<DateInput value={filter.custom.end} onChange={e=>update({custom:{...filter.custom,end:e.target.value}})}/></label>
    </div>}
    {filter.scope.mode==='selected'&&<fieldset className={styles.scope}><legend>Chọn một hoặc nhiều tài khoản</legend><div className={styles.accountChoices}>
      {directory.allAccountOptions.map(a=><label key={a.value} className={styles.choice}><Checkbox checked={selected.includes(a.value)} onChange={()=>update({scope:{mode:'selected',ids:selected.includes(a.value)?selected.filter(id=>id!==a.value):[...selected,a.value]}})}/>{a.label}</label>)}
      {selected.filter(id=>!accounts.some(a=>a.id===id)).map(id=><label key={id} className={styles.choice}><Checkbox checked onChange={()=>update({scope:{mode:'selected',ids:selected.filter(x=>x!==id)}})}/>Tài khoản không còn tồn tại: {id}</label>)}
      {!accounts.length&&<p>Chưa có tài khoản.</p>}
    </div></fieldset>}
    {range&&<p className={styles.hint}>Kỳ báo cáo: {prettyDate(range.start)} – {prettyDate(range.end)} · Bao gồm ngày kết thúc</p>}
    {error&&<Alert>{error}</Alert>}
  </section>;
}
