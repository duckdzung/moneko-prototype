import type { AccountDto, ApiError, LedgerSnapshot, TransactionDto, RuleDto, CommandResult, AccountDraft, CategoryCommand, CategoryDto, LedgerCommand, RuleCommand, RuleInput, TransactionInput } from './contracts.js';
import { validDate } from '../components/transactions/transaction-utils.js';

// The transport boundary receives decoded JSON. Check own fields and exact shapes,
// reject extra/server-owned fields instead of passing arbitrary objects into domain helpers.
type Obj = Record<string, unknown>;
const object = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x) && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null);
const keys = (x: Obj, required: string[], optional: string[] = []) => required.every(k => Object.prototype.hasOwnProperty.call(x,k)) && Object.keys(x).every(k => required.includes(k) || optional.includes(k));
const str = (x: unknown): x is string => typeof x === 'string';
const id = (x: unknown): x is string => str(x) && x.length > 0 && x.length <= 200 && /^[A-Za-z0-9][A-Za-z0-9:._-]*$/.test(x) && !['constructor','prototype','__proto__'].includes(x);
const optId = (x: unknown) => x === undefined || id(x);
const ref = (x: unknown): x is string => x === '' || id(x);
const int = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x);
const positive = (x: unknown) => int(x) && x > 0;
const nonnegative = (x: unknown) => int(x) && x >= 0;
const one = (x: unknown, values: readonly string[]) => str(x) && values.includes(x);
const date = (x: unknown): x is string => str(x) && validDate(x);
const tones = ['green','blue','oat','amber','pink','neutral'];
// Same finite keys as the existing account/category icon pickers; never resolve arbitrary object properties.
const accountIcons = ['Banknote','Landmark','Smartphone','Wallet','CreditCard','Coins','Briefcase','Gift','TrendingUp','House'];
const categoryIcons = ['Utensils','Coffee','Cookie','House','Zap','Wifi','Car','Fuel','ParkingSquare','ShoppingBag','Shirt','Package','Laptop','HeartPulse','Dumbbell','BookOpen','GraduationCap','Gamepad2','Plane','Calendar','User','Users','Gift','PawPrint','Wallet','CreditCard','Briefcase','TrendingUp','Coins','Banknote'];
const account = (x: unknown): x is AccountDraft => object(x) && keys(x,['label','type','openingBalance','icon','tone','note']) &&
  str(x.label) && !!x.label.trim() && x.label.length <= 80 && one(x.type,['cash','bank','ewallet']) && int(x.openingBalance) && one(x.icon,accountIcons) && one(x.tone,tones) && str(x.note);
const category = (x: unknown): x is CategoryDto => object(x) && keys(x,['id','type','parentId','value','icon','tone','order','archived']) && id(x.id) &&
  one(x.type,['income','expense']) && (x.parentId === null || id(x.parentId)) && str(x.value) && one(x.icon,categoryIcons) && one(x.tone,tones) && int(x.order) && typeof x.archived === 'boolean';
const transactionKeys = ['kind','amount','account','target','category','fee','feeCategory','note'];
const transactionFields = (x: Obj) => one(x.kind,['income','expense','transfer']) && positive(x.amount) && id(x.account) &&
  ref(x.target) && ref(x.category) && nonnegative(x.fee) && ref(x.feeCategory) && str(x.note);
const transaction = (x: unknown): x is TransactionInput => object(x) && keys(x,[...transactionKeys,'date']) && transactionFields(x) && date(x.date);
const rule = (x: unknown): x is RuleInput => object(x) && keys(x,[...transactionKeys,'id','interval','unit','start','end']) && transactionFields(x) &&
  id(x.id) && positive(x.interval) && one(x.unit,['day','week','month','year']) && date(x.start) && (x.end === '' || date(x.end));
