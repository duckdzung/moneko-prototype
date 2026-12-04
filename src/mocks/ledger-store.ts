import { API_VERSION } from '../api/contracts.js';
import type { AccountDto, ApiError, CommandResult, LedgerCommand, LedgerSnapshot, RuleDto, RuleInput, TransactionDto, TransactionInput } from '../api/contracts.js';
import { isLedgerCommand } from '../api/validation.js';
import { accountActionReason, calculateBalances, hasAccountTransactions, isActiveAccount, rowAccountsActive, safeLedger, precisionError, summarizeRows } from '../components/accounts/account-utils.js';
import { applyCategoryChange, categoryReferences } from '../components/categories/category-utils.js';
import type { CategoryRecord } from '../components/categories/category-utils.js';
import { businessDate, deleteTransaction, isoDate, validateLedgerUpdate, validateTransaction, validDate } from '../components/transactions/transaction-utils.js';
import type { TransactionDraft, TransactionRowData } from '../components/transactions/transaction-utils.js';
import { applyRecurringAction, processRecurring } from '../components/recurring/recurring-utils.js';
import type { RecurringAction, RecurringContext, Rule } from '../components/recurring/recurring-utils.js';
import { createFixture } from './fixtures.js';

type StoredRow = TransactionRowData & { kind: TransactionDto['kind']; name: string; icon: string };
type StoredAccount = Omit<AccountDto,'id'> & { value: string };
type StoreState = { accounts: StoredAccount[]; categories: CategoryRecord[]; rows: StoredRow[]; rules: Rule[]; nextAccountSerial: number; businessDay: string; recurringErrors: { id: string; message: string }[] };
export type Clock = () => number;
const localDate = (iso: string) => iso.split('-').reverse().join('/');
const toDraft = (d: TransactionInput): TransactionDraft => ({ kind:d.kind, amount:String(d.amount), account:d.account, target:d.target, category:d.category, date:d.date, fee:d.fee ? String(d.fee) : '', feeCategory:d.feeCategory });
const toRule = (r: RuleInput): Rule => {
  const { kind, amount, account, target, category, fee, feeCategory } = toDraft({...r,date:r.start});
  return {kind,amount,account,target,category,fee,feeCategory,id:r.id,note:r.note,interval:String(r.interval),unit:r.unit,start:r.start,end:r.end,status:'active',next:'',generated:[]};
};
function ruleDto(r: Rule): RuleDto {
  return { id:r.id, kind:r.kind as RuleDto['kind'], amount:Number(r.amount), account:r.account, target:r.target, category:r.category, fee:Number(r.fee || 0), feeCategory:r.feeCategory, note:r.note, interval:Number(r.interval), unit:r.unit as RuleDto['unit'],start:r.start,end:r.end,status:r.status,next:r.next,generated:r.generated };
}
function fresh(today: string): StoreState {
  const seed = createFixture(today);
  return { accounts:seed.accounts.map(({id,...a})=>({...a,value:id})), categories:seed.categories, rows:seed.transactions.map(r=>({...r,date:localDate(r.date)})),rules:seed.rules,nextAccountSerial:seed.nextAccountSerial,businessDay:today,recurringErrors:[] };
}
function rowFor(d: TransactionInput, id: string, categories: CategoryRecord[]): StoredRow {
  const cat = categories.find(c=>c.id===d.category);
  const transfer = d.kind==='transfer';
  return { id, name:transfer?'Chuyển khoản':cat?.value??'Giao dịch', icon:transfer?'ArrowLeftRight':cat?.icon??'Wallet', kind:d.kind, account:d.account, source:d.account, target:transfer?d.target:undefined, categoryId:transfer?undefined:d.category, amount:d.kind==='expense'?-d.amount:d.amount, fee:transfer?d.fee:0, feeCategoryId:transfer&&d.fee?d.feeCategory:undefined,note:d.note,date:localDate(d.date) };
}
function recurringContext(s: StoreState, today: string): RecurringContext<StoredRow> {
  return { today, accounts:s.accounts,categories:s.categories,makeRow:(r,date,id)=>rowFor({kind:r.kind as TransactionInput['kind'],amount:Number(r.amount),account:r.account,target:r.target,category:r.category,date,fee:Number(r.fee||0),feeCategory:r.feeCategory,note:r.note},id,s.categories) };
}
type Applied = { state: StoreState; accountId?: string } | { error: ApiError };
const fail = (message: string, code: ApiError['code']='VALIDATION_FAILED'): Applied => ({error:{code,message}});
function apply(s: StoreState,c: LedgerCommand,today: string): Applied {
  switch(c.type) {
    case 'account.save': {
      const old=c.id?s.accounts.find(a=>a.value===c.id):undefined;
      if(c.id&&!old)return fail('Tài khoản không còn tồn tại.','NOT_FOUND');
      if(old?.archived)return fail('Khôi phục tài khoản trước khi chỉnh sửa.');
      if(old&&hasAccountTransactions(s.rows,old.value)&&c.draft.openingBalance!==old.openingBalance)return fail('Tài khoản đã có giao dịch. Dùng Điều chỉnh số dư.');
      const value=old?.value??'account-'+s.nextAccountSerial;
      const next={...c.draft,label:c.draft.label.trim(),note:c.draft.note.trim(),value,serial:old?.serial??s.nextAccountSerial,archived:old?.archived};
      const accounts=old?s.accounts.map(a=>a.value===value?next:a):[...s.accounts,next];
      if(!safeLedger(s.rows,accounts))return fail(precisionError);
      return {state:{...s,accounts,nextAccountSerial:old?s.nextAccountSerial:s.nextAccountSerial+1},accountId:value};
    }
    case 'account.action': {
      const a=s.accounts.find(a=>a.value===c.id);
      if(!a)return fail('Tài khoản không còn tồn tại.','NOT_FOUND');
      if(c.action==='archive'&&a.archived||c.action==='restore'&&!a.archived)return fail('Trạng thái tài khoản không hợp lệ.');
      const reason=accountActionReason(c.action,a.value,calculateBalances(s.rows,s.accounts)[a.value],s.rows,s.rules);
      if(reason)return fail(reason);
      const accounts=c.action==='delete'?s.accounts.filter(x=>x.value!==a.value):s.accounts.map(x=>x.value===a.value?{...x,archived:c.action==='archive'}:x);
      return {state:{...s,accounts}};
    }
    case 'category.change': {
      const result=applyCategoryChange(s.categories,c.change,categoryReferences(s.rows,s.rules));
      return result.error?fail(result.error):{state:result.categories===s.categories?s:{...s,categories:result.categories}};
    }
    case 'transaction.save': {
      const original=c.originalId?s.rows.find(r=>r.id===c.originalId):undefined;
      if(c.originalId&&!original)return fail('Giao dịch gốc không còn tồn tại.','NOT_FOUND');
      if(!original&&(c.id.startsWith('recurring:')||s.rows.some(r=>r.id===c.id)))return fail('ID giao dịch bị trùng hoặc dành riêng.','CONFLICT');
      const reason=validateTransaction(toDraft(c.draft),s.accounts,s.categories,original);
      if(reason)return fail(reason);
      const result=validateLedgerUpdate(s.rows,rowFor(c.draft,c.id,s.categories),s.accounts,c.originalId);
      return result.rows?{state:{...s,rows:result.rows}}:fail(result.error);
    }
    case 'transaction.delete': {
      const old=s.rows.find(r=>r.id===c.id);
      if(!old)return fail('Giao dịch không còn tồn tại.','NOT_FOUND');
      if(!rowAccountsActive(old,s.accounts))return fail('Khôi phục tài khoản trước khi xóa giao dịch.');
      // Keep occurrence journal on transaction delete.
      return {state:{...s,rows:deleteTransaction(s.rows,c.id)}};
    }
    case 'adjustment.save': {
      if(!isActiveAccount(s.accounts,c.account))return fail('Khoản điều chỉnh hoặc tài khoản không hợp lệ.');
      const original=c.originalId?s.rows.find(r=>r.id===c.originalId):undefined;
      if(c.originalId&&(!original||original.kind!=='adjustment'||original.account!==c.account))return fail('Khoản điều chỉnh gốc không hợp lệ.');
      if(!original&&(c.id.startsWith('recurring:')||s.rows.some(r=>r.id===c.id)))return fail('ID giao dịch bị trùng hoặc dành riêng.','CONFLICT');
      const row: StoredRow={id:c.id,name:'Điều chỉnh số dư',icon:'SlidersHorizontal',kind:'adjustment',account:c.account,amount:c.delta,date:original?.date??localDate(today),note:c.note};
      const result=validateLedgerUpdate(s.rows,row,s.accounts,c.originalId);
      return result.rows?{state:{...s,rows:result.rows}}:fail(result.error);
    }
    case 'rule.action': {
      const a=c.action;
      const action: RecurringAction = a.type==='create'?{type:'create',rule:toRule(a.rule),selected:a.selected}:a.type==='edit'?{type:'edit',rule:toRule(a.rule)}:a;
      const result=applyRecurringAction({rows:s.rows,rules:s.rules},action,recurringContext(s,today));
      if(result.error)return fail(result.error);
      const id=action.type==='create'||action.type==='edit'?action.rule.id:action.id;
      return {state:{...s,...result.ledger,businessDay:today,recurringErrors:s.recurringErrors.filter(e=>e.id!==id)}};
    }
    case 'recurring.sync': {
      const result=processRecurring({rows:s.rows,rules:s.rules},recurringContext(s,today));
      if(result.ledger.rows===s.rows&&result.ledger.rules===s.rules&&today===s.businessDay&&JSON.stringify(result.errors)===JSON.stringify(s.recurringErrors))return {state:s};
      return {state:{...s,...result.ledger,businessDay:today,recurringErrors:result.errors}};
    }
  }
}
function snapshot(s: StoreState, revision: number): LedgerSnapshot {
  // Serialize at the read boundary: omit undefined optional properties, never leak mutable references.
  return JSON.parse(JSON.stringify({version:API_VERSION,revision,businessDay:s.businessDay,accounts:s.accounts.map(({value,...a})=>({...a,id:value})),categories:s.categories,transactions:s.rows.map(r=>({...r,date:isoDate(r.date)})),rules:s.rules.map(ruleDto),recurringErrors:s.recurringErrors,balances:calculateBalances(s.rows,s.accounts),totals:summarizeRows(s.rows)}));
}
export function createMockLedgerStore(clock: Clock = Date.now) {
  const today = () => { const d=businessDate(0,clock()); if(!validDate(d))throw new Error('Invalid mock business clock'); return d; };
  let state=fresh(today()),revision=0;
  return {
    read: () => snapshot(state,revision),
    reset: () => { state=fresh(today()); revision=0; return snapshot(state,revision); },
    execute(body: unknown): CommandResult {
      if(!isLedgerCommand(body))return {ok:false,error:{code:'INVALID_BODY',message:'Dữ liệu yêu cầu không hợp lệ.'}};
      // Clone accepted JSON so callers cannot mutate store via retained input references.
      const result=apply(state,structuredClone(body),today());
      if('error' in result)return {ok:false,error:result.error};
      if(result.state!==state){state=result.state;revision++;}
      return {ok:true,data:snapshot(state,revision),...(result.accountId?{accountId:result.accountId}:{})};
    }
  };
}
