import { Wallet } from 'lucide-react';
import type { BudgetPeriodView } from '@/domain/budget-lifecycle';
import { money } from './money';

export type BudgetProgressCopy = {
  status: Record<BudgetPeriodView['status'], string>;
  formatPercent: (value: number) => string;
  exceeded: (amount: string) => string;
  remaining: (amount: string) => string;
};

const defaultCopy: BudgetProgressCopy = {
  status: { within: 'Trong hạn mức', near: 'Sắp đạt hạn mức', reached: 'Đạt hạn mức', exceeded: 'Vượt hạn mức' },
  formatPercent: value => `${value.toLocaleString('vi-VN')}%`,
  exceeded: amount => `Vượt ${amount}`,
  remaining: amount => `Còn ${amount}`,
};

export function BudgetProgress({period,copy=defaultCopy}:{period:BudgetPeriodView;copy?:BudgetProgressCopy}){
  const tone=period.status==='exceeded'?'red':period.status==='within'?'green':'amber';
  const percent=Math.round(period.percent*10)/10;
  const statusLabel=copy.status[period.status];
  const percentLabel=period.status==='exceeded'&&percent<=100?'>100%':period.status==='near'&&percent>=100?'<100%':period.status==='within'&&percent>=80?'<80%':copy.formatPercent(percent);
  return <div className="mk-budget">
    <div className="mk-budgetTop"><span className={'mk-icon '+tone}><Wallet size={20} aria-hidden="true"/></span><div><b>{period.name}</b><small>{statusLabel}</small></div><b className={tone+'Text'}>{percentLabel}</b></div>
    <div className="mk-track" role="progressbar" aria-label={period.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100,percent)} aria-valuetext={statusLabel+' · '+percentLabel}><span className={tone} style={{width:Math.min(100,period.percent)+'%'}}/></div>
    <div className="mk-budgetBottom"><span>{money(period.spent)} / {money(period.limit)}</span><span>{period.exceeded?copy.exceeded(money(period.exceeded)):copy.remaining(money(period.remaining))}</span></div>
  </div>;
}