function categoryChange(x: unknown): x is CategoryCommand {
  if (!object(x)) return false;
  switch (x.action) {
    case 'save': return keys(x,['action','record']) && category(x.record);
    case 'move': return keys(x,['action','id','parentId']) && id(x.id) && id(x.parentId);
    case 'reorder': return keys(x,['action','id','targetId']) && id(x.id) && id(x.targetId);
    case 'archive': case 'restore': case 'delete': return keys(x,['action','id']) && id(x.id);
    default: return false;
  }
}
function ruleAction(x: unknown): x is RuleCommand {
  if (!object(x)) return false;
  switch (x.type) {
    case 'create': return keys(x,['type','rule','selected']) && rule(x.rule) && Array.isArray(x.selected) && x.selected.length <= 5000 && x.selected.every(date);
    case 'edit': return keys(x,['type','rule']) && rule(x.rule);
    case 'pause': case 'resume': case 'delete': return keys(x,['type','id']) && id(x.id);
    default: return false;
  }
}
export function isLedgerCommand(x: unknown): x is LedgerCommand {
  if (!object(x)) return false;
  switch (x.type) {
    case 'account.save': return keys(x,['type','draft'],['id']) && optId(x.id) && account(x.draft);
    case 'account.action': return keys(x,['type','id','action']) && id(x.id) && one(x.action,['archive','restore','delete']);
    case 'category.change': return keys(x,['type','change']) && categoryChange(x.change);
    case 'transaction.save': return keys(x,['type','id','draft'],['originalId']) && id(x.id) && optId(x.originalId) && transaction(x.draft);
    case 'transaction.delete': return keys(x,['type','id']) && id(x.id);
    case 'adjustment.save': return keys(x,['type','id','account','delta','note'],['originalId']) && id(x.id) && optId(x.originalId) && id(x.account) && int(x.delta) && x.delta !== 0 && str(x.note);
    case 'rule.action': return keys(x,['type','action']) && ruleAction(x.action);
    case 'recurring.sync': return keys(x,['type']);
    default: return false;
  }
}

const accountDto = (x: unknown): x is AccountDto => {
  if (!object(x) || !keys(x,['id','serial','label','type','openingBalance','icon','tone','note'],['archived']) ||
      !id(x.id) || !positive(x.serial) || (x.archived !== undefined && typeof x.archived !== 'boolean')) return false;
  const {id: _id, serial: _serial, archived: _archived, ...draft}=x;
  return account(draft);
};
const optionalString = (x: unknown) => x === undefined || str(x);
const txDto = (x: unknown): x is TransactionDto => object(x) &&
  keys(x,['id','name','kind','account','amount','date','icon'],['note','categoryId','source','target','fee','feeCategoryId']) &&
  id(x.id) && str(x.name) && one(x.kind,['expense','income','transfer','adjustment']) && id(x.account) && int(x.amount) && x.amount!==0 &&
  (x.kind==='expense' ? x.amount<0 : x.kind==='adjustment' || x.amount>0) && date(x.date) &&
  one(x.icon,[...categoryIcons,'ArrowLeftRight','SlidersHorizontal']) && optionalString(x.note) &&
  optId(x.categoryId) && optId(x.source) && optId(x.target) && (x.fee===undefined || nonnegative(x.fee)) && optId(x.feeCategoryId);
const ruleDto = (x: unknown): x is RuleDto => {
  if(!object(x) || !one(x.status,['active','paused','ended']) || !(x.next==='' || date(x.next)) ||
     !Array.isArray(x.generated) || !x.generated.every(g=>object(g)&&keys(g,['date','transactionId'])&&date(g.date)&&id(g.transactionId)))return false;
  const {status:_status,next:_next,generated:_generated,...input}=x;
  return rule(input);
};
const arrayOf = (x: unknown, check: (value: unknown)=>boolean) => Array.isArray(x)&&x.every(check);
export function isLedgerSnapshot(x: unknown): x is LedgerSnapshot {
  if(!object(x)||!keys(x,['version','revision','businessDay','accounts','categories','transactions','rules','recurringErrors','balances','totals']))return false;
  return x.version==='v1' && nonnegative(x.revision) && date(x.businessDay) &&
    arrayOf(x.accounts,accountDto) && arrayOf(x.categories,category) && arrayOf(x.transactions,txDto) && arrayOf(x.rules,ruleDto) &&
    arrayOf(x.recurringErrors,e=>object(e)&&keys(e,['id','message'])&&id(e.id)&&str(e.message)) &&
    object(x.balances)&&Object.entries(x.balances).every(([k,n])=>id(k)&&int(n)) &&
    object(x.totals)&&keys(x.totals,['income','expense'])&&nonnegative(x.totals.income)&&nonnegative(x.totals.expense);
}
export function isApiError(x: unknown): x is ApiError {
  return object(x)&&keys(x,['code','message'],['fieldErrors'])&&one(x.code,['INVALID_BODY','VALIDATION_FAILED','NOT_FOUND','CONFLICT'])&&
    str(x.message)&&!!x.message.trim()&&(x.fieldErrors===undefined||object(x.fieldErrors)&&Object.entries(x.fieldErrors).every(([k,m])=>id(k)&&str(m)));
}
export function isCommandResult(x: unknown): x is CommandResult {
  return object(x)&&(x.ok===true ? keys(x,['ok','data'],['accountId'])&&isLedgerSnapshot(x.data)&&optId(x.accountId) :
    x.ok===false && keys(x,['ok','error'])&&isApiError(x.error));
}
