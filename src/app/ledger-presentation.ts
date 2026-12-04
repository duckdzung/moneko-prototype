// Presentation-only adapter. JSON contracts never contain React components.
import { Banknote, Landmark, Smartphone, Wallet, CreditCard, Coins, Briefcase, Gift, TrendingUp, House, ArrowLeftRight, SlidersHorizontal } from 'lucide-react';
import { categoryIcons } from '@/components/categories/category-directory';
import type { PrototypeAccount, AccountInput } from '@/components/accounts/AccountForms';
import type { AccountDraft, LedgerSnapshot, RuleDto, RuleCommand, RuleInput } from '@/api/contracts';
import type { Rule, RecurringAction } from '@/components/recurring/recurring-utils';
import type { HistoryRow } from '@/shared/business/prototype-view-types';
import { prettyDate } from '@/shared/business/money';

const accountIcons = { Banknote, Landmark, Smartphone, Wallet, CreditCard, Coins, Briefcase, Gift, TrendingUp, House };
const transactionIcons = {...categoryIcons, ArrowLeftRight, SlidersHorizontal};
function resolveIcon(icons: Record<string, typeof Wallet>, key: string) {
  return Object.prototype.hasOwnProperty.call(icons,key) ? icons[key] : Wallet;
}
export function presentLedger(snapshot: LedgerSnapshot) {
  const accounts: PrototypeAccount[] = snapshot.accounts.map(({id,icon,...a}) => ({...a,value:id,Icon:resolveIcon(accountIcons,icon)}));
  const rows: HistoryRow[] = snapshot.transactions.map(({icon,date,...r}) => ({...r,date:prettyDate(date),Icon:resolveIcon(transactionIcons,icon)}));
  const rules: Rule[] = snapshot.rules.map(ruleFromDto);
  return { accounts, rows, rules };
}
function ruleFromDto(r: RuleDto): Rule {
  return {...r,amount:String(r.amount),fee:r.fee?String(r.fee):'',interval:String(r.interval)};
}
export function accountDraft(input: AccountInput): AccountDraft {
  const {Icon,...rest}=input;
  return {...rest,icon:Object.entries(accountIcons).find(([,component])=>component===Icon)?.[0]??''};
}
function ruleInput(r: Rule): RuleInput {
  const fee = Number(r.fee || 0);
  return {id:r.id,kind:r.kind as RuleInput['kind'],amount:Number(r.amount),account:r.account,target:r.target,category:r.category,
    fee:r.kind==='transfer' || Number.isSafeInteger(fee)&&fee>=0 ? fee : 0,
    feeCategory:r.feeCategory,note:r.note,interval:Number(r.interval),unit:r.unit as RuleInput['unit'],start:r.start,end:r.end};
}
export function ruleCommand(a: RecurringAction): RuleCommand {
  if(a.type==='create')return {type:'create',rule:ruleInput(a.rule),selected:a.selected};
  if(a.type==='edit')return {type:'edit',rule:ruleInput(a.rule)};
  return a;
}
