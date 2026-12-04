// Recurring rules and occurrence processing are independent of the UI and clock.
import { validDate, validateTransaction, sortTransactions } from '../transactions/transaction-utils.js';
import type { TransactionDraft, TransactionRowData } from '../transactions/transaction-utils.js';
import { safeLedger, precisionError } from '../accounts/account-utils.js';
import type { AccountRecord } from '../accounts/account-utils.js';
import type { CategoryRecord } from '../categories/category-utils.js';

export type Occurrence = { date:string; transactionId:string };
export type Rule = Omit<TransactionDraft,'date'> & {
  id:string; note:string; interval:string; unit:string; start:string; end:string;
  status:'active'|'paused'|'ended'; next:string; generated:Occurrence[];
};
export type RecurringLedger<T extends TransactionRowData> = { rows:T[]; rules:Rule[] };
type Account=Pick<AccountRecord,'value'|'archived'|'openingBalance'>;
export type RecurringAction =
  | {type:'create'; rule:Rule; selected:string[]}
  | {type:'edit'; rule:Rule}
  | {type:'pause'|'resume'|'delete'; id:string};
export type RecurringContext<T extends TransactionRowData> = {
  today:string; accounts:Account[]; categories:CategoryRecord[];
  makeRow:(rule:Rule,date:string,id:string)=>T;
};
export const OCCURRENCE_LIMIT=5000;
const limitError='Quá nhiều kỳ định kỳ để xử lý trong một lần ở prototype. Không có dữ liệu nào của quy tắc được ghi.';
const calendarError='Lịch định kỳ vượt phạm vi ngày được hỗ trợ (năm 0001–9999).';
const DAY=86400000;
const iso=(d:Date)=>Number.isFinite(d.getTime())&&d.getUTCFullYear()>=1&&d.getUTCFullYear()<=9999?d.toISOString().slice(0,10):'';
const plusDays=(date:string,n:number)=>iso(new Date(Date.parse(date+'T00:00:00Z')+n*DAY));
const validSchedule=(r:Rule)=>validDate(r.start)&&(!r.end||validDate(r.end)&&r.end>=r.start)&&/^\d+$/.test(r.interval)&&Number.isSafeInteger(Number(r.interval))&&Number(r.interval)>0&&['day','week','month','year'].includes(r.unit);
export function occurrence(r:Rule,index:number):string {
  if(!validSchedule(r)||!Number.isSafeInteger(index)||index<0)return '';
  const [y,m,d]=r.start.split('-').map(Number),n=Number(r.interval)*index;
  if(!Number.isSafeInteger(n))return '';
  if(r.unit==='day'||r.unit==='week')return plusDays(r.start,n*(r.unit==='week'?7:1));
  const month=(y-1)*12+m-1+(r.unit==='month'?n:n*12);
  if(!Number.isSafeInteger(month)||month<0||month>=9999*12)return '';
  const year=Math.floor(month/12)+1,mon=month%12;
  const last=new Date(0);last.setUTCFullYear(year,mon+1,0);
  const date=new Date(0);date.setUTCFullYear(year,mon,Math.min(d,last.getUTCDate()));
  return iso(date);
}
// Find the first occurrence on/after a date without scanning from the original anchor.
function firstIndex(r:Rule,date:string){
  if(date<=r.start)return 0;
  let lo=0,hi=1;
  const before=(i:number)=>{const d=occurrence(r,i);return !!d&&d<date;};
  while(before(hi))hi*=2;
  while(lo+1<hi){const mid=Math.floor((lo+hi)/2);if(before(mid))lo=mid;else hi=mid;}
  return hi;
}
export function nextOnOrAfter(r:Rule,date:string){
  if(!validSchedule(r)||!validDate(date))return {date:'',error:'Lịch định kỳ không hợp lệ.'};
  if(r.end&&date>r.end)return {date:'',error:''};
  const next=occurrence(r,firstIndex(r,date));
  if(!next)return {date:'',error:r.end?'':calendarError};
  return {date:r.end&&next>r.end?'':next,error:''};
}
export function nextAfter(r:Rule,date:string){
  const tomorrow=plusDays(date,1);
  return tomorrow?nextOnOrAfter(r,tomorrow):{date:'',error:r.end?'':calendarError};
}
export function validateRule(r:Rule,accounts:Account[],categories:CategoryRecord[]){
  if(!validSchedule(r))return 'Kiểm tra chu kỳ, ngày bắt đầu và ngày kết thúc.';
  return validateTransaction({...r,date:r.start},accounts,categories);
}
export function planCreation(r:Rule,today:string){
  if(!validSchedule(r)||!validDate(today))return {past:[] as string[],todayDue:false,next:'',error:'Lịch định kỳ không hợp lệ.'};
  const past:string[]=[];
  let i=0;
  for(;i<=OCCURRENCE_LIMIT;i++){
    const date=occurrence(r,i);
    if(!date||r.end&&date>r.end)break;
    if(date>=today)break;
    if(past.length===OCCURRENCE_LIMIT)return {past:[],todayDue:false,next:'',error:limitError};
    past.push(date);
  }
  const current=occurrence(r,i);
  const todayDue=current===today&&(!r.end||today<=r.end);
  const next=nextAfter(r,today);
  return {past,todayDue,next:next.date,error:next.error};
}
export const occurrenceId=(ruleId:string,date:string)=>'recurring:'+ruleId+':'+date;

