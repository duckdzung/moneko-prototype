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
import styles from './Budgets.module.css';

type Option={id:string;label:string;disabled?:boolean};
const all:BudgetScope={mode:'all'};
const cycleLabels:Record<BudgetCycle,string>={week:'Tuần',month:'Tháng',year:'Năm',custom:'Tùy chỉnh'};
function ScopeFields({label,scope,options,onChange}:{label:string;scope:BudgetScope;options:Option[];onChange:(v:BudgetScope)=>void}){
  const radio=useId();
  const selected=scope.mode==='selected'?scope.ids:[];
  const retained:Option[]=selected.filter(id=>!options.some(o=>o.id===id)).map(id=>({id,label:'Không còn tồn tại: '+id}));
  const toggle=(id:string)=>onChange({mode:'selected',ids:selected.includes(id)?selected.filter(x=>x!==id):[...selected,id]});
  return <fieldset className={styles.fieldset}><legend>{label}</legend>
    <label className={styles.option}><input type="radio" name={radio} checked={scope.mode==='all'} onChange={()=>onChange(all)} className={styles.choice} style={{width:20,height:20,minHeight:20,padding:0}}/><span>Tất cả {label.toLocaleLowerCase('vi-VN')}</span></label>
    <label className={styles.option}><input type="radio" name={radio} checked={scope.mode==='selected'} onChange={()=>onChange({mode:'selected',ids:[]})} className={styles.choice} style={{width:20,height:20,minHeight:20,padding:0}}/><span>Chọn {label.toLocaleLowerCase('vi-VN')}</span></label>
    {scope.mode==='selected'&&<div className={styles.options}>{[...options,...retained].map(o=><label className={styles.option} key={o.id}><Checkbox checked={selected.includes(o.id)} disabled={o.disabled===true&&!selected.includes(o.id)} onChange={()=>toggle(o.id)} className={styles.choice} style={{width:20,height:20,minHeight:20,padding:0}}/><span>{o.label}</span></label>)}</div>}
  </fieldset>;
}
type Props={snapshot:LedgerSnapshot;series?:BudgetSeries;blocked:boolean;onClose:()=>void;onSave:(change:BudgetCommand)=>Promise<string>};
export function BudgetForm({snapshot,series,blocked,onClose,onSave}:Props){
  const last=series?.periods[series.periods.length-1];
  const cycleId=useId();
  const scheduleChanged=()=>cycle!==series?.cycle||cycle==='custom'&&(start!==last?.start||end!==last?.end);
  const [name,setName]=useState(last?.name??'');
  const [limit,setLimit]=useState(last?String(last.limit):'');
  const [accounts,setAccounts]=useState<BudgetScope>(last?.filter.accounts??all);
  const [categories,setCategories]=useState<BudgetScope>(last?.filter.categories??all);
  const [cycle,setCycle]=useState<BudgetCycle>(series?.cycle??'month');
  const [repeating,setRepeating]=useState(series?.repeating??true);
  const [start,setStart]=useState(last?.start??snapshot.businessDay);
  const [end,setEnd]=useState(last?.end??snapshot.businessDay);
  const [error,setError]=useState('');
  const [saving,setSaving]=useState(false);
  const lock=useRef(false);
  const fingerprint=()=>JSON.stringify([name,limit,accounts,categories,cycle,repeating,start,end]);
  const initial=useRef(fingerprint());
  useDraftNavigation(()=>({dirty:fingerprint()!==initial.current,busy:lock.current}));
  const close=()=>{if(!lock.current&&allowDiscard(fingerprint(),initial.current))onClose();};
  const submit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();if(lock.current||blocked)return;
    const config={name:name.trim(),limit:Number(limit),filter:{accounts,categories}};
    const draft:BudgetDraft={...config,cycle,repeating:cycle==='custom'?false:series?.repeating??repeating,...(cycle==='custom'?{custom:{start,end}}:{})};
    if(!budgetDraftSchema.safeParse(draft).success){setError('Kiểm tra tên, hạn mức nguyên VND, phạm vi và ngày của ngân sách.');return;}
    lock.current=true;setSaving(true);setError('');
    try{const message=await onSave(series?{action:'edit',id:series.id,config,...(scheduleChanged()?{schedule:{cycle,...(cycle==='custom'?{custom:{start,end}}:{})}}:{})}:{action:'create',id:'budget-'+crypto.randomUUID(),draft});if(message)setError(message);else onClose();}
    finally{lock.current=false;setSaving(false);}
  };
  const accountOptions=snapshot.accounts.map(a=>({id:a.id,label:a.label+(a.archived?' · Đã lưu trữ':'')}));
  const retained=categories.mode==='selected'?categories.ids:[];
  const categoryOptions=snapshot.categories.filter(c=>c.type==='expense'&&(isCategoryActive(snapshot.categories,c.id)||retained.includes(c.id))).map(c=>({
    id:c.id,label:(c.parentId?(snapshot.categories.find(p=>p.id===c.parentId)?.value??'')+' / ':'')+c.value+(!isCategoryActive(snapshot.categories,c.id)?' · Đã lưu trữ':''),disabled:!isCategoryActive(snapshot.categories,c.id),
  }));
  return <DialogSurface kind="form" aria-label={series?'Chỉnh sửa ngân sách':'Thêm ngân sách'} onDismiss={close} onSubmit={submit} busy={saving} className={styles.form}>
    <div className="mk-section"><h2>{series?'Chỉnh sửa ngân sách':'Thêm ngân sách'}</h2><IconButton aria-label="Đóng" onClick={close}><X size={20}/></IconButton></div>
    <label>Tên ngân sách<Input value={name} onChange={e=>setName(e.target.value)} required/></label>
    <label>Hạn mức (VND)<AmountInput digits={limit} onDigitsChange={setLimit} placeholder="0" required/></label>
    {series&&last&&<p className={styles.hint}>Kỳ hiện tại hoặc sắp tới: {prettyDate(last.start)} – {prettyDate(last.end)}. Không thay đổi kỳ đã kết thúc. Nếu kỳ mới chồng lấn lịch sử, hãy tạo ngân sách mới.</p>}
    <label><span id={cycleId}>Chu kỳ</span><select aria-labelledby={cycleId} value={cycle} onChange={e=>{const next=e.target.value as BudgetCycle;setCycle(next);if(next==='custom'&&!series)setRepeating(false);}}>{Object.entries(cycleLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    {cycle==='custom'?<div className={styles.dates}><label>Từ ngày<DateInput value={start} onChange={e=>setStart(e.target.value)} required/></label><label>Đến ngày<DateInput value={end} min={start} onChange={e=>setEnd(e.target.value)} required/></label></div>:!series&&<label className={styles.option}><Checkbox checked={repeating} onChange={e=>setRepeating(e.target.checked)} className={styles.choice} style={{width:20,height:20,minHeight:20,padding:0}}/><span>Lặp lại mỗi kỳ</span></label>}
    {series&&<p className={styles.hint}>{cycle==='custom'?'Kỳ tùy chỉnh không lặp lại.':series.repeating?'Ngân sách tiếp tục lặp lại theo chu kỳ mới.':'Ngân sách không tự bật lặp lại.'}</p>}
    <ScopeFields label="Tài khoản" scope={accounts} options={accountOptions} onChange={setAccounts}/>
    <ScopeFields label="Danh mục" scope={categories} options={categoryOptions} onChange={setCategories}/>
    <p className={styles.hint}>Danh mục cha bao gồm danh mục con. Chỉ tính chi tiêu và phí chuyển tiền; vượt hạn mức không chặn giao dịch.</p>
    {error&&<Alert>{error}</Alert>}
    <Button type="submit" variant="primary" loading={saving} disabled={blocked}>Lưu ngân sách</Button>
  </DialogSurface>;
}
