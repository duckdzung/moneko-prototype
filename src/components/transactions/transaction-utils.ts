// Pure transaction helpers, shared by the prototype and unit tests.
import { isActiveAccount, rowAccountsActive, rowAccountEffect, safeLedger, precisionError } from '../accounts/account-utils.js';
import type { AccountRecord, LedgerRow } from '../accounts/account-utils.js';
import { canUseCategory, categoryMatches } from '../categories/category-utils.js';
import type { CategoryRecord } from '../categories/category-utils.js';

export type TransactionKind = 'expense'|'income'|'transfer';
export type TransactionRowData = LedgerRow & { id:string; date:string; categoryId?:string; feeCategoryId?:string; note?:string };
export type TransactionDraft = { kind:string; amount:string; account:string; target:string; category:string; date:string; fee:string; feeCategory:string };
export type TransactionFilter = { type:string; accounts:string[]; category:string; range:boolean; from:string; to:string };
type Account = Pick<AccountRecord,'value'|'archived'|'openingBalance'>;

export const businessDate = (offset=0, now=Date.now()) => new Intl.DateTimeFormat('en-CA',{
  timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'
}).format(new Date(now+offset*86400000));
export const isoDate = (d:string) => d.split('/').reverse().join('-');
export function validDate(date:string) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date.startsWith('0000'))return false;
  const t=new Date(date+'T00:00:00Z');
  return Number.isFinite(t.getTime())&&t.toISOString().slice(0,10)===date;
}
export const sortTransactions = <T extends TransactionRowData>(rows:T[]) => [...rows].sort((a,b)=>isoDate(b.date).localeCompare(isoDate(a.date)));
export function upsertTransaction<T extends TransactionRowData>(rows:T[],row:T,originalId?:string):T[]|null {
  if(originalId){if(row.id!==originalId||!rows.some(r=>r.id===originalId))return null;return sortTransactions(rows.map(r=>r.id===originalId?row:r));}
  if(rows.some(r=>r.id===row.id))return null;
  return sortTransactions([row,...rows]);
}
export const deleteTransaction = <T extends TransactionRowData>(rows:T[],id:string) => rows.filter(r=>r.id!==id);
export const defaultAccount = (accounts:Account[],last:string) => isActiveAccount(accounts,last)?last:accounts.find(a=>!a.archived)?.value??'';
export const recentCategoryIds = (previous:string[],id:string) => [id,...previous.filter(v=>v!==id)];
export function duplicateSelection(row:TransactionRowData,accounts:Account[],categories:CategoryRecord[]){
  const account=row.source??row.account;
  const transfer=row.kind==='transfer';
  return {
    account:isActiveAccount(accounts,account)?account:'',
    target:transfer&&isActiveAccount(accounts,row.target)?row.target??'':'',
    category:!transfer&&canUseCategory(categories,row.categoryId??'',row.kind==='income'?'income':'expense')?row.categoryId??'':'',
    feeCategory:transfer&&canUseCategory(categories,row.feeCategoryId??'','expense')?row.feeCategoryId??'':''
  };
}
export function validateTransaction(draft:TransactionDraft,accounts:Account[],categories:CategoryRecord[],original?:TransactionRowData){
  const {kind,amount,account,target,category,date,fee,feeCategory}=draft;
  const n=Number(amount),charge=kind==='transfer'?Number(fee||0):0;
  if(original&&(!rowAccountsActive(original,accounts)||original.kind==='adjustment'||(original.kind==='transfer')!==(kind==='transfer')))return 'Không thể chỉnh sửa giao dịch gốc.';
  if(!['income','expense','transfer'].includes(kind))return 'Loại giao dịch không hợp lệ.';
  if(!/^\d+$/.test(amount)||!Number.isSafeInteger(n)||n<=0)return 'Nhập số tiền nguyên lớn hơn 0.';
  if(!validDate(date))return 'Chọn ngày giao dịch hợp lệ.';
  if(!isActiveAccount(accounts,account))return 'Chọn tài khoản đang hoạt động.';
  if(kind==='transfer'){
    if(!isActiveAccount(accounts,target)||target===account)return 'Chọn tài khoản đích đang hoạt động và khác nguồn.';
    if((fee!==''&&!/^\d+$/.test(fee))||!Number.isSafeInteger(charge)||charge<0||!Number.isSafeInteger(n+charge))return 'Phí chuyển tiền không hợp lệ.';
    if(charge>0&&!canUseCategory(categories,feeCategory,'expense',original?.feeCategoryId))return 'Chọn danh mục phí đang hoạt động.';
  }else if(!canUseCategory(categories,category,kind==='income'?'income':'expense',original?.kind===kind?original.categoryId:undefined))return 'Chọn danh mục phù hợp.';
  return '';
}
export function validateLedgerUpdate<T extends TransactionRowData>(rows:T[],row:T,accounts:Account[],originalId?:string){
  const next=upsertTransaction(rows,row,originalId);
  if(!next)return {rows:null,error:'Giao dịch gốc không còn tồn tại hoặc ID bị trùng.'};
  if(!safeLedger(next,accounts))return {rows:null,error:precisionError};
  return {rows:next,error:''};
}
export const availableBeforeEdit = (balance:number,account:string,original?:LedgerRow|null) => balance-(original?rowAccountEffect(original,account):0);
export const normalizeNote = (s:string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
export const feeMatches = (r:TransactionRowData,f:TransactionFilter,categories:CategoryRecord[]) => !!r.fee&&(!f.accounts.length||f.accounts.includes(r.source??r.account))&&categoryMatches(categories,r.feeCategoryId,f.category)&&(f.type==='all'||f.type==='expense'||f.type==='transfer');
export function matchesHistory(r:TransactionRowData,f:TransactionFilter,categories:CategoryRecord[]){
  if(r.kind==='transfer'){
    if(f.type==='expense'||f.category)return (f.type==='all'||f.type==='expense')&&feeMatches(r,f,categories);
    return (f.type==='all'||f.type==='transfer')&&(!f.accounts.length||f.accounts.includes(r.source??'')||f.accounts.includes(r.target??''));
  }
  return (f.type==='all'||f.type===r.kind)&&(!f.accounts.length||f.accounts.includes(r.account))&&categoryMatches(categories,r.categoryId,f.category);
}
export function filterTransactions<T extends TransactionRowData>(rows:T[],month:string,query:string,f:TransactionFilter,categories:CategoryRecord[]){
  const valid=!f.range||(validDate(f.from)&&validDate(f.to)&&f.from<=f.to);
  return sortTransactions(rows.filter(r=>{
    const date=isoDate(r.date);
    return valid&&(f.range?date>=f.from&&date<=f.to:date.startsWith(month))&&normalizeNote(r.note??'').includes(normalizeNote(query.trim()))&&matchesHistory(r,f,categories);
  }));
}