type Applied<T extends TransactionRowData>={ledger:RecurringLedger<T>;error:string};
const unchanged=<T extends TransactionRowData>(ledger:RecurringLedger<T>,error=''):Applied<T>=>({ledger,error});
function replaceRule<T extends TransactionRowData>(ledger:RecurringLedger<T>,r:Rule,rows=ledger.rows):RecurringLedger<T>{
  return {rows,rules:ledger.rules.some(x=>x.id===r.id)?ledger.rules.map(x=>x.id===r.id?r:x):[...ledger.rules,r]};
}
// The occurrence journal is independent of rows (including edited or deleted rows).
function generate<T extends TransactionRowData>(ledger:RecurringLedger<T>,r:Rule,dates:string[],ctx:RecurringContext<T>){
  const processed=new Map(r.generated.map(x=>[x.date,x])),existing=new Set(ledger.rows.map(x=>x.id));
  const added:T[]=[],generated=[...r.generated];
  for(const date of dates){
    if(processed.has(date))continue;
    const id=occurrenceId(r.id,date);
    if(!existing.has(id)){added.push(ctx.makeRow(r,date,id));existing.add(id);}
    const item={date,transactionId:id};generated.push(item);processed.set(date,item);
  }
  if(!safeLedger([...added,...ledger.rows],ctx.accounts))return {rows:ledger.rows,generated:r.generated,error:precisionError};
  return {rows:added.length?sortTransactions([...added,...ledger.rows]):ledger.rows,generated,error:''};
}
// A single rule's due periods and cursor are committed atomically or not at all.
export function advanceRule<T extends TransactionRowData>(ledger:RecurringLedger<T>,r:Rule,ctx:RecurringContext<T>):Applied<T>{
  if(r.status==='ended')return unchanged(ledger);
  if(!validSchedule(r)||!validDate(ctx.today))return unchanged(ledger,'Lịch định kỳ không hợp lệ.');
  if(r.status==='paused'){
    return r.end&&ctx.today>r.end?{ledger:replaceRule(ledger,{...r,status:'ended',next:''}),error:''}:unchanged(ledger);
  }
  if(!r.next)return unchanged(ledger,'Quy tắc hoạt động thiếu kỳ tiếp theo.');
  if(r.next>ctx.today)return unchanged(ledger);
  const reason=validateRule(r,ctx.accounts,ctx.categories);
  if(reason)return unchanged(ledger,reason);
  const dates:string[]=[];
  let index=firstIndex(r,r.next),date=occurrence(r,index);
  if(date!==r.next)return unchanged(ledger,'Kỳ tiếp theo không khớp lịch định kỳ.');
  while(date&&date<=ctx.today&&(!r.end||date<=r.end)){
    if(dates.length>=OCCURRENCE_LIMIT)return unchanged(ledger,limitError);
    dates.push(date);date=occurrence(r,++index);
  }
  const next=nextAfter(r,ctx.today);
  if(next.error)return unchanged(ledger,next.error);
  const batch=generate(ledger,r,dates,ctx);
  if(batch.error)return unchanged(ledger,batch.error);
  return {ledger:replaceRule(ledger,{...r,generated:batch.generated,next:next.date,status:next.date?'active':'ended'},batch.rows),error:''};
}
export function processRecurring<T extends TransactionRowData>(ledger:RecurringLedger<T>,ctx:RecurringContext<T>){
  let current=ledger;
  const errors:{id:string;message:string}[]=[];
  for(const rule of ledger.rules){
    const result=advanceRule(current,rule,ctx);
    current=result.ledger;if(result.error)errors.push({id:rule.id,message:result.error});
  }
  return {ledger:current,errors};
}
export function applyRecurringAction<T extends TransactionRowData>(ledger:RecurringLedger<T>,action:RecurringAction,ctx:RecurringContext<T>):Applied<T>{
  if(action.type==='create'){
    const r=action.rule;
    if(!r.id||ledger.rules.some(x=>x.id===r.id))return unchanged(ledger,'ID quy tắc bị trùng.');
    const reason=validateRule(r,ctx.accounts,ctx.categories);
    if(reason)return unchanged(ledger,reason);
    const plan=planCreation(r,ctx.today);
    if(plan.error)return unchanged(ledger,plan.error);
    if(action.selected.some(d=>!plan.past.includes(d)))return unchanged(ledger,'Danh sách kỳ quá khứ đã thay đổi. Kiểm tra lại.');
    const selected=new Set(action.selected),dates=plan.past.filter(d=>selected.has(d));
    if(plan.todayDue)dates.push(ctx.today);
    if(dates.length>OCCURRENCE_LIMIT)return unchanged(ledger,limitError);
    const fresh:Rule={...r,generated:[],next:plan.next,status:plan.next?'active':'ended'};
    const batch=generate(ledger,fresh,dates,ctx);
    if(batch.error)return unchanged(ledger,batch.error);
    return {ledger:replaceRule(ledger,{...fresh,generated:batch.generated},batch.rows),error:''};
  }
  const id=action.type==='edit'?action.rule.id:action.id;
  const original=ledger.rules.find(x=>x.id===id);
  if(!original)return unchanged(ledger,'Quy tắc không còn tồn tại.');
  if(action.type==='delete')return {ledger:{...ledger,rules:ledger.rules.filter(x=>x.id!==id)},error:''};
  if(original.status==='ended')return unchanged(ledger,'Quy tắc đã kết thúc.');
  if(action.type==='resume'){
    if(original.status!=='paused')return unchanged(ledger,'Quy tắc không ở trạng thái tạm dừng.');
    const reason=validateRule(original,ctx.accounts,ctx.categories);
    if(reason)return unchanged(ledger,reason);
    const next=nextAfter(original,ctx.today);
    if(next.error)return unchanged(ledger,next.error);
    return {ledger:replaceRule(ledger,{...original,next:next.date,status:next.date?'active':'ended'}),error:''};
  }
  if(action.type==='pause'&&original.status!=='active')return unchanged(ledger,'Quy tắc không hoạt động.');
  if(action.type==='edit'){
    const reason=validateRule(action.rule,ctx.accounts,ctx.categories);
    if(reason)return unchanged(ledger,reason);
  }
  // Settle the old schedule before changing it. If anything fails, retain original state.
  const settled=advanceRule(ledger,original,ctx);
  if(settled.error)return unchanged(ledger,settled.error);
  const old=settled.ledger.rules.find(x=>x.id===id)!;
  if(action.type==='pause')return {ledger:replaceRule(settled.ledger,{...old,status:old.status==='ended'?'ended':'paused'}),error:''};
  if(action.type!=='edit')return unchanged(ledger,'Thao tác không hợp lệ.');
  const next=nextAfter(action.rule,ctx.today);
  if(next.error)return unchanged(ledger,next.error);
  const edited:Rule={...action.rule,generated:old.generated,next:next.date,status:next.date?(original.status==='paused'?'paused':'active'):'ended'};
  return {ledger:replaceRule(settled.ledger,edited),error:''};
}
