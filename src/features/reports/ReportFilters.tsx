import { useId } from 'react';
import { Checkbox, Alert } from '@/shared/ui/Controls';
import { DateInput } from '@/shared/business/DateInput';
import { useLocale } from '@/shared/i18n/locale';
import type { ReportPeriod, ReportRange, ReportAccountScope } from '@/domain/reports';
import { reportCopy, reportError, reportFormats } from './report-copy';
import styles from './Reports.module.css';

export type ReportFilter={period:ReportPeriod;custom:ReportRange;scope:ReportAccountScope};
type Props={accounts:{ id: string; label: string }[];filter:ReportFilter;range?:ReportRange;error:string;onChange:(value:ReportFilter)=>void};
export function ReportFilters({accounts,filter,range,error,onChange}:Props){
  const locale = useLocale();
  const copy = reportCopy[locale];
  const { date } = reportFormats[locale];
  const alert = error ? reportError(locale, error) : null;
  const periodId=useId(),scopeId=useId();
  const selected=filter.scope.mode==='selected'?filter.scope.ids:[];
  const update=(patch:Partial<ReportFilter>)=>onChange({...filter,...patch});
  return <section className={'mk-card '+styles.filters} aria-label={copy.filters}>
    <div className={styles.filterTop}>
      <label className={styles.field}><span id={periodId}>{copy.period}</span><select aria-labelledby={periodId} value={filter.period} onChange={e=>update({period:e.target.value as ReportPeriod})}>
        <option value="week">{copy.periods.week}</option><option value="month">{copy.periods.month}</option><option value="year">{copy.periods.year}</option><option value="custom">{copy.periods.custom}</option>
      </select></label>
      <fieldset className={styles.scope}><legend>{copy.accounts}</legend>
        <label className={styles.choice}><input type="radio" name={scopeId} checked={filter.scope.mode==='all'} onChange={()=>update({scope:{mode:'all'}})}/> {copy.allAccounts}</label>
        <label className={styles.choice}><input type="radio" name={scopeId} checked={filter.scope.mode==='selected'} onChange={()=>update({scope:{mode:'selected',ids:[]}})}/> {copy.selectAccounts}</label>
      </fieldset>
    </div>
    {filter.period==='custom'&&<div className={styles.dates}>
      <label className={styles.field}>{copy.startDate}<DateInput value={filter.custom.start} onChange={e=>update({custom:{...filter.custom,start:e.target.value}})}/></label>
      <label className={styles.field}>{copy.endDate}<DateInput value={filter.custom.end} onChange={e=>update({custom:{...filter.custom,end:e.target.value}})}/></label>
    </div>}
    {filter.scope.mode==='selected'&&<fieldset className={styles.scope}><legend>{copy.chooseAccounts}</legend><div className={styles.accountChoices}>
      {accounts.map(a=><label key={a.id} className={styles.choice}><Checkbox checked={selected.includes(a.id)} onChange={()=>update({scope:{mode:'selected',ids:selected.includes(a.id)?selected.filter(id=>id!==a.id):[...selected,a.id]}})}/>{a.label}</label>)}
      {selected.filter(id=>!accounts.some(a=>a.id===id)).map(id=><label key={id} className={styles.choice}><Checkbox checked onChange={()=>update({scope:{mode:'selected',ids:selected.filter(x=>x!==id)}})}/>{copy.missingAccount} {id}</label>)}
      {!accounts.length&&<p>{copy.noAccounts}</p>}
    </div></fieldset>}
    {range&&<p className={styles.hint}>{copy.reportPeriod} {date(range.start)} – {date(range.end)} · {copy.inclusiveEnd}</p>}
    {alert&&<Alert lang={alert.lang}>{alert.message}</Alert>}
  </section>;
}
