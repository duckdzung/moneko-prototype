import { useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import { Button, IconButton, Input, Checkbox, Alert } from '@/shared/ui/Controls';
import { DialogSurface } from '@/shared/ui/DialogSurface';
import { AmountInput } from '@/shared/business/AmountInput';
import { DateInput } from '@/shared/business/DateInput';
import { useDraftNavigation } from '@/shared/business/draft-navigation';
import { allowDiscard } from '@/shared/business/discard';
import { budgetDraftSchema } from '@/api/validation';
import type { BudgetCommand, LedgerSnapshot } from '@/api/contracts';
import type { BudgetSeries, BudgetDraft } from '@/domain/budget-lifecycle';
import type { BudgetScope, BudgetCycle } from '@/domain/budget';
import { isCategoryActive } from '@/components/categories/category-utils';
import { prettyDate } from '@/shared/business/money';
import { useLocale } from '@/shared/i18n/locale';
import { budgetCopy, budgetErrorMessage } from './budget-copy';
import type { BudgetCommandError, BudgetScopeCopy } from './budget-copy';
import styles from './Budgets.module.css';

type Option={id:string;label:string;disabled?:boolean};
const all:BudgetScope={mode:'all'};
function ScopeFields({copy,scope,options,missingItem,onChange}:{copy:BudgetScopeCopy;scope:BudgetScope;options:Option[];missingItem:(id:string)=>string;onChange:(v:BudgetScope)=>void}){
  const radio=useId();
  const selected=scope.mode==='selected'?scope.ids:[];
  const retained:Option[]=selected.filter(id=>!options.some(o=>o.id===id)).map(id=>({id,label:missingItem(id)}));
  const toggle=(id:string)=>onChange({mode:'selected',ids:selected.includes(id)?selected.filter(x=>x!==id):[...selected,id]});
  return <fieldset className={styles.fieldset}><legend>{copy.label}</legend>
    <label className={styles.option}><input type="radio" name={radio} checked={scope.mode==='all'} onChange={()=>onChange(all)} className={styles.choice} style={{width:20,height:20,minHeight:20,padding:0}}/><span>{copy.all}</span></label>
    <label className={styles.option}><input type="radio" name={radio} checked={scope.mode==='selected'} onChange={()=>onChange({mode:'selected',ids:[]})} className={styles.choice} style={{width:20,height:20,minHeight:20,padding:0}}/><span>{copy.selected}</span></label>
    {scope.mode==='selected'&&<div className={styles.options}>{[...options,...retained].map(o=><label className={styles.option} key={o.id}><Checkbox checked={selected.includes(o.id)} disabled={o.disabled===true&&!selected.includes(o.id)} onChange={()=>toggle(o.id)} className={styles.choice} style={{width:20,height:20,minHeight:20,padding:0}}/><span>{o.label}</span></label>)}</div>}
  </fieldset>;
}
type Props={snapshot:LedgerSnapshot;series?:BudgetSeries;blocked:boolean;onClose:()=>void;onSave:(change:BudgetCommand)=>Promise<BudgetCommandError|null>};
export function BudgetForm({snapshot,series,blocked,onClose,onSave}:Props){
  const locale=useLocale();
  const copy=budgetCopy[locale];
  const title=series?copy.edit:copy.add;
  const last=series?.periods[series.periods.length-1];
  const cycleId=useId();
  const [name,setName]=useState(last?.name??'');
  const [limit,setLimit]=useState(last?String(last.limit):'');
  const [accounts,setAccounts]=useState<BudgetScope>(last?.filter.accounts??all);
  const [categories,setCategories]=useState<BudgetScope>(last?.filter.categories??all);
  const [cycle,setCycle]=useState<BudgetCycle>(series?.cycle??'month');
  const [repeating,setRepeating]=useState(series?.repeating??true);
  const [start,setStart]=useState(last?.start??snapshot.businessDay);
  const [end,setEnd]=useState(last?.end??snapshot.businessDay);
  const scheduleChanged=()=>cycle!==series?.cycle||cycle==='custom'&&(start!==last?.start||end!==last?.end);
  const [error,setError]=useState<'invalid'|BudgetCommandError|null>(null);
  const [saving,setSaving]=useState(false);
  const lock=useRef(false);
  const fingerprint=()=>JSON.stringify([name,limit,accounts,categories,cycle,repeating,start,end]);
  const initial=useRef(fingerprint());
  useDraftNavigation(()=>({dirty:fingerprint()!==initial.current,busy:lock.current}));
  const close=()=>{if(!lock.current&&allowDiscard(fingerprint(),initial.current,()=>window.confirm(copy.discard)))onClose();};
  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();if(lock.current||blocked)return;
    const config={name:name.trim(),limit:Number(limit),filter:{accounts,categories}};
    const draft:BudgetDraft={...config,cycle,repeating:cycle==='custom'?false:series?.repeating??repeating,...(cycle==='custom'?{custom:{start,end}}:{})};
    if(!budgetDraftSchema.safeParse(draft).success){setError('invalid');return;}
    lock.current=true;setSaving(true);setError(null);
    try{const failure=await onSave(series?{action:'edit',id:series.id,config,...(scheduleChanged()?{schedule:{cycle,...(cycle==='custom'?{custom:{start,end}}:{})}}:{})}:{action:'create',id:'budget-'+crypto.randomUUID(),draft});if(failure)setError(failure);else onClose();}
    finally{lock.current=false;setSaving(false);}
  };
  const accountOptions=snapshot.accounts.map(a=>({id:a.id,label:a.label+(a.archived?` · ${copy.archived}`:'')}));
  const retained=categories.mode==='selected'?categories.ids:[];
  const categoryOptions=snapshot.categories.filter(c=>c.type==='expense'&&(isCategoryActive(snapshot.categories,c.id)||retained.includes(c.id))).map(c=>({
    id:c.id,label:(c.parentId?(snapshot.categories.find(p=>p.id===c.parentId)?.value??'')+' / ':'')+c.value+(!isCategoryActive(snapshot.categories,c.id)?` · ${copy.archived}`:''),disabled:!isCategoryActive(snapshot.categories,c.id),
  }));
  return <DialogSurface kind="form" lang={locale} aria-label={title} onDismiss={close} onSubmit={submit} busy={saving} className={styles.form}>
    <div className="mk-section"><h2>{title}</h2><IconButton aria-label={copy.close} onClick={close}><X size={20}/></IconButton></div>
    <label>{copy.name}<Input value={name} onChange={e=>setName(e.target.value)} required/></label>
    <label>{copy.limit}<AmountInput digits={limit} onDigitsChange={setLimit} placeholder="0" required/></label>
    {series&&last&&<p className={styles.hint}>{copy.editPeriodHint(prettyDate(last.start),prettyDate(last.end))}</p>}
    <label><span id={cycleId}>{copy.cycle}</span><select aria-labelledby={cycleId} value={cycle} onChange={e=>{const next=e.target.value as BudgetCycle;setCycle(next);if(next==='custom'&&!series)setRepeating(false);}}>{Object.entries(copy.cycles).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    {cycle==='custom'?<div className={styles.dates}><label>{copy.from}<DateInput value={start} onChange={e=>setStart(e.target.value)} required/></label><label>{copy.to}<DateInput value={end} min={start} onChange={e=>setEnd(e.target.value)} required/></label></div>:!series&&<label className={styles.option}><Checkbox checked={repeating} onChange={e=>setRepeating(e.target.checked)} className={styles.choice} style={{width:20,height:20,minHeight:20,padding:0}}/><span>{copy.repeatEachPeriod}</span></label>}
    {series&&<p className={styles.hint}>{copy.repeatHint[cycle==='custom'?'custom':series.repeating?'repeating':'once']}</p>}
    <ScopeFields copy={copy.accounts} scope={accounts} options={accountOptions} missingItem={copy.missingScopeItem} onChange={setAccounts}/>
    <ScopeFields copy={copy.categories} scope={categories} options={categoryOptions} missingItem={copy.missingScopeItem} onChange={setCategories}/>
    <p className={styles.hint}>{copy.scopeHint}</p>
    {error&&<Alert>{error==='invalid'?copy.invalidDraft:budgetErrorMessage(locale,series?'edit':'create',error)}</Alert>}
    <Button type="submit" variant="primary" loading={saving} disabled={blocked}>{copy.save}</Button>
  </DialogSurface>;
}
