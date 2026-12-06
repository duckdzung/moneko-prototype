// DUC-10: read-only financial projections over the confirmed ledger.
// Calendar arithmetic uses ISO business dates, never browser timezone or clock.
import { budgetPeriod } from './budget.js';
import type { BudgetCycle, BudgetPeriod } from './budget.js';
import { validDate } from '../components/transactions/transaction-utils.js';
import { rowAccountEffect } from '../components/accounts/account-utils.js';
import { isCategoryActive } from '../components/categories/category-utils.js';
import type { CategoryRecord, CategoryType } from '../components/categories/category-utils.js';
import type { AccountDto, TransactionDto } from '../api/contracts.js';

export type ReportRange = BudgetPeriod;
export type ReportPeriod = BudgetCycle;
export type ReportAccountScope = {mode:'all'} | {mode:'selected';ids:readonly string[]};
export type ReportGranularity = 'day'|'month'|'year';
export type CashFlow = {income:number;expense:number;net:number;incomeIds:string[];expenseIds:string[]};
export type ReportBucket = ReportRange & CashFlow & {openingBalance:number;closingBalance:number;balanceIds:string[]};
export type CategoryGroup = {id:string|null;label:string;archived:boolean;amount:number;transactionIds:string[];children:CategoryGroup[]};
export type ReportProjection = {range:ReportRange;granularity:ReportGranularity;cashFlow:CashFlow;incomeCategories:CategoryGroup[];expenseCategories:CategoryGroup[];buckets:ReportBucket[];openingBalance:number;closingBalance:number;balanceToday:number;currentBalance:number};

const dayMillis=86400000;
const at=(day:string)=>Date.parse(day+'T00:00:00Z');
function assertRange(range:ReportRange){
  if(!validDate(range.start)||!validDate(range.end)||range.start>range.end)throw new RangeError('Khoảng thời gian báo cáo không hợp lệ.');
}
export function reportRange(period:ReportPeriod,businessDay:string,custom?:ReportRange):ReportRange{
  return budgetPeriod(period,businessDay,custom);
}
export function reportGranularity(period:ReportPeriod,range:ReportRange):ReportGranularity{
  assertRange(range);
  if(period==='year')return 'month';
  if(period!=='custom')return 'day';
  const days=(at(range.end)-at(range.start))/dayMillis+1;
  return days<=31?'day':days<=365?'month':'year';
}
export function reportBuckets(range:ReportRange,granularity:ReportGranularity):ReportRange[]{
  assertRange(range);
  const result:ReportRange[]=[];
  let start=range.start;
  while(start<=range.end){
    const canonical=granularity==='day'?{start,end:start}:budgetPeriod(granularity,start);
    const end=canonical.end<range.end?canonical.end:range.end;
    result.push({start,end});
    if(end===range.end)break;
    start=new Date(at(end)+dayMillis).toISOString().slice(0,10);
  }
  return result;
}
const sum=(a:number,b:number)=>{
  const result=a+b;
  if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||!Number.isSafeInteger(result))throw new RangeError('Tổng báo cáo vượt giới hạn VND an toàn.');
  return result;
};
export function reportBalanceEffect(row:TransactionDto,selected:ReadonlySet<string>):number{
  const involved=row.kind==='transfer'?[row.source,row.target]:[row.account];
  return [...new Set(involved)].reduce((v,id)=>id&&selected.has(id)?sum(v,rowAccountEffect(row,id)):v,0);
}
function emptyFlow():CashFlow{return {income:0,expense:0,net:0,incomeIds:[],expenseIds:[]};}
function appendFlow(flow:CashFlow,row:TransactionDto,kind:CategoryType,amount:number){
  flow[kind]=sum(flow[kind],amount);
  flow.net=sum(flow.income,-flow.expense);
  (kind==='income'?flow.incomeIds:flow.expenseIds).push(row.id);
}
type Contribution={row:TransactionDto;kind:CategoryType;amount:number;categoryId?:string};
function contribution(row:TransactionDto,selected:Set<string>):Contribution|null{
  if(row.kind==='adjustment')return null;
  if(row.kind==='transfer'){
    const fee=row.fee??0;
    return fee&&selected.has(row.source??row.account)?{row,kind:'expense',amount:fee,categoryId:row.feeCategoryId}:null;
  }
  if(!selected.has(row.account))return null;
  return {row,kind:row.kind,amount:Math.abs(row.amount),categoryId:row.categoryId};
}
// Each flow contribution is assigned once at root and once in its root's
// disjoint drill-down children. Direct parent transactions get their own child.
// Missing/invalid category references are visible as Uncategorized, not dropped.
function breakdown(entries:Contribution[],categories:CategoryRecord[],kind:CategoryType):CategoryGroup[]{
  const directory=new Map(categories.filter(c=>c.type===kind).map(c=>[c.id,c]));
  const groups=new Map<string|null,CategoryGroup>();
  const children=new Map<string|null,Map<string|null,CategoryGroup>>();
  const make=(category:CategoryRecord|undefined,label:string):CategoryGroup=>({id:category?.id??null,label,archived:category?!isCategoryActive(categories,category.id):false,amount:0,transactionIds:[],children:[]});
  const append=(g:CategoryGroup,e:Contribution)=>{g.amount=sum(g.amount,e.amount);g.transactionIds.push(e.row.id);};
  for(const e of entries){
    if(e.kind!==kind)continue;
    const cat=e.categoryId?directory.get(e.categoryId):undefined;
    const root=cat?.parentId?directory.get(cat.parentId):cat;
    const rootId=root?.id??null;
    let group=groups.get(rootId);
    if(!group){group=make(root,root?.value??'Chưa phân loại');groups.set(rootId,group);}
    append(group,e);
    if(!root)continue;
    let nested=children.get(rootId);
    if(!nested){nested=new Map();children.set(rootId,nested);}
    const child=cat?.parentId===rootId?cat:root;
    const childId=child.id;
    let item=nested.get(childId);
    if(!item){item=make(child,childId===rootId?'Trực tiếp · '+root.value:child.value);nested.set(childId,item);}
    append(item,e);
  }
  const order=(a:CategoryGroup,b:CategoryGroup)=>b.amount-a.amount||a.label.localeCompare(b.label,'vi-VN')||(a.id??'').localeCompare(b.id??'');
  return [...groups.values()].map(g=>({...g,children:[...(children.get(g.id)?.values()??[])].sort(order)})).sort(order);
}
export function projectReports(accounts:readonly AccountDto[],rows:readonly TransactionDto[],categories:CategoryRecord[],scope:ReportAccountScope,period:ReportPeriod,businessDay:string,custom?:ReportRange):ReportProjection{
  const range=reportRange(period,businessDay,custom);
  const granularity=reportGranularity(period,range);
  const ids=scope.mode==='all'?accounts.map(a=>a.id):scope.ids;
  if(scope.mode==='selected'&&(!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!accounts.some(a=>a.id===id))))throw new RangeError('Chọn tài khoản báo cáo hợp lệ.');
  const selected=new Set(ids);
  const initial=accounts.filter(a=>selected.has(a.id)).reduce((v,a)=>sum(v,a.openingBalance),0);
  const sorted=[...rows].sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
  let currentBalance=initial,balanceToday=initial,openingBalance=initial;
  const effects=new Map<string,number>();
  for(const row of sorted){
    if(!validDate(row.date))throw new RangeError('Ngày giao dịch không hợp lệ.');
    const effect=reportBalanceEffect(row,selected);
    effects.set(row.id,effect);
    currentBalance=sum(currentBalance,effect);
    if(row.date<=businessDay)balanceToday=sum(balanceToday,effect);
    if(row.date<range.start)openingBalance=sum(openingBalance,effect);
  }
  const cashFlow=emptyFlow(),entries:Contribution[]=[];
  const buckets:ReportBucket[]=reportBuckets(range,granularity).map(p=>({...p,...emptyFlow(),openingBalance:0,closingBalance:0,balanceIds:[]}));
  let index=0;
  for(const row of sorted){
    if(row.date<range.start||row.date>range.end)continue;
    while(row.date>buckets[index].end)index++;
    const bucket=buckets[index];
    const effect=effects.get(row.id)??0;
    // Include only rows changing the selected aggregate balance. A transfer
    // between two selected accounts with zero fee has no aggregate effect.
    if(effect!==0){bucket.closingBalance=sum(bucket.closingBalance,effect);bucket.balanceIds.push(row.id);}
    const entry=contribution(row,selected);
    if(entry){entries.push(entry);appendFlow(cashFlow,row,entry.kind,entry.amount);appendFlow(bucket,row,entry.kind,entry.amount);}
  }
  let closingBalance=openingBalance;
  for(const bucket of buckets){bucket.openingBalance=closingBalance;closingBalance=sum(closingBalance,bucket.closingBalance);bucket.closingBalance=closingBalance;}
  return {range,granularity,cashFlow,incomeCategories:breakdown(entries,categories,'income'),expenseCategories:breakdown(entries,categories,'expense'),buckets,openingBalance,closingBalance,balanceToday,currentBalance};
}
